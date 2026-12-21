'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll } = require('./helpers/app');

after(closeAll);
const ymd = offset => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA');
};

const data = () => ({
  goal: 12,
  profile: { name: 'Sok', headline: 'Learning', role: 'Network Engineer', target: ymd(90) },
  logs: [0, 1, 2, 3, 9, 30].map(o => ({ date: ymd(-o), src: 'TryHackMe', min: 40 + o, note: 'n' + o, h: 9 })),
  tasks: [
    { t: 'Task A', done: true },
    { t: 'Task B', done: false }
  ],
  one: { [ymd(0)]: { t: 'Finish a room', done: false } }
});

test('every page renders with real data, with no broken values', () => {
  const a = boot({ store: { growthHubV1: data() } });
  for (const p of ['dash', 'study', 'path', 'profile', 'settings']) {
    a.click(`#nav [data-i="${p}"]`);
    const text = a.w.document.getElementById(p).textContent;
    assert.ok(text.trim().length > 20, p + ' is empty');
    assert.doesNotMatch(text, /undefined|NaN|\[object|null/, p + ' shows a broken value');
  }
  assert.deepEqual(a.errors, []);
  a.close();
});

test('every page also renders with no data at all', () => {
  const a = boot();
  for (const p of ['dash', 'study', 'path', 'profile', 'settings']) {
    a.click(`#nav [data-i="${p}"]`);
    assert.doesNotMatch(a.w.document.getElementById(p).textContent, /undefined|NaN|\[object/, p);
  }
  assert.deepEqual(a.errors, []);
  a.close();
});

test('there is no Career page any more', () => {
  const a = boot();
  assert.equal(a.w.document.getElementById('career'), null);
  assert.equal(a.w.document.querySelector('#nav [data-i="career"]'), null);
  a.close();
});

test('the dashboard shows how many hours were studied this week', () => {
  const a = boot({ store: { growthHubV1: data() } });
  a.click('#nav [data-i="dash"]');
  assert.match(a.w.document.getElementById('dash').textContent, /of 12 h goal/);
  a.close();
});

test('text typed by a user is escaped on every page', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const d = data();
  d.tasks = [{ t: evil, done: false }];
  d.logs[0].note = evil;
  d.profile.name = evil;
  const a = boot({ store: { growthHubV1: d } });
  for (const p of ['dash', 'study', 'profile']) {
    a.click(`#nav [data-i="${p}"]`);
    assert.equal(a.w.document.querySelectorAll('img[src="x"]').length, 0, p);
  }
  a.close();
});
