const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const msg = (t) => { $('msg').textContent = t; };
const store = chrome.storage.local;
const el = (t) => (t ? (t.accum || 0) + (t.status === 'running' ? Date.now() - t.startedAt : 0) : 0);
const fmt = (ms) => { const s = Math.floor(ms / 1000); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'); };
const key = (dt) => dt.toLocaleDateString('en-CA');
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const big = (min) => (min < 60 ? [String(min), 'min'] : [(Math.round(min / 6) / 10).toString(), 'h']);
const dur = (sec) => { const m = Math.round(sec / 60); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return r ? h + ' h ' + r + ' min' : h + ' h'; };
const DEFAULTS = { goal: 10, minSession: 30, weekMode: 'rolling', badge: true, afterStop: 'quiet' };
const VIEWS = ['timer', 'activity', 'settings'];
let timer = null, sel = '', cfg = { ...DEFAULTS };

// Action feedback: every click answers with a toast; discarding or removing asks first.
const say = (type, title, message, extra) => { if (window.SGS) SGS.toast(Object.assign({ type, title, message }, extra || {})); };
const ask = (o) => (window.SGS ? SGS.confirm(o) : Promise.resolve(true));

function tick() {
  $('clock').textContent = fmt(el(timer));
  $('clock').style.opacity = timer && timer.status === 'paused' ? .55 : 1;
}
setInterval(tick, 1000);

/* ---------- tabs ---------- */
function setView(v, persist) {
  if (!VIEWS.includes(v)) v = 'timer';
  VIEWS.forEach((n, i) => {
    const on = n === v, tab = $('tab-' + n);
    $('v-' + n).hidden = !on;
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
    if (on) tab.parentElement.dataset.i = i;
  });
  document.querySelector('main').scrollTop = 0;
  if (persist) store.set({ view: v });
}
document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view, true); });
document.querySelector('.tabs').addEventListener('keydown', (e) => {
  const i = VIEWS.findIndex((n) => $('tab-' + n).getAttribute('aria-selected') === 'true');
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const n = VIEWS[(i + d + VIEWS.length) % VIEWS.length];
  setView(n, true); $('tab-' + n).focus();
});

/* ---------- data helpers ---------- */
function weekDays(mode) {
  const out = [], today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today);
  start.setDate(today.getDate() - (mode === 'calendar' ? (today.getDay() + 6) % 7 : 6));
  for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); out.push({ date: d, k: key(d), future: d > today && key(d) !== key(today), today: key(d) === key(today) }); }
  return out;
}
function streak(daily) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  if (!sum(daily[key(d)])) d.setDate(d.getDate() - 1);   // today may not have started yet
  let n = 0;
  while (Math.round(sum(daily[key(d)]) / 60) > 0 && n < 3650) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- render ---------- */
function summary(daily) {
  const goal = cfg.goal, days = weekDays(cfg.weekMode);
  const today = sum(daily[key(new Date())]);
  const week = days.reduce((a, d) => a + (d.future ? 0 : sum(daily[d.k])), 0);
  const tm = Math.round(today / 60), wm = Math.round(week / 60), pct = Math.min(100, Math.round(wm / (goal * 60) * 100));
  const t = big(tm), w = big(wm), n = Object.keys(daily[key(new Date())] || {}).length;
  $('m-today').textContent = t[0]; $('m-today-u').textContent = t[1];
  $('m-today-f').textContent = tm ? n + (n === 1 ? ' site' : ' sites') + ' studied' : 'Nothing saved yet';
  $('m-week').textContent = w[0]; $('m-week-u').textContent = (w[1] === 'h' ? 'h' : 'min') + ' of ' + goal + ' h';
  $('m-meter').style.setProperty('--value', pct + '%');
  $('m-week-f').textContent = pct >= 100 ? 'Weekly goal reached' : (100 - pct) + '% to go';

  // Activity tab
  const wt = big(wm), elapsed = days.filter((d) => !d.future).length, s = streak(daily);
  $('a-total').textContent = wt[0]; $('a-total-u').textContent = wt[1];
  $('a-total-f').textContent = pct + '% of ' + goal + ' h goal';
  $('a-streak').textContent = s; $('a-streak-u').textContent = s === 1 ? 'day' : 'days';
  $('a-streak-f').textContent = s ? (sum(daily[key(new Date())]) ? 'Including today' : 'Study today to keep it') : 'Start one today';
  $('a-avg').textContent = wm ? 'Avg ' + dur(week / elapsed) + ' / day' : '';
  const max = Math.max(1800, ...days.map((d) => sum(daily[d.k])));
  $('week').innerHTML = days.map((d) => {
    const sec = sum(daily[d.k]), label = d.date.toLocaleDateString([], { weekday: 'short' });
    const short = sec ? (Math.round(sec / 60) >= 60 ? (Math.round(sec / 360) / 10) + 'h' : Math.round(sec / 60) + 'm') : '';
    return `<div class="sg-day${d.today ? ' today' : ''}${sec ? '' : ' empty'}${d.future ? ' future' : ''}" title="${esc(label)}: ${esc(dur(sec))}"><small>${short}</small><i style="--h:${Math.round(sec / max * 100)}%"></i><span>${esc(label)}</span><span class="sg-sr">${esc(dur(sec))}</span></div>`;
  }).join('');
  const bySite = {};
  days.forEach((d) => Object.entries(daily[d.k] || {}).forEach(([k, v]) => { bySite[k] = (bySite[k] || 0) + v; }));
  const top = Object.entries(bySite).sort((a, b) => b[1] - a[1]).slice(0, 4);
  $('top').innerHTML = top.map(([k, v]) => `<li class="site"><span>${esc(k)}</span><b>${esc(dur(v))}</b><div class="sg-meter" role="presentation"><span style="--value:${Math.round(v / top[0][1] * 100)}%"></span></div></li>`).join('') || '<li class="m">No study time this week yet.</li>';
}

