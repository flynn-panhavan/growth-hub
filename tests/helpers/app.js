'use strict';
/* Boots the real Growth Hub page (web/index.html and its scripts) inside jsdom, so tests run the same code
   as the browser. Cloud files are skipped: tests call hubBoot and hubRemote themselves. */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const WEB = path.join(__dirname, '..', '..', 'web');
const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');

/* the app scripts, in the order index.html loads them */
const APP_SCRIPTS = [...html.matchAll(/<script src="(assets\/js\/[^"]+)"/g)]
  .map(m => m[1])
  .filter(f => !/firebase-init|cloud\.js/.test(f));

const opened = [];
/* close every fake window (timers inside would keep Node running); call from after() in each test file */
const closeAll = () => {
  while (opened.length) opened.pop().close();
};
/* copies a value from the page into this realm so assert.deepEqual can compare it */
const plain = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

function boot({ local = true, store = {}, user } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    if (!/not implemented/i.test(e.message)) errors.push(e.message);
  });
  const dom = new JSDOM(html.replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g, ''), {
    url: 'http://localhost:8000/index.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc
  });
  const w = dom.window;
  opened.push(w);
  Object.entries(store).forEach(([k, v]) =>
    w.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
  );
  w.scrollTo = () => {};
  w.HUBFB = { state: 'local' };
  w.addEventListener('error', e => errors.push(e.message));
  for (const f of APP_SCRIPTS) {
    const s = w.document.createElement('script');
    s.textContent = fs.readFileSync(path.join(WEB, f), 'utf8') + '\n//# sourceURL=' + f;
    w.document.body.appendChild(s);
  }
  w.hubBoot(
    local
      ? { uid: 'local', local: true }
      : Object.assign({ uid: 'u1', name: 'Test', email: 't@example.com' }, user)
  );
  const api = {
    w,
    errors,
    /* run code in the page and return the result, e.g. api.run('S.tasks.length') */
    run: code => w.eval(code),
    get S() {
      return w.eval('S');
    },
    click(sel) {
      const el = w.document.querySelector(sel);
      if (!el) throw new Error('No element for ' + sel);
      el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    },
    close: () => w.close()
  };
  return api;
}

module.exports = { boot, closeAll, plain, WEB, APP_SCRIPTS, html };
