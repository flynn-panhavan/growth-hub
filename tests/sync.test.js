'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll, plain } = require('./helpers/app');

after(closeAll);

/* mergeRemote is a pure function, so we can try many cases without a database */
const t0 = 1000;
const L = (extra = {}) => ({ goal: 10, tasks: [], logs: [], one: {}, paths: [], skip: [], mt: {}, ...extra });

test('a newer remote section replaces an older clean one', () => {
  const a = boot();
  const r = a.w.mergeRemote(
    L({ tasks: [{ t: 'old' }], mt: { tasks: t0 } }),
    L({ tasks: [{ t: 'new' }], mt: { tasks: t0 + 5 } }),
    {},
    t0 + 10
  );
  assert.deepEqual(plain(r.state.tasks), [{ t: 'new' }]);
  assert.equal(r.push, false);
  a.close();
});

test('legacy data without times: remote wins, like before', () => {
  const a = boot();
  const r = a.w.mergeRemote(L({ goal: 5 }), L({ goal: 20 }), {}, t0);
  assert.equal(r.state.goal, 20);
  a.close();
});

test('an unsent local change is kept and sent again', () => {
  const a = boot();
  const r = a.w.mergeRemote(
    L({ goal: 25, mt: { goal: t0 + 9 } }),
    L({ goal: 10, mt: { goal: t0 } }),
    { goal: 1 },
    t0 + 20
  );
  assert.equal(r.state.goal, 25);
  assert.equal(r.push, true);
  a.close();
});

test('both sides changed sessions: they are combined, nothing is lost', () => {
  const a = boot();
  const mine = { date: '2026-12-01', src: 'TryHackMe', min: 30, note: 'mine' };
  const theirs = { date: '2026-12-02', src: 'YouTube', min: 20, note: 'theirs' };
  const same = { date: '2026-11-30', src: 'Other', min: 10, note: '' };
  const r = a.w.mergeRemote(
    L({ logs: [mine, same], mt: { logs: t0 + 5 } }),
    L({ logs: [theirs, same], mt: { logs: t0 + 8 } }),
    { logs: 1 },
    t0 + 50
  );
  assert.equal(r.state.logs.length, 3);
  assert.deepEqual(plain(r.conflicts), ['logs']);
  assert.equal(r.push, true);
  assert.ok(r.state.mt.logs >= t0 + 50, 'merged result is the newest');
  assert.equal(r.state.logs[0].note, 'theirs', 'newest date first');
  a.close();
});

test('deleted synced sessions (skip list) do not come back in a conflict', () => {
  const a = boot();
  const gone = { id: 'll:1', date: '2026-12-01', src: 'TryHackMe', min: 5, note: '' };
  const r = a.w.mergeRemote(
    L({ logs: [], skip: ['ll:1'], mt: { logs: t0 + 5, skip: t0 + 5 } }),
    L({ logs: [gone], mt: { logs: t0 + 8 } }),
    { logs: 1, skip: 1 },
    t0 + 50
  );
  assert.equal(r.state.logs.length, 0);
  a.close();
});

test('both sides changed tasks: combined by text, no duplicates', () => {
  const a = boot();
  const r = a.w.mergeRemote(
    L({ tasks: [{ t: 'Read', done: true }, { t: 'Lab' }], mt: { tasks: t0 + 1 } }),
    L({ tasks: [{ t: 'read' }, { t: 'Quiz' }], mt: { tasks: t0 + 2 } }),
    { tasks: 1 },
    t0 + 9
  );
  assert.deepEqual(plain(r.state.tasks.map(x => x.t)), ['Read', 'Lab', 'Quiz']);
  a.close();
});

test('both sides changed paths: both paths stay, local copy wins for the same id', () => {
  const a = boot();
  const r = a.w.mergeRemote(
    L({ paths: [{ id: 'a', name: 'Mine' }], mt: { paths: t0 + 1 } }),
    L({
      paths: [
        { id: 'a', name: 'Theirs' },
        { id: 'b', name: 'Other' }
      ],
      mt: { paths: t0 + 2 }
    }),
    { paths: 1 },
    t0 + 9
  );
  assert.deepEqual(plain(r.state.paths.map(p => p.name)), ['Mine', 'Other']);
  a.close();
});

test('same content in another key order is not a change', () => {
  const a = boot();
  const r = a.w.mergeRemote(
    L({ one: { '2026-12-01': { t: 'x', done: false }, '2026-12-02': { t: 'y', done: true } } }),
    L({ one: { '2026-12-02': { done: true, t: 'y' }, '2026-12-01': { done: false, t: 'x' } } }),
    { one: 1 },
    t0
  );
  assert.equal(r.push, false);
  assert.deepEqual(plain(r.conflicts), []);
  a.close();
});

test("offline edit survives a reconnect, and the other device's change is kept too", () => {
  const a = boot({ local: false });
  const pushes = [];
  a.w.hubPush = d => pushes.push(d);
  a.w.hubRemote({ v: 1, goal: 10, mt: {} }); // first contact with the server

  a.run("S.tasks.push({ t: 'Offline task', done: false }); save();"); // edited on this device
  assert.equal(a.run('DIRTY.tasks'), 1, 'marked as not yet confirmed');

  // meanwhile another device saved a session
  const other = { date: '2026-12-05', src: 'YouTube', min: 40, note: 'phone' };
  a.w.hubRemote({ v: 1, goal: 10, logs: [other], mt: { logs: Date.now() + 5000 } });

  assert.equal(a.S.tasks.length, 1, 'my task is still here');
  assert.equal(a.S.logs.length, 1, 'their session arrived');
  assert.ok(pushes.length >= 2, 'my change was sent again');

  // server confirms my last write: tasks are clean again
  a.w.hubAcked(pushes[pushes.length - 1]);
  assert.equal(a.run('DIRTY.tasks'), undefined);
  a.close();
});

test('dirty marks survive a reload', () => {
  const a = boot({ local: false });
  a.w.hubPush = () => {};
  a.run("S.quote = 'Keep going'; save();");
  const saved = a.w.localStorage.getItem('growthHubV1:u1:dirty');
  assert.match(saved, /quote/);
  a.close();
});

test('local mode never marks sections dirty', () => {
  const a = boot({ local: true });
  a.run("S.quote = 'x'; save();");
  assert.deepEqual(plain(a.run('DIRTY')), {});
  a.close();
});