function applyConfig() {
  const set = (id, fn) => { const n = $(id); if (document.activeElement !== n) fn(n); };
  set('goal', (n) => { n.value = cfg.goal; });
  set('minsec', (n) => { n.value = String(cfg.minSession); });
  set('after', (n) => { n.value = cfg.afterStop; });
  $('badge-on').checked = !!cfg.badge;
  document.querySelectorAll('[data-week]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.week === cfg.weekMode));
}

async function render() {
  const d = await store.get(['timer', 'sites', 'daily', 'hub', 'lastSite', 'lastSend', 'goal', 'minSession', 'weekMode', 'badge', 'afterStop']);
  cfg = {
    goal: Math.min(100, Math.max(1, +d.goal || DEFAULTS.goal)),
    minSession: [10, 30, 60, 300].includes(+d.minSession) ? +d.minSession : DEFAULTS.minSession,
    weekMode: d.weekMode === 'calendar' ? 'calendar' : 'rolling',
    badge: d.badge !== false,
    afterStop: d.afterStop || DEFAULTS.afterStop,
  };
  timer = d.timer || null;
  const sites = d.sites || [], daily = d.daily || {};
  if (!sel) sel = timer ? timer.site : (sites.includes(d.lastSite) ? d.lastSite : '');
  const st = timer ? timer.status : 'idle';

  // timer tab
  $('status').textContent = st === 'idle' ? (sel ? sel : 'Choose a site to start') : timer.site;
  $('badge').className = 'sg-badge ' + (st === 'running' ? 'ok' : st === 'paused' ? 'warn' : 'plain');
  $('badge-t').textContent = st === 'running' ? 'Running' : st === 'paused' ? 'Paused' : 'Ready';
  $('state').textContent = st === 'running' ? 'Studying ' + timer.site : st === 'paused' ? 'Paused on ' + timer.site : 'Study tracker';
  $('pick').hidden = !!timer;
  $('chips').innerHTML = sites.map((s) => `<span class="chip"><button type="button" data-pick="${esc(s)}" aria-pressed="${s === sel}">${esc(s)}</button><button type="button" data-del="${esc(s)}" aria-label="Remove ${esc(s)}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></span>`).join('') || '<span class="m">No sites yet. Add one below.</span>';
  $('ctrl').innerHTML = st === 'idle'
    ? `<button type="button" class="sg-btn primary" data-do="start" ${sel ? '' : 'disabled'}><i class="fa-solid fa-play" aria-hidden="true"></i> Start</button>`
    : `<button type="button" class="sg-btn ${st === 'running' ? '' : 'primary'}" data-do="${st === 'running' ? 'pause' : 'resume'}"><i class="fa-solid ${st === 'running' ? 'fa-pause' : 'fa-play'}" aria-hidden="true"></i> ${st === 'running' ? 'Pause' : 'Resume'}</button><button type="button" class="sg-btn ${st === 'running' ? 'primary' : ''}" data-do="stop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop and save</button>`;

  // activity tab
  const t = daily[key(new Date())] || {};
  $('total').textContent = dur(sum(t));
  $('list').innerHTML = Object.entries(t).map(([k, s]) => `<li><span>${esc(k)}</span><b>${esc(dur(s))}</b></li>`).join('') || '<li class="m">Nothing saved yet today.</li>';
  summary(daily);

  // settings + footer
  applyConfig();
  if (document.activeElement !== $('hub')) $('hub').value = d.hub || '';
  $('open-hub').disabled = !d.hub;
  const ls = d.lastSend, tm = (x) => new Date(x).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const ft = !ls ? 'Not sent yet' : ls.state === 'sending' ? 'Sending...' : ls.state === 'ok' ? `Sent at ${tm(ls.t)} · ${ls.n} ${ls.n === 1 ? 'entry' : 'entries'}` : ls.msg;
  $('sendtxt').textContent = ft; $('sendtxt').title = ft;
  $('sendstat').className = 'sync' + (ls && ls.state === 'ok' ? ' ok' : ls && (ls.state === 'error' || ls.state === 'warn') ? ' bad' : ls && ls.state === 'sending' ? ' busy' : '');
  $('sendstat').firstElementChild.className = 'fa-solid ' + (ls && ls.state === 'ok' ? 'fa-circle-check' : ls && (ls.state === 'error' || ls.state === 'warn') ? 'fa-circle-exclamation' : ls && ls.state === 'sending' ? 'fa-spinner' : 'fa-cloud');
  $('send').disabled = !!ls && ls.state === 'sending';
  tick();
}

/* ---------- timer actions ---------- */
async function act(a) {
  const now = Date.now();
  if (a === 'start' && sel) { await store.set({ timer: { site: sel, status: 'running', startedAt: now, accum: 0 }, lastSite: sel }); msg(''); say('ok', 'Timer started', sel, { key: 'timer' }); }
  if (a === 'pause' && timer) { await store.set({ timer: { ...timer, status: 'paused', accum: el(timer), startedAt: null } }); say('info', 'Timer paused', timer.site, { key: 'timer' }); }
  if (a === 'resume' && timer) { await store.set({ timer: { ...timer, status: 'running', startedAt: now } }); say('ok', 'Timer resumed', timer.site, { key: 'timer' }); }
  if (a === 'stop' && timer) {
    const sec = Math.round(el(timer) / 1000), min = cfg.minSession;
    const minTxt = min >= 60 ? min / 60 + (min === 60 ? ' minute' : ' minutes') : min + ' seconds';
    if (sec < min && !(await ask({ title: 'Stop without saving?', message: 'This session is under ' + minTxt + ', so it will not be saved.', tone: 'warn', confirmText: 'Stop and discard', cancelText: 'Keep timing' }))) return;
    if (sec >= min) {
      const k = key(new Date());
      const { daily = {} } = await store.get('daily');
      daily[k] = daily[k] || {};
      daily[k][timer.site] = (daily[k][timer.site] || 0) + sec;
      await store.set({ daily });
      msg('Saved ' + Math.max(1, Math.round(sec / 60)) + ' min to ' + timer.site + '.'); say('ok', 'Session saved', Math.max(1, Math.round(sec / 60)) + ' min on ' + timer.site);
    } else { msg('Under ' + minTxt + ', so it was not saved.'); say('warn', 'Session discarded', 'Under ' + minTxt + ', so it was not saved.'); }
    await store.remove('timer');
    const o = await store.get(['afterStop', 'hub']);
    if (sec >= min && o.hub && (o.afterStop || 'quiet') !== 'none') chrome.runtime.sendMessage({ type: 'send', mode: o.afterStop });
  }
  render();
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.pick) { sel = d.pick; say('info', 'Site selected', sel, { key: 'pick', duration: 2000 }); await store.set({ lastSite: sel }); return render(); }
  if (d.del) {
    if (!(await ask({ title: 'Remove ' + d.del + '?', message: 'It will be removed from your site list. Time you already saved is kept.', tone: 'danger', confirmText: 'Remove site' }))) return;
    const { sites = [] } = await store.get('sites');
    await store.set({ sites: sites.filter((x) => x !== d.del) });
    if (sel === d.del) sel = '';
    say('ok', 'Site removed', d.del);
    return render();
  }
  if (d.do) return act(d.do);
  if (d.week) { await store.set({ weekMode: d.week }); say('ok', 'Week range updated', d.week === 'calendar' ? 'Monday to Sunday' : 'Last 7 days', { key: 'pref' }); return render(); }
});

