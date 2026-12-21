'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll, plain } = require('./helpers/app');

after(closeAll);
const ymd = offset => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString('en-CA');
};
const log = (offset, min = 30) => ({ date: ymd(offset), src: 'Other', min, note: '' });

test('streak counts days in a row, ending today or yesterday', () => {
  const a = boot();
  a.run('S.logs = ' + JSON.stringify([log(0), log(-1), log(-2), log(-4)]));
  assert.equal(a.run('streak()'), 3);
  a.run('S.logs = ' + JSON.stringify([log(-1), log(-2)]));
  assert.equal(a.run('streak()'), 2, 'today does not break the streak yet');
  a.run('S.logs = ' + JSON.stringify([log(-2)]));
  assert.equal(a.run('streak()'), 0, 'a missed day does');
  a.close();
});

test('finishing the one daily focus also counts for the streak', () => {
  const a = boot();
  a.run('S.logs = []; S.one = {};');
  a.run(`S.one[day()] = { t: 'Read', done: true }`);
  assert.equal(a.run('streak()'), 1);
  a.close();
});

test('week() returns 7 days and sums today', () => {
  const a = boot();
  a.run('S.logs = ' + JSON.stringify([log(0, 20), log(0, 25), log(-1, 10)]));
  const w = plain(a.run('week()'));
  assert.equal(w.length, 7);
  assert.equal(w[6].m, 45);
  assert.equal(w[5].m, 10);
  a.close();
});

test('data survives the trip to the database and back', () => {
  const a = boot();
  a.run(
    `S.quote = 'Hello'; S.tasks.push({ t: 'A', done: false }); S.paths = lpClean([lpFromTpl(LP_TPL[0])]); S.pathCur = S.paths[0].id; save();`
  );
  const back = plain(a.run('fromDb(toDb(S))'));
  const now = a.S;
  assert.equal(back.quote, 'Hello');
  assert.equal(back.tasks.length, 1);
  assert.equal(back.paths.length, 1);
  assert.equal(back.pathCur, now.pathCur);
  assert.ok(back.mt.paths > 0, 'section times are kept');
  a.close();
});

test('Firebase drops empty lists: missing arrays come back as arrays', () => {
  const a = boot();
  const back = plain(a.run('fromDb({ v: 1, goal: 8 })'));
  assert.deepEqual([back.tasks, back.logs, back.paths, back.skip], [[], [], [], []]);
  assert.equal(back.goal, 8);
  a.close();
});

test('importSessions adds, updates and ignores bad rows', () => {
  const a = boot();
  const row = (id, min) => ({ id, date: ymd(0), domain: 'tryhackme.com', min });
  a.run(
    `importSessions(${JSON.stringify([row('1', 20), row('2', 30), { id: '3', date: 'bad', min: 5 }, { min: 5 }, row('4', 5000)])})`
  );
  assert.equal(a.S.logs.length, 2, 'bad rows are ignored');
  assert.equal(a.S.logs[0].src, 'TryHackMe');
  a.run(`importSessions(${JSON.stringify([row('1', 25)])})`);
  assert.equal(a.S.logs.length, 2, 'the same id updates, never duplicates');
  assert.equal(a.run(`S.logs.find(l => l.id === 'll:1').min`), 25);
  a.close();
});

test('a deleted synced session does not come back on the next import', () => {
  const a = boot();
  const list = JSON.stringify([{ id: '9', date: ymd(0), domain: 'youtube.com', min: 12 }]);
  a.run(`importSessions(${list})`);
  assert.equal(a.S.logs.length, 1);
  a.run(`S.skip.push('ll:9'); S.logs = [];`);
  a.run(`importSessions(${list})`);
  assert.equal(a.S.logs.length, 0);
  a.close();
});

test('old Career data in saved storage is dropped on load', () => {
  const a = boot({
    store: { growthHubV1: { goal: 7, apps: [{ c: 'x' }], certs: [{ name: 'y' }], cv: { z: 1 } } }
  });
  for (const k of ['apps', 'certs', 'cv']) assert.equal(k in a.S, false, k);
  assert.equal(a.S.goal, 7);
  a.close();
});
