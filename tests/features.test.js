'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot, closeAll, plain, WEB, html } = require('./helpers/app');

after(closeAll);
const read = f => fs.readFileSync(path.join(WEB, f), 'utf8');
const ymd = o => {
  const d = new Date();
  d.setDate(d.getDate() + o);
  return d.toLocaleDateString('en-CA');
};

/* ---------- CSV export ---------- */
test('csv: quotes, commas and line breaks are escaped', () => {
  const a = boot();
  const cell = v => a.run(`csvCell(${JSON.stringify(v)})`);
  assert.equal(cell('plain'), 'plain');
  assert.equal(cell('a,b'), '"a,b"');
  assert.equal(cell('say "hi"'), '"say ""hi"""');
  assert.equal(cell('line1\nline2'), '"line1\nline2"');
  assert.equal(cell(30), '30');
  assert.equal(cell(null), '');
  a.close();
});

test('csv: text that looks like a spreadsheet formula is made harmless', () => {
  const a = boot();
  for (const bad of ['=HYPERLINK("http://evil")', '+1+1', '-2+3', '@SUM(A1)'])
    assert.equal(a.run(`csvCell(${JSON.stringify(bad)})`).replace(/^"/, '')[0], "'", bad);
  a.close();
});

test('csv: sessions file has a header and one row per session', () => {
  const a = boot({
    store: {
      growthHubV1: {
        logs: [
          { date: ymd(0), src: 'TryHackMe', min: 90, note: 'Room, part 2' },
          { date: ymd(-1), src: 'Other', min: 15, note: '' }
        ]
      }
    }
  });
  const lines = a.run('csvSessions()').trim().split('\r\n');
  assert.equal(lines[0], 'Date,Source,Minutes,Hours,Note');
  assert.equal(lines.length, 3);
  assert.equal(lines[1], `${ymd(0)},TryHackMe,90,1.50,"Room, part 2"`);
  a.close();
});

test('csv: learning path file has one row per step', () => {
  const a = boot();
  a.run('S.paths = lpClean([lpFromTpl(LP_TPL[2])]);');
  const steps = a.run('lpCur().phases.reduce((n, h) => n + h.items.length, 0)');
  const lines = a.run('csvPaths()').trim().split('\r\n');
  assert.equal(lines.length, steps + 1);
  assert.match(lines[0], /^Path,Phase no\.,Phase,Step,Type,Status/);
  assert.match(lines[1], /^Networking: CCNA,1,Network fundamentals,/);
  a.close();
});

test('csv: both export buttons are on the settings page', () => {
  assert.match(html, /data-a="csvlogs"/);
  assert.match(html, /data-a="csvpaths"/);
});

/* ---------- first-run checklist ---------- */
test('checklist: new users see it, with three open steps', () => {
  const a = boot();
  a.click('#nav [data-i="dash"]');
  const card = a.w.document.querySelector('.start-card');
  assert.ok(card);
  assert.equal(card.querySelectorAll('li').length, 3);
  assert.equal(card.querySelectorAll('li.is-done').length, 0);
  a.close();
});

test('checklist: steps tick themselves, and the card goes away when all are done', () => {
  const a = boot({
    store: {
      growthHubV1: { profile: { name: 'Sok' }, logs: [{ date: ymd(0), src: 'Other', min: 20, note: '' }] }
    }
  });
  a.click('#nav [data-i="dash"]');
  assert.equal(a.w.document.querySelectorAll('.start-card li.is-done').length, 2);
  a.run('S.paths = lpClean([lpFromTpl(LP_TPL[0])]); save(); render();');
  assert.equal(a.w.document.querySelector('.start-card'), null);
  a.close();
});

test('checklist: Hide keeps it hidden on this device', () => {
  const a = boot();
  a.click('#nav [data-i="dash"]');
  a.click('[data-a="starthide"]');
  assert.equal(a.w.document.querySelector('.start-card'), null);
  assert.equal(a.w.localStorage.getItem('growthHubV1:start-hidden'), '1');
  a.close();
});

/* ---------- installable app / offline ---------- */
test('pwa: the manifest is linked and its icons exist', () => {
  for (const f of ['index.html', 'login.html'])
    assert.match(read(f), /<link rel="manifest" href="manifest\.webmanifest">/);
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some(i => i.purpose === 'maskable'));
  m.icons.forEach(i => assert.ok(fs.existsSync(path.join(WEB, i.src)), i.src));
  assert.ok(fs.existsSync(path.join(WEB, m.start_url)));
});

test('pwa: the offline file list covers every local file the pages load', () => {
  const sw = read('sw.js');
  const shell = [...sw.slice(sw.indexOf('const SHELL'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map(
    m => m[1]
  );
  shell.forEach(f => assert.ok(fs.existsSync(path.join(WEB, f)), 'listed but missing: ' + f));
  for (const f of ['index.html', 'login.html']) {
    const refs = [...read(f).matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))"/g)]
      .map(m => m[1])
      .filter(u => !/^https?:/.test(u));
    refs.forEach(r =>
      assert.ok(
        shell.includes(r) || /assets\/vendor\//.test(r) || r.startsWith('assets/vendor'),
        f + ' loads ' + r + ' but the offline list does not have it'
      )
    );
  }
});

test('pwa: the cache version follows package.json', () => {
  const v = JSON.parse(fs.readFileSync(path.join(WEB, '..', 'package.json'), 'utf8')).version;
  assert.match(read('sw.js'), new RegExp(`const VERSION = 'v${v.replace(/\./g, '\\.')}'`));
});

test('boot does not need the service worker or the network', () => {
  const a = boot();
  assert.deepEqual(plain(a.errors), []);
  a.close();
});