$('add').onclick = async () => {
  let v = $('site').value.trim(); if (!v) return;
  if (/^(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v)) v = v.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  v = v.slice(0, 40);
  const { sites = [] } = await store.get('sites');
  const had = sites.includes(v);
  if (!had) sites.push(v);
  await store.set({ sites, lastSite: v });
  sel = v; $('site').value = ''; say(had ? 'info' : 'ok', had ? 'Site already in your list' : 'Site added', v); render();
};
$('site').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('add').click(); });

/* ---------- settings ---------- */
$('goal').addEventListener('change', async () => {
  const g = Math.min(100, Math.max(1, Math.round(+$('goal').value) || DEFAULTS.goal));
  await store.set({ goal: g }); $('goal').value = g;
  say('ok', 'Weekly goal updated', g + ' hours a week', { key: 'goal' }); render();
});
$('minsec').addEventListener('change', async () => { await store.set({ minSession: +$('minsec').value }); say('ok', 'Preference saved', 'Shortest session: ' + $('minsec').selectedOptions[0].textContent, { key: 'pref' }); });
$('after').addEventListener('change', () => { store.set({ afterStop: $('after').value }); say('ok', 'Preference saved', 'After Stop: ' + $('after').selectedOptions[0].textContent, { key: 'pref' }); });
$('badge-on').addEventListener('change', async () => { await store.set({ badge: $('badge-on').checked }); say('ok', 'Toolbar badge ' + ($('badge-on').checked ? 'on' : 'off'), '', { key: 'pref' }); });

