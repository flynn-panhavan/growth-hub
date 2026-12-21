'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { boot, closeAll, plain, WEB } = require('./helpers/app');

after(closeAll);
const ROOT = path.join(WEB, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const rules = JSON.parse(read('database.rules.json')).rules;
const hubRules = rules.users.$uid.hub;
const allowed = Object.keys(hubRules).filter(k => !k.startsWith('.') && !k.startsWith('$'));

test('database rules: everything the app saves is allowed, nothing else is', () => {
  const a = boot({ local: false });
  a.w.hubPush = () => {};
  a.run(`
    S.goal = 15; S.quote = 'Hi'; S.profile.name = 'Sok'; S.profile.role = ROLES[0];
    S.tasks.push({ t: 'T', done: false }); S.one[day()] = { t: 'x', done: true };
    S.paths = [lpFromTpl(LP_TPL[0])]; S.pathCur = S.paths[0].id;
    importSessions([{ id: 'a', date: day(), domain: 'youtube.com', min: 10 }]);
    S.skip.push('ll:z'); save();`);
  const keys = Object.keys(plain(a.run('toDb(S)')));
  const unknown = keys.filter(k => k !== 'v' && !allowed.includes(k));
  assert.deepEqual(unknown, [], 'the app saves keys the database rules would reject');
  assert.ok(keys.includes('mt') && allowed.includes('mt'));
  a.close();
});

test('database rules: the default is closed, and each user can only reach their own data', () => {
  assert.equal(rules['.read'], false);
  assert.equal(rules['.write'], false);
  assert.match(rules.users.$uid['.read'], /auth\.uid === \$uid/);
  assert.match(rules.users.$uid['.write'], /auth\.uid === \$uid/);
  assert.equal(hubRules.$other['.validate'], false, 'unknown keys are refused');
});

test('database rules: lengths match what the app already enforces', () => {
  const p = hubRules.paths.$p;
  assert.match(p.name['.validate'], /<= 60/);
  assert.match(p.desc['.validate'], /<= 240/);
  assert.match(p.phases.$h.items.$i.t['.validate'], /<= 120/);
  assert.match(p.phases.$h.items.$i.url['.validate'], /<= 300/);
  assert.match(p.phases.$h.items.$i.note['.validate'], /<= 500/);
});

/* the first block of _headers (/*) applies to every file */
const headers = Object.fromEntries(
  read('web/_headers')
    .split(/\n\s*\n/)[0]
    .split('\n')
    .map(l => l.match(/^\s+([A-Za-z-]+):\s*(.+)$/))
    .filter(Boolean)
    .map(m => [m[1], m[2]])
);
const csp = headers['Content-Security-Policy'];
const directive = name =>
  (
    csp
      .split(';')
      .map(s => s.trim())
      .find(s => s.startsWith(name + ' ')) || ''
  )
    .split(/\s+/)
    .slice(1);

test('security headers: web/_headers and firebase.json say the same thing', () => {
  const fb = JSON.parse(read('firebase.json')).hosting.headers.find(h => h.source === '**').headers;
  const fromFirebase = Object.fromEntries(fb.map(h => [h.key, h.value]));
  assert.deepEqual(fromFirebase, headers);
  const all = JSON.parse(read('firebase.json')).hosting.headers;
  assert.equal(
    all.find(h => h.source === '/sw.js').headers[0].value,
    'no-cache',
    'the service worker is never cached'
  );
  assert.match(read('web/_headers'), /\/sw\.js\n\s+Cache-Control: no-cache/);
});

test('security headers: no inline scripts or styles are allowed', () => {
  assert.ok(!directive('script-src').includes("'unsafe-inline'"));
  assert.ok(!directive('style-src').includes("'unsafe-inline'"));
  assert.ok(!directive('script-src').includes("'unsafe-eval'"));
  assert.deepEqual(directive('frame-ancestors'), ["'none'"]);
  assert.deepEqual(directive('object-src'), ["'none'"]);
});

test('security headers: the hash in the policy matches the inline script on each page', () => {
  for (const f of ['web/index.html', 'web/login.html']) {
    const m = read(f).match(/<script>([^<]*)<\/script>/);
    assert.ok(m, f + ' has an inline script');
    const hash = "'sha256-" + crypto.createHash('sha256').update(m[1]).digest('base64') + "'";
    assert.ok(directive('script-src').includes(hash), f + ' hash is not in the policy: ' + hash);
  }
});

test('pages: every local script, style and image they load exists', () => {
  for (const f of ['web/index.html', 'web/login.html']) {
    const html = read(f);
    const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)]
      .map(m => m[1])
      .filter(u => !/^(https?:|data:|mailto:)/.test(u));
    for (const r of refs) assert.ok(fs.existsSync(path.join(WEB, r)), f + ' loads a missing file: ' + r);
  }
});

test('pages: no inline event handlers or style blocks (the policy would block them)', () => {
  for (const f of ['web/index.html', 'web/login.html']) {
    const html = read(f);
    assert.doesNotMatch(html, /\son[a-z]+="/i, f + ' has an inline event handler');
    assert.doesNotMatch(html, /<style/i, f + ' has a style block');
  }
});
