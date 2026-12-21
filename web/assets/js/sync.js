/* Cloud sync: merges what another device saved with what is on this device, section by section,
   and shows the sync badge.

   How it works
   - Every top-level part of the data is a "section" (tasks, logs, paths, ...). Each section has a
     "last changed" time in S.mt.
   - A section changed on this device and not yet confirmed by the server is "dirty" (kept in this
     browser, so it survives a reload while offline).
   - When the server sends data: a section that is not dirty takes the newer side. A dirty section keeps
     the local change and is sent again. If both sides changed the same section, sessions and tasks are
     combined (nothing is lost) and the other sections keep the local change. */

const SECTIONS = ['goal', 'profile', 'quote', 'one', 'tasks', 'logs', 'paths', 'pathCur', 'skip', 'sync'];
let SEC_JSON = {},
  DIRTY = {};

const dirtyKey = () => KEY + ':dirty';
function dirtyLoad() {
  try {
    const d = JSON.parse(localStorage.getItem(dirtyKey()));
    DIRTY = d && typeof d === 'object' ? d : {};
  } catch (e) {
    DIRTY = {};
  }
}
function dirtySave() {
  try {
    localStorage.setItem(dirtyKey(), JSON.stringify(DIRTY));
  } catch (e) {}
}
const secJson = k => {
  const j = JSON.stringify(S[k]);
  return j === undefined ? 'null' : j;
};
function secInit() {
  SEC_JSON = {};
  SECTIONS.forEach(k => {
    SEC_JSON[k] = secJson(k);
  });
}
/* called by save(): sections that changed get a new "last changed" time and are marked dirty */
function stamp() {
  if (!S.mt || typeof S.mt !== 'object') S.mt = {};
  const now = Date.now();
  let any = false;
  SECTIONS.forEach(k => {
    const j = secJson(k);
    if (SEC_JSON[k] === j) return;
    SEC_JSON[k] = j;
    S.mt[k] = Math.max(now, (S.mt[k] || 0) + 1);
    if (HUB && !HUB.local) DIRTY[k] = 1;
    any = true;
  });
  if (any) dirtySave();
}
/* called by cloud.js when the server has confirmed a write: sections that did not change since are clean */
window.hubAcked = sent => {
  const sm = (sent && sent.mt) || {};
  let any = false;
  Object.keys(DIRTY).forEach(k => {
    if (S && (S.mt || {})[k] === sm[k]) {
      delete DIRTY[k];
      any = true;
    }
  });
  if (any) dirtySave();
};

/* JSON with sorted keys, so two copies with the same content compare equal whatever order the keys came in */
const canon = v =>
  JSON.stringify(v, (k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0)))
      : x
  );
const cmpDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
/* both sides changed the same section: combine, so no session or task is lost */
function mergeConflict(k, l, r, skipAll) {
  if (k === 'logs') {
    const skip = new Set(skipAll);
    const seen = new Set();
    const out = [];
    arr(l)
      .concat(arr(r))
      .forEach(x => {
        if (!x || (x.id && skip.has(x.id))) return;
        const key = x.id ? 'id:' + x.id : [x.date, x.src, x.min, x.note || ''].join('|');
        if (seen.has(key)) return;
        seen.add(key);
        out.push(x);
      });
    return out.sort(cmpDate);
  }
  if (k === 'tasks') {
    const seen = new Set();
    return arr(l)
      .concat(arr(r))
      .filter(t => {
        const key = String((t && t.t) || '')
          .trim()
          .toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }
  if (k === 'skip') return [...skipAll];
  if (k === 'one') return Object.assign({}, r, l);
  if (k === 'paths') {
    const ids = new Set(arr(l).map(p => p.id));
    return arr(l).concat(arr(r).filter(p => !ids.has(p.id)));
  }
  return l;
}

/* Pure function (it changes nothing outside): returns the merged state, whether to send it back, and the conflicts. */
function mergeRemote(local, remote, dirty, now) {
  const out = Object.assign({}, local);
  const lm = local.mt || {},
    rm = remote.mt || {},
    mt = {},
    conflicts = [];
  const skipAll = new Set(arr(local.skip).concat(arr(remote.skip)));
  let push = false;
  SECTIONS.forEach(k => {
    const a = lm[k] || 0,
      b = rm[k] || 0;
    if (Math.max(a, b) > 0) mt[k] = Math.max(a, b);
    if (canon(local[k]) === canon(remote[k])) return;
    if (!dirty[k]) {
      if (b >= a) {
        out[k] = remote[k];
        if (b > 0) mt[k] = b;
        else delete mt[k];
      } else push = true;
    } else if (b <= a) push = true;
    else {
      out[k] = mergeConflict(k, local[k], remote[k], skipAll);
      mt[k] = Math.max(now, a + 1, b + 1);
      conflicts.push(k);
      push = true;
    }
  });
  out.mt = mt;
  return { state: out, push, conflicts };
}

let firstRemote = true;
window.hubRemote = raw => {
  if (!S) return;
  if (raw == null) {
    if (firstRemote) {
      firstRemote = false;
      if (window.hubPush) window.hubPush(toDb(S));
    }
    return;
  }
  firstRemote = false;
  const r = mergeRemote(S, fromDb(raw), DIRTY, Date.now());
  const changed = canon(r.state) !== canon(S);
  if (changed) {
    S = r.state;
    r.conflicts.forEach(k => {
      DIRTY[k] = 1;
    });
    if (r.conflicts.length) dirtySave();
    secInit();
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }
  if (r.push && window.hubPush) window.hubPush(toDb(S));
  if (!changed) return;
  const a = document.activeElement;
  if (a && /INPUT|TEXTAREA/.test(a.tagName) && a.value) return;
  render();
};

window.hubStatus = st => {
  const b = document.getElementById('cloudstat');
  if (!b) return;
  const m = {
    synced: ['fa-cloud', 'Synced'],
    saving: ['fa-arrows-rotate', 'Saving'],
    offline: ['fa-cloud-bolt', 'Offline'],
    error: ['fa-triangle-exclamation', 'Not saved']
  }[st];
  if (st === 'error')
    say('danger', 'Not saved', 'Your changes could not be saved to your account. Check your connection.', {
      key: 'cloud',
      duration: 8000
    });
  if (!m) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  b.className =
    'sg-badge ' + (st === 'synced' ? 'ok' : st === 'saving' ? 'plain' : st === 'offline' ? 'warn' : 'danger');
  b.innerHTML = '<i class="fa-solid ' + m[0] + '" aria-hidden="true"></i> ' + m[1];
};
