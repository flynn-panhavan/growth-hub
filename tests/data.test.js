'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll, plain } = require('./helpers/app');

after(closeAll);
const app = boot();
const call = (fn, ...args) => plain(app.w.eval(fn)(...args));

test('cleanBackup rejects things that are not backups', () => {
  assert.equal(call('cleanBackup', null), null);
  assert.equal(call('cleanBackup', 'text'), null);
  assert.equal(call('cleanBackup', []), null);
  assert.equal(call('cleanBackup', { unrelated: 1 }), null);
});

test('cleanBackup keeps good sessions and drops broken ones', () => {
  const out = call('cleanBackup', {
    app: 'growth-hub',
    data: {
      goal: 12,
      logs: [
        { date: '2026-12-01', src: 'TryHackMe', min: 30, note: 'ok' },
        { date: 'not a date', src: 'TryHackMe', min: 30 },
        { date: '2026-12-02', src: 'TryHackMe', min: -5 },
        null,
        'junk'
      ]
    }
  });
  assert.equal(out.goal, 12);
  assert.equal(out.logs.length, 1);
  assert.equal(out.logs[0].note, 'ok');
});

test('cleanBackup removes the old Career data', () => {
  const out = call('cleanBackup', {
    data: { goal: 5, apps: [{ c: 'x' }], certs: [{ name: 'y' }], cv: { a: true } }
  });
  for (const k of ['apps', 'certs', 'cv']) assert.equal(k in out, false, k);
});

test('cleanProfile limits length and rejects unsafe photos', () => {
  const out = call('cleanProfile', {
    name: 'N'.repeat(200),
    role: 'Wizard',
    target: 'tomorrow',
    photo: 'javascript:alert(1)'
  });
  assert.equal(out.name.length, 60);
  assert.equal(out.role, '');
  assert.equal(out.target, '');
  assert.equal(out.photo, '');
  const good = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(call('cleanProfile', { photo: good }).photo, good);
});

test('cleanMt keeps only real section times', () => {
  const out = call('cleanMt', { tasks: 1700000000000, logs: 'x', bogus: 5, paths: -1, goal: 0 });
  assert.deepEqual(out, { tasks: 1700000000000 });
  assert.deepEqual(call('cleanMt', null), {});
});

test('lpClean makes any input safe', () => {
  const out = call('lpClean', {
    a: {
      id: 'same',
      name: '<b>x</b>',
      target: 'soon',
      phases: {
        p: {
          id: 'same',
          name: '',
          items: [
            {
              id: 'same',
              t: 'T',
              kind: 'constructor',
              st: '__proto__',
              h: '99999',
              url: 'javascript:alert(1)'
            },
            { t: 'Next', url: 'example.com/page' }
          ]
        }
      }
    },
    junk: 'text'
  });
  assert.equal(out.length, 1, 'junk entries are dropped');
  const p = out[0];
  assert.equal(p.name, '<b>x</b>', 'kept as plain text (the page escapes it)');
  assert.equal(p.target, '');
  assert.equal(p.phases[0].name, 'Phase');
  const [a, b] = p.phases[0].items;
  assert.equal(a.kind, 'topic');
  assert.equal(a.st, 'todo');
  assert.equal(a.h, 999);
  assert.equal(a.url, '');
  assert.equal(b.url, 'https://example.com/page');
  const ids = [p.id, p.phases[0].id, a.id, b.id];
  assert.equal(new Set(ids).size, 4, 'every id is unique');
});

test('lpClean limits how much a path can hold', () => {
  const items = Array.from({ length: 200 }, (_, i) => ({ t: 'S' + i }));
  const phases = Array.from({ length: 30 }, () => ({ name: 'P', items }));
  const paths = Array.from({ length: 30 }, () => ({ name: 'Path', phases }));
  const out = call('lpClean', paths);
  assert.equal(out.length, 12);
  assert.equal(out[0].phases.length, 12);
  assert.equal(out[0].phases[0].items.length, 60);
});
