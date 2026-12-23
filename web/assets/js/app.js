/* App shell: page list, render(), start-up (hubBoot) and the local-mode safety net. */

const VIEWS = { dash, study, profile };
function goalSelect() {
  const g = $('#set-goal');
  if (!g || !S) return;
  const list = GOALS.includes(S.goal) ? GOALS : [...GOALS, S.goal].sort((a, b) => a - b);
  if (g.options.length !== list.length || !list.every((n, i) => +g.options[i].value === n))
    g.innerHTML = list.map(n => `<option value="${n}" data-icon="bullseye">${n} hours</option>`).join('');
  g.value = String(S.goal);
}
function quoteField() {
  const q = $('#set-quote');
  if (!q || !S || document.activeElement === q) return;
  q.value = S.quote || '';
  const c = $('#set-quote-n');
  if (c) c.textContent = q.value.length + ' / 140';
}
function render() {
  for (const k in VIEWS) {
    $('#' + k).innerHTML = VIEWS[k]();
  }
  document.querySelectorAll('.page').forEach(el => el.classList.toggle('on', el.id === page));
  goalSelect();
  quoteField();
  syncNav();
  const t = document.getElementById('pagetitle');
  if (t) t.textContent = TITLES[page];
  chrome();
  if (window.hubAccount) window.hubAccount();
}

window.hubBoot = u => {
  HUB = u;
  KEY = u.local ? LEGACY : LEGACY + ':' + u.uid;
  if (!u.local) {
    try {
      const old = localStorage.getItem(LEGACY);
      if (old && !localStorage.getItem(KEY)) {
        localStorage.setItem(KEY, old);
        localStorage.removeItem(LEGACY);
      }
    } catch (e) {}
  }
  S = load();
  dirtyLoad();
  secInit();
  tLoad();
  try {
    const ph = sessionStorage.getItem('hubPendingSync');
    if (ph) {
      sessionStorage.removeItem('hubPendingSync');
      history.replaceState(null, '', location.pathname + location.search + ph);
    }
  } catch (e) {}
  render();
  hashSync();
  try {
    const w = sessionStorage.getItem('hubWelcome');
    if (w) {
      sessionStorage.removeItem('hubWelcome');
      say(
        'ok',
        w === 'new' ? 'Account created' : 'Signed in',
        w === 'new'
          ? 'Welcome to Growth Hub. Check your inbox to confirm your email.'
          : firstName()
            ? 'Welcome back, ' + firstName() + '.'
            : 'Welcome back.',
        { key: 'welcome' }
      );
    }
  } catch (e) {}
};

window.hubSignOut = () => {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(tKey());
    localStorage.removeItem(dirtyKey());
  } catch (e) {}
};

/* safety net: if the sign-in code could not load at all, run in local mode instead of a blank page */
setTimeout(() => {
  if (!S && !window.__cloud) {
    window.hubBoot({ uid: 'local', local: true });
    const n = document.getElementById('verifybar');
    if (n) {
      n.hidden = false;
      n.className = 'sg-note danger';
      n.querySelector('div').textContent =
        'Sign-in could not load, so Growth Hub is running in local mode. Reload the page to try again.';
    }
  }
}, 2500);

/* lets the app open offline once it has been visited (needs https, or localhost while developing) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* Hide the loading screen once the app has started, even if start-up fails.
   soft-glass.js is deferred, so it may not be there yet. */
const startHub = window.hubBoot;
window.hubBoot = u => {
  const done = () => window.SGS && SGS.loader && SGS.loader.hide();
  try {
    startHub(u);
  } finally {
    if (window.SGS) done();
    else document.addEventListener('DOMContentLoaded', done, { once: true });
  }
};

/* the theme's offline notice says changes are lost, which is not true here */
window.addEventListener('load', () => {
  const note = document.querySelector('.sg-offline');
  if (note) note.textContent = 'You are offline. Your changes are saved on this device.';
});