$('connect').onclick = async () => {
  try { const u = new URL($('hub').value.trim()); await store.set({ hub: u.href }); $('cmsg').textContent = 'Address saved. Now press Send.'; say('ok', 'Address saved', 'Now press Send to update Growth Hub.'); render(); }
  catch { $('cmsg').textContent = 'Paste the full address from your browser bar (starts with file:/// or https://).'; say('warn', 'That address does not look right', 'Paste the full address from your browser bar (file:/// or https://).'); }
};
$('open-hub').onclick = async () => { const { hub } = await store.get('hub'); if (hub) chrome.tabs.create({ url: hub.split('#')[0] }); };

/* ---------- data: export, import, copy, clear ---------- */
const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];
function cleanDaily(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const out = {}; let n = 0;
  for (const [d, doms] of Object.entries(obj)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !doms || typeof doms !== 'object') continue;
    for (const [dom, raw] of Object.entries(doms)) {
      const s = Math.round(+raw);
      if (!dom || dom.length > 40 || BAD_KEYS.includes(dom) || !(s > 0) || s > 86400) continue;
      (out[d] = out[d] || {})[dom] = s; n++;
    }
  }
  return n ? { daily: out, n } : null;
}
$('export').onclick = async () => {
  const d = await store.get(['daily', 'sites', 'goal', 'minSession', 'weekMode', 'afterStop']);
  const blob = new Blob([JSON.stringify({ app: 'growth-hub-tracker', version: 1, exportedAt: new Date().toISOString(), daily: d.daily || {}, sites: d.sites || [], settings: { goal: d.goal, minSession: d.minSession, weekMode: d.weekMode, afterStop: d.afterStop } }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'growth-hub-tracker-' + key(new Date()) + '.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say('ok', 'Backup exported', 'Check your Downloads folder.');
};
$('import').onclick = () => $('import-file').click();
$('import-file').addEventListener('change', async () => {
  const f = $('import-file').files[0]; $('import-file').value = '';
  if (!f) return;
  let data;
  try { if (f.size > 5e6) throw 0; data = JSON.parse(await f.text()); } catch { return say('danger', 'Could not read that file', 'Choose a backup exported from this tracker.'); }
  const c = cleanDaily(data && data.daily);
  if (!c) return say('warn', 'Nothing to import', 'That file has no study time in it.');
  if (!(await ask({ title: 'Import ' + c.n + (c.n === 1 ? ' entry?' : ' entries?'), message: 'They are merged with your history. Where a day and site already exist, the larger time is kept, so nothing is counted twice.', confirmText: 'Import' }))) return;
  const { daily = {}, sites = [] } = await store.get(['daily', 'sites']);
  for (const [d, doms] of Object.entries(c.daily)) for (const [dom, s] of Object.entries(doms)) { daily[d] = daily[d] || {}; daily[d][dom] = Math.max(daily[d][dom] || 0, s); }
  const newSites = Array.isArray(data.sites) ? data.sites.filter((s) => typeof s === 'string' && s && s.length <= 40 && !sites.includes(s)).slice(0, 50) : [];
  await store.set({ daily, sites: sites.concat(newSites) });
  say('ok', 'Backup imported', c.n + (c.n === 1 ? ' entry' : ' entries') + ' merged.'); render();
});
$('copy').onclick = async () => {
  const { daily = {} } = await store.get('daily');
  const sessions = [];
  for (const [date, doms] of Object.entries(daily)) for (const [domain, sec] of Object.entries(doms)) { const min = Math.round(sec / 60); if (min > 0) sessions.push({ id: `${date}:${domain}`, date, min, domain }); }
  try { await navigator.clipboard.writeText(JSON.stringify({ sessions })); say('ok', 'Copied to clipboard', 'In Growth Hub, open Study and paste it in the Backup box.'); }
  catch { say('danger', 'Could not copy', 'Your browser blocked the clipboard. Try again.'); }
};
$('clear').onclick = async () => {
  const { daily = {} } = await store.get('daily');
  const n = Object.values(daily).reduce((a, d) => a + Object.keys(d).length, 0);
  if (!n) return say('info', 'Nothing to clear', 'Your history is already empty.');
  if (!(await ask({ title: 'Clear your study history?', message: 'All saved study time on this device will be removed.', tone: 'danger', details: ['Your sites and settings stay.', 'Time already sent to Growth Hub stays there.'], confirmText: 'Clear history' }))) return;
  await store.remove('daily');
  say('ok', 'History cleared', n + (n === 1 ? ' entry' : ' entries') + ' removed.', { duration: 8000, action: { label: 'Undo', onClick: async () => { await store.set({ daily }); render(); } } });
  render();
};

/* ---------- send ---------- */
// Sending runs in background.js so it finishes (and is confirmed) even if the popup closes.
// Manual Send updates your open Growth Hub tab, or opens it if it is closed.
$('send').onclick = async () => {
  const { hub = '', daily = {} } = await store.get(['hub', 'daily']);
  if (!hub) { setView('settings', true); $('hub').focus(); $('cmsg').textContent = 'Paste your Growth Hub address, then click Save address.'; say('warn', 'Add your Growth Hub address first', 'Paste it under Growth Hub sync, then press Save address.'); return; }
  const has = Object.values(daily).some((doms) => Object.values(doms).some((sec) => Math.round(sec / 60) > 0));
  if (!has) { say('warn', 'Nothing to send yet', 'Press Stop and save first.'); return; }
  $('send').disabled = true;
  chrome.runtime.sendMessage({ type: 'send', mode: 'open' });
};

// Toast when the background send finishes (the popup may still be open).
let lastToastedSend = 0;
chrome.storage.onChanged.addListener((c, area) => {
  if (area !== 'local') return;
  if (c.lastSend || c.timer || c.daily || c.sites) render();
  const n = c.lastSend && c.lastSend.newValue;
  if (!n || n.state === 'sending' || n.t === lastToastedSend) return;
  lastToastedSend = n.t;
  if (n.state === 'ok') say('ok', 'Growth Hub confirmed', n.n + (n.n === 1 ? ' entry' : ' entries') + ' received.', { key: 'send' });
  else say(n.state === 'warn' ? 'warn' : 'danger', n.state === 'warn' ? 'Sent, but not confirmed' : 'Could not send', n.msg, { key: 'send' });
});

/* ---------- start ---------- */
const mf = chrome.runtime.getManifest();
$('ver').textContent = 'v' + mf.version;
if (mf.commands && mf.commands['toggle-timer'] && chrome.commands) chrome.commands.getAll().then((l) => { const c = l.find((x) => x.name === 'toggle-timer'); $('kbd').textContent = (c && c.shortcut) || 'Not set'; }).catch(() => {});
store.get('view').then((d) => setView(d.view)).catch(() => {});
render();

/* the theme's offline notice says changes are lost, which is not true here */
window.addEventListener('load', () => {
  const note = document.querySelector('.sg-offline');
  if (note) note.textContent = 'You are offline. The timer still works.';
});
