'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot, closeAll, plain, WEB } = require('./helpers/app');

after(closeAll);

const template = ext =>
  fs.readFileSync(path.join(WEB, 'assets/templates/learning-path-template.' + ext), 'utf8');
const open = () => {
  const a = boot();
  a.click('#nav [data-i="path"]');
  return a;
};
const paste = (a, text) => {
  a.w.document.getElementById('lp-imp-text').value = text;
  a.click('[data-a="lp-imppaste"]');
};
const strip = p => ({
  name: p.name,
  desc: p.desc,
  target: p.target,
  phases: p.phases.map(h => ({ name: h.name, items: h.items.map(i => ({ ...i, id: '' })) }))
});

test('both templates import, and give the same path', () => {
  const [md, json] = ['md', 'json'].map(ext => {
    const a = open();
    paste(a, template(ext));
    assert.equal(a.run('lpPaths().length'), 1);
    return strip(plain(a.run('lpCur()')));
  });
  assert.deepEqual(md, json);
  assert.equal(md.name, 'My learning path');
  assert.equal(md.target, '2027-06-30');
  assert.equal(md.phases[0].items[0].h, 10);
  assert.equal(md.phases[0].items[0].url, 'https://www.netacad.com/');
  assert.match(md.phases[0].items[0].note, /subnetting/);
});

test('markdown: status boxes, links, pipes in titles, fences and unsafe links', () => {
  const a = open();
  paste(
    a,
    '```md\n# P\n## Phase 1: Start\n- [x] [Docs](https://a.example) | lab\n- [~] Pipes | and filters\n* Plain | javascript:alert(1)\n```'
  );
  const h = plain(a.run('lpCur().phases[0]'));
  assert.equal(h.name, 'Start');
  assert.deepEqual(
    h.items.map(i => i.st),
    ['done', 'doing', 'todo']
  );
  assert.equal(h.items[0].t, 'Docs');
  assert.equal(h.items[0].url, 'https://a.example/');
  assert.equal(h.items[1].t, 'Pipes | and filters');
  assert.equal(h.items[2].url, '');
});

test('broken or empty input adds nothing', () => {
  const a = open();
  for (const bad of ['', '{"name": "x",}', 'just some words', '{"phases": "no"}']) paste(a, bad);
  assert.equal(a.run('lpPaths().length'), 0);
  assert.deepEqual(a.errors, []);
});

test('choosing a file imports it', async () => {
  const a = open();
  const input = a.w.document.getElementById('lp-imp-file');
  const file = { size: 100, text: async () => template('json') };
  Object.defineProperty(input, 'files', { value: [file] });
  input.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  await new Promise(r => setTimeout(r, 20));
  assert.equal(a.run('lpCur().name'), 'My learning path');
});
