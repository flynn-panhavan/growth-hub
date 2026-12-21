'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll } = require('./helpers/app');

after(closeAll);

const ADMIN = 'boss@example.com';
function start(email, verified = true) {
  const a = boot({ local: false, user: { email } });
  a.w.HUB_ADMIN_EMAIL = ADMIN;
  a.w.HUBACCT = { email, verified };
  a.w.hubMenu(); // the same call cloud.js makes when the account state changes
  return a;
}
const navBtn = a => a.w.document.querySelector('#nav [data-i="admin"]');

test('only the verified administrator email sees the Admin page', () => {
  for (const [email, verified, shown] of [
    [ADMIN, true, true],
    ['Boss@Example.com', true, true],
    [ADMIN, false, false],
    ['member@example.com', true, false]
  ]) {
    const a = start(email, verified);
    assert.equal(!navBtn(a).hidden, shown, email + ' verified=' + verified);
    assert.equal(a.run('isAdmin()'), shown);
    a.close();
  }
});

test('local mode has no administrator', () => {
  const a = boot();
  a.w.HUB_ADMIN_EMAIL = ADMIN;
  a.w.HUBACCT = { email: ADMIN, verified: true };
  assert.equal(a.run('isAdmin()'), false);
  a.close();
});

test('a member who opens the Admin page is sent back to the dashboard', () => {
  const a = start('member@example.com');
  a.run("page = 'admin'; render();");
  assert.equal(a.run('page'), 'dash');
  a.close();
});

test('the member list shows rows, searches, sorts and escapes names', () => {
  const a = start(ADMIN);
  const now = Date.now();
  a.run(`AD.st = 'ok'; AD.at = Date.now(); AD.rows = [
    adRow('a', { name: '<b>Eve</b>', email: 'eve@example.com', lastSeen: ${now - 3 * 864e5}, hours: 5, done: 2, total: 4 }),
    adRow('b', { name: 'Adam', email: '${ADMIN}', lastSeen: ${now}, hours: 9, done: 4, total: 4 })];
    page = 'admin'; render();`);
  const doc = a.w.document;
  assert.equal(doc.querySelectorAll('#ad-rows tr').length, 2);
  assert.equal(doc.querySelector('#ad-rows b'), null, 'names are escaped');
  assert.match(doc.querySelector('#ad-rows tr').textContent, /Administrator/);
  const q = doc.getElementById('ad-q');
  q.value = 'eve';
  q.dispatchEvent(new a.w.Event('input', { bubbles: true }));
  assert.equal(doc.querySelectorAll('#ad-rows tr').length, 1);
  assert.equal(doc.getElementById('ad-count').textContent, '1 of 2');
  a.close();
});

test('the member card holds only a short summary', () => {
  const a = start(ADMIN);
  a.run("S.logs = [{ date: day(), min: 90, src: 'Other', note: 'private' }]");
  const c = a.run('hubMemberCard()');
  assert.deepEqual(
    Object.keys(c).sort(),
    ['done', 'email', 'hours', 'lastSeen', 'name', 'sessions', 'streak', 'total']
      .concat(c.createdAt ? ['createdAt'] : [])
      .sort()
  );
  assert.equal(c.hours, 1.5);
  assert.equal(c.email, ADMIN);
  a.close();
});
