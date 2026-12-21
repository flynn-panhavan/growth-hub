'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { boot, closeAll, plain } = require('./helpers/app');

after(closeAll);

function start(template = 'ccna') {
  const a = boot();
  a.w.confirm = () => true; // "are you sure?" dialogs answer yes
  a.click('#nav [data-i="path"]');
  a.click(`[data-a="lp-usetpl"][data-i="${template}"]`);
  a.click('[data-a="lp-view"][data-i="map"]'); // tests below use the side-by-side layout
  return a;
}
function submit(a, selector, values) {
  const f = a.w.document.querySelector(selector);
  Object.entries(values).forEach(([k, v]) => {
    f.elements[k].value = v;
  });
  f.dispatchEvent(new a.w.Event('submit', { bubbles: true, cancelable: true }));
}
const path = a => plain(a.run('lpCur()'));

test('the first visit offers templates and a blank path', () => {
  const a = boot();
  a.click('#nav [data-i="path"]');
  const html = a.w.document.getElementById('path').innerHTML;
  assert.match(html, /IT foundation/);
  assert.match(html, /Blank path/);
  a.close();
});

test('a template becomes a saved path', () => {
  const a = start('ccna');
  const p = path(a);
  assert.equal(p.name, 'Networking: CCNA');
  assert.equal(p.phases.length, 7);
  assert.equal(a.S.pathCur, p.id);
  assert.ok(JSON.parse(a.w.localStorage.getItem('growthHubV1')).paths.length === 1);
  a.close();
});

test('the circle moves a step from To do to In progress to Done to To do', () => {
  const a = start();
  const first = () => a.run('lpCur().phases[0].items[0].st');
  const dot = () => a.click('.lp-lane:nth-child(1) .lp-item:nth-child(1) .lp-dot');
  assert.equal(first(), 'todo');
  dot();
  assert.equal(first(), 'doing');
  dot();
  assert.equal(first(), 'done');
  dot();
  assert.equal(first(), 'todo');
  a.close();
});

test('progress is counted from finished steps', () => {
  const a = start();
  a.run('lpCur().phases[0].items.forEach(i => { i.st = "done"; }); save(); render();');
  const stats = plain(a.run('lpStats(lpCur())'));
  assert.equal(stats.d, 4);
  assert.equal(stats.pct, Math.round((4 / stats.n) * 100));
  assert.match(a.w.document.querySelector('.lp-ring').getAttribute('aria-label'), /^\d+% complete$/);
  a.close();
});

test('edit mode: add a step, save it, and unsafe links are refused', () => {
  const a = start();
  const before = a.run('lpCur().phases[0].items.length');
  a.click('[data-a="lp-edit"]');
  a.click('.lp-lane:nth-child(1) [data-a="lp-additem"]');
  assert.equal(a.run('lpCur().phases[0].items.length'), before + 1);

  submit(a, 'form[data-lpf="item"]', {
    t: 'Hacky',
    kind: 'lab',
    st: 'todo',
    h: '2',
    url: 'javascript:alert(1)',
    note: '',
    phase: a.run('lpCur().phases[0].id')
  });
  assert.notEqual(a.run('lpCur().phases[0].items.at(-1).t'), 'Hacky', 'nothing saved with an unsafe link');

  submit(a, 'form[data-lpf="item"]', {
    t: 'Packet Tracer lab',
    kind: 'lab',
    st: 'todo',
    h: '2.5',
    url: 'netacad.com/x',
    note: 'Do it',
    phase: a.run('lpCur().phases[0].id')
  });
  const it = plain(a.run('lpCur().phases[0].items.at(-1)'));
  assert.equal(it.t, 'Packet Tracer lab');
  assert.equal(it.h, 2.5);
  assert.equal(it.url, 'https://netacad.com/x');
  a.close();
});

test('moving a step down past the end of a phase puts it in the next phase', () => {
  const a = start();
  a.run('LP.edit = true;');
  const lastOfFirst = plain(a.run('lpCur().phases[0].items.at(-1)'));
  a.run(`LP.sel = { k: 'item', id: '${lastOfFirst.id}' }; render();`);
  a.click(`[data-a="lp-mvit"][data-i="${lastOfFirst.id}"][data-d="1"]`);
  assert.equal(a.run(`lpCur().phases[1].items[0].id`), lastOfFirst.id);
  a.close();
});

