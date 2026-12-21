/* Core: small helpers, constants, the app state (S), saving and loading, cloud data shape, toasts and confirmations. */

const $ = s => document.querySelector(s);
let KEY = 'growthHubV1';
const LEGACY = 'growthHubV1';
const day = d => (d || new Date()).toLocaleDateString('en-CA');
const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const hrs = m => (m / 60).toFixed(1);
const QUOTES = [
  'Small steps every day beat big steps once a month.',
  'You do not need to be perfect. You need to show up.',
  'One lab today is one skill tomorrow.',
  'Slow progress is still progress.',
  'Learn it, practice it, write it down.',
  "Your future SOC job is built by today's study.",
  'Be patient with your English. It grows every day.'
];
const SOURCES = [
  'TryHackMe',
  'Hack The Box',
  'LetsDefend',
  'Cisco NetAcad',
  'YouTube',
  'English practice',
  'Other'
];
const ROLES = [
  'SOC Analyst (Tier 1)',
  'SOC Analyst (Tier 2)',
  'Network Administrator',
  'Network Engineer',
  'Security Analyst',
  'Penetration Tester',
  'Other'
];
const PROF = () => ({ name: '', headline: '', role: '', location: '', bio: '', target: '', photo: '' });
let S = null,
  page = 'dash',
  HUB = null;
const blank = () => ({
  goal: 10,
  profile: PROF(),
  quote: '',
  one: {},
  tasks: [],
  logs: [],
  paths: [],
  pathCur: '',
  mt: {}
});
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d) {
      const o = Object.assign(blank(), d);
      delete o.cv;
      delete o.apps;
      delete o.certs;
      o.paths = window.lpClean ? lpClean(d.paths) : [];
      o.pathCur = typeof d.pathCur === 'string' ? d.pathCur.slice(0, 24) : '';
      o.profile = cleanProfile(d.profile);
      o.mt = cleanMt(d.mt);
      return o;
    }
  } catch (e) {}
  return blank();
}
function save() {
  stamp();
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
  if (window.hubPush) window.hubPush(toDb(S));
}
const arr = a => (Array.isArray(a) ? a : a ? Object.values(a) : []);
function toDb(x) {
  return JSON.parse(JSON.stringify({ ...x, v: 1 }));
}
function fromDb(d) {
  if (!d) return blank();
  return {
    goal: +d.goal || 10,
    profile: cleanProfile(d.profile),
    quote: typeof d.quote === 'string' ? d.quote : '',
    one: d.one || {},
    tasks: arr(d.tasks),
    logs: arr(d.logs),
    paths: window.lpClean ? lpClean(d.paths) : [],
    pathCur: typeof d.pathCur === 'string' ? d.pathCur.slice(0, 24) : '',
    skip: arr(d.skip),
    sync: d.sync,
    mt: cleanMt(d.mt)
  };
}
function streak() {
  const d = new Set(S.logs.map(l => l.date));
  for (const k in S.one) if (S.one[k].done) d.add(k);
  let n = 0,
    c = new Date();
  if (!d.has(day(c))) c.setDate(c.getDate() - 1);
  while (d.has(day(c))) {
    n++;
    c.setDate(c.getDate() - 1);
  }
  return n;
}
function week() {
  const o = [];
  for (let i = 6; i >= 0; i--) {
    const c = new Date();
    c.setDate(c.getDate() - i);
    const k = day(c);
    o.push({
      d: c.toLocaleDateString('en', { weekday: 'short' }),
      m: S.logs.filter(l => l.date === k).reduce((a, l) => a + l.min, 0)
    });
  }
  return o;
}
const mottoText = () => (S.quote && S.quote.trim()) || QUOTES[new Date().getDate() % QUOTES.length];
const bar = (p, c) =>
  `<div class="sg-meter ${c || ''}" role="presentation"><span style="--value:${Math.max(0, Math.min(100, p || 0))}%"></span></div>`;

const TITLES = { dash: 'Dashboard', study: 'Study', profile: 'Profile', settings: 'Settings' };
const RANGES = { '7d': ['7d', 'Last 7 days'], '4w': ['4w', 'Last 4 weeks'], '12w': ['12w', 'Last 12 weeks'] };
const SRC_ICON = {
  TryHackMe: 'laptop-code',
  'Hack The Box': 'cube',
  LetsDefend: 'shield-halved',
  'Cisco NetAcad': 'network-wired',
  YouTube: 'play',
  'English practice': 'language',
  Other: 'ellipsis'
};
const GOALS = [5, 10, 15, 20, 25, 30];
const empty = (ic, t) =>
  `<div class="sg-empty sm"><i class="fa-solid ${ic}" aria-hidden="true"></i>${t}</div>`;
const panel = (id, title, body, head) =>
  `<section class="sg-panel" aria-labelledby="${id}"><div class="sg-panel-head"><h2 id="${id}">${title}</h2>${head || ''}</div>${body}</section>`;
const X = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';

/* ---- action feedback: every click or action answers with a toast; risky ones ask first (Soft Glass SGS.toast / SGS.confirm) ---- */
const say = (type, title, message, extra) => {
  const o = Object.assign({ type, title, message }, extra || {});
  if (window.SGS) SGS.toast(o);
  else document.addEventListener('DOMContentLoaded', () => window.SGS && SGS.toast(o), { once: true });
};
const ask = o =>
  window.SGS ? SGS.confirm(o) : Promise.resolve(window.confirm((o.title || '') + '\n' + (o.message || '')));
const undoOf = snap => ({
  label: 'Undo',
  onClick: () => {
    try {
      S = JSON.parse(snap);
      save();
      render();
      say('info', 'Restored', 'Your change was undone.', { key: 'undo' });
    } catch (e) {}
  }
});