test('phases can be added, renamed and reordered', () => {
  const a = start();
  a.click('[data-a="lp-edit"]');
  a.click('.lp-lane-new [data-a="lp-addphase"]');
  assert.equal(a.run('lpCur().phases.length'), 8);
  submit(a, 'form[data-lpf="phase"]', { name: 'Extra phase' });
  assert.equal(a.run('lpCur().phases.at(-1).name'), 'Extra phase');
  const id = a.run('lpCur().phases.at(-1).id');
  a.click(`[data-a="lp-mvph"][data-i="${id}"][data-d="-1"]`);
  assert.equal(a.run('lpCur().phases.at(-2).name'), 'Extra phase');
  a.close();
});

test('delete a step', () => {
  const a = start();
  a.click('[data-a="lp-edit"]');
  a.click('.lp-lane:nth-child(1) .lp-item:nth-child(1) .lp-card');
  const n = a.run('lpCur().phases[0].items.length');
  a.click('[data-a="lp-delit"]');
  assert.equal(a.run('lpCur().phases[0].items.length'), n - 1);
  a.close();
});

test('duplicate makes a fresh copy, delete removes a path', async () => {
  const a = start();
  a.click('[data-a="lp-edit"]');
  a.run('lpCur().phases[0].items[0].st = "done"; save();');
  a.click('[data-a="lp-dup"]');
  assert.equal(a.run('lpPaths().length'), 2);
  assert.equal(a.run('lpCur().phases[0].items[0].st'), 'todo', 'the copy starts clean');
  assert.notEqual(a.run('lpPaths()[0].id'), a.run('lpPaths()[1].id'));
  a.click('[data-a="lp-delpath"]');
  await new Promise(r => setTimeout(r, 20));
  assert.equal(a.run('lpPaths().length'), 1);
  a.close();
});

test('a blank path starts in edit mode with one empty phase', () => {
  const a = start('blank');
  assert.equal(a.run('LP.edit'), true);
  assert.equal(a.run('lpCur().phases.length'), 1);
  assert.equal(a.run('lpCur().phases[0].items.length'), 0);
  a.close();
});

test('target date gives a weekly hours hint', () => {
  const a = start();
  const d = new Date();
  d.setDate(d.getDate() + 70);
  a.run(`lpCur().target = '${d.toLocaleDateString('en-CA')}'; render();`);
  assert.match(a.w.document.getElementById('path').textContent, /plan about [\d.]+ hours a week/);
  a.close();
});

test('the dashboard shows the open path and what is next', () => {
  const a = start();
  a.click('#nav [data-i="dash"]');
  const text = a.w.document.getElementById('dash').textContent;
  assert.match(text, /Networking: CCNA/);
  assert.match(text, /Up next:/);
  a.close();
});

test('step details: status buttons set the status, and estimate and phase are shown', () => {
  const a = start();
  a.click('.lp-lane:nth-child(2) .lp-item:nth-child(1) .lp-card');
  const doc = a.w.document;
  assert.equal(doc.querySelectorAll('.lp-status button').length, 3);
  assert.equal(doc.querySelector('.lp-status button[aria-pressed="true"]').dataset.v, 'todo');
  const tiles = [...doc.querySelectorAll('.lp-tile')].map(
    t => t.querySelector('dt').textContent + ': ' + t.querySelector('dd').textContent
  );
  assert.deepEqual(tiles, ['Estimate: 6 h', 'Phase: 2 of 7']);
  a.click('.lp-status [data-v="done"]');
  assert.equal(a.run('lpCur().phases[1].items[0].st'), 'done');
  assert.equal(doc.querySelector('.lp-status button[aria-pressed="true"]').dataset.v, 'done');
  a.close();
});

test('the roadmap shows one phase at a time, and can show every phase', () => {
  const a = boot();
  a.click('#nav [data-i="path"]');
  a.click('[data-a="lp-usetpl"][data-i="foundation"]');
  const doc = a.w.document;
  assert.equal(doc.querySelectorAll('.lp-lane').length, 1);
  assert.ok(doc.querySelector('.lp-tab.is-on'));
  const tabs = doc.querySelectorAll('.lp-tab[data-a="lp-ph"]');
  assert.ok(tabs.length > 2);
  a.click('.lp-pager .lp-go:last-child');
  assert.match(doc.querySelector('.lp-tab.is-on .lp-tab-t').textContent, /Networking/);
  assert.match(doc.querySelector('.lp-lane-t').textContent, /Networking/);
  a.click('[data-a="lp-view"][data-i="map"]');
  assert.equal(doc.querySelectorAll('.lp-lane').length, tabs.length);
  a.close();
});
