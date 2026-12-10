const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const msg = (t) => { $('msg').textContent = t; };
const el = (t) => (t ? (t.accum || 0) + (t.status === 'running' ? Date.now() - t.startedAt : 0) : 0);
const fmt = (ms) => { const s = Math.floor(ms / 1000); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'); };
let timer = null, sel = '';
// Action feedback: every click answers with a toast; discarding or removing asks first.
const say = (type, title, message, extra) => { if (window.SGS) SGS.toast(Object.assign({ type, title, message }, extra || {})); };
const ask = (o) => (window.SGS ? SGS.confirm(o) : Promise.resolve(true));

function tick() { $('clock').textContent = fmt(el(timer)); $('clock').style.opacity = timer && timer.status === 'paused' ? .55 : 1; }
setInterval(tick, 1000);

const key = (dt) => dt.toLocaleDateString('en-CA');
const big = (min) => (min < 60 ? [String(min), 'min'] : [(Math.round(min / 6) / 10).toString(), 'h']);
function summary(daily, goalH) {
  const goal = Math.min(100, Math.max(1, +goalH || 10));
  const today = Object.values(daily[key(new Date())] || {}).reduce((a, b) => a + b, 0);
  let week = 0;
  for (let i = 0; i < 7; i++) { const dt = new Date(); dt.setDate(dt.getDate() - i); week += Object.values(daily[key(dt)] || {}).reduce((a, b) => a + b, 0); }
  const tm = Math.round(today / 60), wm = Math.round(week / 60), pct = Math.min(100, Math.round(wm / (goal * 60) * 100));
  const t = big(tm), w = big(wm);
  $('m-today').textContent = t[0]; $('m-today-u').textContent = t[1];
  const n = Object.keys(daily[key(new Date())] || {}).length;
  $('m-today-f').textContent = tm ? n + (n === 1 ? ' site' : ' sites') + ' studied' : 'Nothing saved yet';
  $('m-week').textContent = w[0]; $('m-week-u').textContent = (w[1] === 'h' ? 'h' : 'min') + ' of ' + goal + ' h';
  $('m-meter').style.setProperty('--value', pct + '%');
  $('m-week-f').textContent = pct >= 100 ? 'Weekly goal reached' : (100 - pct) + '% to go';
  if (document.activeElement !== $('goal')) $('goal').value = goal;
}

async function render() {
  const d = await chrome.storage.local.get(['timer', 'sites', 'daily', 'hub', 'lastSite', 'afterStop', 'lastSend', 'goal']);
  timer = d.timer || null;
  const sites = d.sites || [];
  if (!sel) sel = timer ? timer.site : (sites.includes(d.lastSite) ? d.lastSite : '');
  const st = timer ? timer.status : 'idle';
  $('status').textContent = st === 'running' ? 'Running: ' + timer.site : st === 'paused' ? 'Paused: ' + timer.site : (sel ? 'Ready. Press Start.' : 'Choose a site to start.');
  $('pick').hidden = !!timer;
  $('chips').innerHTML = sites.map((s) => `<span class="chip"><button data-pick="${esc(s)}" aria-pressed="${s === sel}">${esc(s)}</button><button data-del="${esc(s)}" aria-label="Remove ${esc(s)}"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></span>`).join('') || '<span class="m">No sites yet. Add one below.</span>';
  $('ctrl').innerHTML = st === 'idle'
    ? `<button class="sg-btn primary" data-do="start" ${sel ? '' : 'disabled'}><i class="fa-solid fa-play" aria-hidden="true"></i> Start</button>`
    : `<button class="sg-btn ${st === 'running' ? '' : 'primary'}" data-do="${st === 'running' ? 'pause' : 'resume'}"><i class="fa-solid ${st === 'running' ? 'fa-pause' : 'fa-play'}" aria-hidden="true"></i> ${st === 'running' ? 'Pause' : 'Resume'}</button><button class="sg-btn ${st === 'running' ? 'primary' : ''}" data-do="stop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop and save</button>`;
  const t = (d.daily || {})[new Date().toLocaleDateString('en-CA')] || {};
  $('total').textContent = Math.round(Object.values(t).reduce((a, b) => a + b, 0) / 60) + ' min';
  $('list').innerHTML = Object.entries(t).map(([k, s]) => `<li><span>${esc(k)}</span><b>${Math.round(s / 60)} min</b></li>`).join('') || '<li class="m">Nothing saved yet today.</li>';
  summary(d.daily || {}, d.goal);
  if (!$('hub').value) $('hub').value = d.hub || '';
  $('after').value = d.afterStop || 'quiet';
  const ls = d.lastSend, tm = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('sendstat').textContent = !ls ? 'Not sent yet.' : ls.state === 'sending' ? 'Sending...' : ls.state === 'ok' ? `\u2713 Sent at ${tm(ls.t)} · ${ls.n} entries · Growth Hub confirmed` : ls.msg;
  $('sendstat').className = 'sg-field-msg' + (ls && ls.state === 'ok' ? ' ok' : ls && (ls.state === 'error' || ls.state === 'warn') ? ' bad' : '');
  $('send').disabled = !!ls && ls.state === 'sending';
  tick();
}

async function act(a) {
  const now = Date.now();
  if (a === 'start' && sel) { await chrome.storage.local.set({ timer: { site: sel, status: 'running', startedAt: now, accum: 0 }, lastSite: sel }); msg(''); say('ok', 'Timer started', sel, { key: 'timer' }); }
  if (a === 'pause' && timer) { await chrome.storage.local.set({ timer: { ...timer, status: 'paused', accum: el(timer), startedAt: null } }); say('info', 'Timer paused', timer.site, { key: 'timer' }); }
  if (a === 'resume' && timer) { await chrome.storage.local.set({ timer: { ...timer, status: 'running', startedAt: now } }); say('ok', 'Timer resumed', timer.site, { key: 'timer' }); }
  if (a === 'stop' && timer) {
    const sec = Math.round(el(timer) / 1000);
    if (sec < 30 && !(await ask({ title: 'Stop without saving?', message: 'This session is under 30 seconds, so it will not be saved.', tone: 'warn', confirmText: 'Stop and discard', cancelText: 'Keep timing' }))) return;
    if (sec >= 30) {
      const k = new Date().toLocaleDateString('en-CA');
      const { daily = {} } = await chrome.storage.local.get('daily');
      daily[k] = daily[k] || {};
      daily[k][timer.site] = (daily[k][timer.site] || 0) + sec;
      await chrome.storage.local.set({ daily });
      msg('Saved ' + Math.max(1, Math.round(sec / 60)) + ' min to ' + timer.site + '.'); say('ok', 'Session saved', Math.max(1, Math.round(sec / 60)) + ' min on ' + timer.site);
    } else { msg('Under 30 seconds, so it was not saved.'); say('warn', 'Session discarded', 'Under 30 seconds, so it was not saved.'); }
    await chrome.storage.local.remove('timer');
    const o = await chrome.storage.local.get(['afterStop', 'hub']);
    if (sec >= 30 && o.hub && (o.afterStop || 'quiet') !== 'none') chrome.runtime.sendMessage({ type: 'send', mode: o.afterStop });
  }
  render();
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.pick) { sel = d.pick; say('info', 'Site selected', sel, { key: 'pick', duration: 2000 }); await chrome.storage.local.set({ lastSite: sel }); return render(); }
  if (d.del) {
    if (!(await ask({ title: 'Remove ' + d.del + '?', message: 'It will be removed from your site list. Time you already saved is kept.', tone: 'danger', confirmText: 'Remove site' }))) return;
    const { sites = [] } = await chrome.storage.local.get('sites');
    await chrome.storage.local.set({ sites: sites.filter((x) => x !== d.del) });
    if (sel === d.del) sel = '';
    say('ok', 'Site removed', d.del);
    return render();
  }
  if (d.do) return act(d.do);
});

$('add').onclick = async () => {
  let v = $('site').value.trim(); if (!v) return;
  if (/^(https?:\/\/)?(www\.)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v)) v = v.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  v = v.slice(0, 40);
  const { sites = [] } = await chrome.storage.local.get('sites');
  const had = sites.includes(v);
  if (!had) sites.push(v);
  await chrome.storage.local.set({ sites, lastSite: v });
  sel = v; $('site').value = ''; say(had ? 'info' : 'ok', had ? 'Site already in your list' : 'Site added', v); render();
};
$('copy').onclick = async () => {
  const { daily = {} } = await chrome.storage.local.get('daily');
  const sessions = [];
  for (const [date, doms] of Object.entries(daily)) for (const [domain, sec] of Object.entries(doms)) { const min = Math.round(sec / 60); if (min > 0) sessions.push({ id: `${date}:${domain}`, date, min, domain }); }
  try { await navigator.clipboard.writeText(JSON.stringify({ sessions })); $('cmsg').textContent = 'Copied. In Growth Hub, open Study and paste it in the Backup box.'; say('ok', 'Copied to clipboard', 'In Growth Hub, open Study and paste it in the Backup box.'); }
  catch { $('cmsg').textContent = 'Could not copy.'; say('danger', 'Could not copy', 'Your browser blocked the clipboard. Try again.'); }
};
$('site').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('add').click(); });

$('connect').onclick = async () => {
  try { const u = new URL($('hub').value.trim()); await chrome.storage.local.set({ hub: u.href }); $('cmsg').textContent = 'Address saved. Now press "Send to Growth Hub".'; say('ok', 'Address saved', 'Now press Send to Growth Hub.'); }
  catch { $('cmsg').textContent = 'Paste the full address from your browser bar (starts with file:/// or https://).'; say('warn', 'That address does not look right', 'Paste the full address from your browser bar (file:/// or https://).'); }
};
$('after').addEventListener('change', () => { chrome.storage.local.set({ afterStop: $('after').value }); say('ok', 'Preference saved', 'After Stop: ' + $('after').selectedOptions[0].textContent, { key: 'pref' }); });
if ($('auto')) $('auto').onchange = () => chrome.storage.local.set({ autoSend: $('auto').checked });
$('goal').addEventListener('change', async () => {
  const g = Math.min(100, Math.max(1, Math.round(+$('goal').value) || 10));
  await chrome.storage.local.set({ goal: g }); $('goal').value = g;
  say('ok', 'Weekly goal updated', g + ' hours a week', { key: 'goal' }); render();
});
$('send').onclick = send;

async function send() {
  const { hub = '', daily = {} } = await chrome.storage.local.get(['hub', 'daily']);
  if (!hub) { msg('First open "Growth Hub address", paste the address, and click Save address.'); say('warn', 'Add your Growth Hub address first', 'Open Growth Hub address, paste it, and press Save address.'); return; }
  const sessions = [], cutoff = Date.now() - 90 * 864e5;
  for (const [date, doms] of Object.entries(daily)) if (new Date(date).getTime() >= cutoff)
    for (const [domain, sec] of Object.entries(doms)) { const min = Math.round(sec / 60); if (min > 0) sessions.push({ id: `${date}:${domain}`, date, min, domain }); }
  if (!sessions.length) { msg('Nothing saved yet. Press Stop and save first.'); say('warn', 'Nothing to send yet', 'Press Stop and save first.'); return; }
  let bin = ''; new TextEncoder().encode(JSON.stringify(sessions)).forEach((b) => { bin += String.fromCharCode(b); });
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  try { const u = new URL(hub); u.hash = 'sync=' + b64; await chrome.tabs.create({ url: u.href }); msg('Opened Growth Hub with your study time.'); say('ok', 'Sent to Growth Hub', sessions.length + (sessions.length === 1 ? ' entry' : ' entries') + ' opened in a new tab.'); }
  catch (e) { msg('Could not open Growth Hub: ' + e.message); say('danger', 'Could not open Growth Hub', e.message); }
}
render();

// Toast when the background send finishes (the popup may still be open).
let lastToastedSend = 0;
chrome.storage.onChanged.addListener((c, area) => {
  const n = area === 'local' && c.lastSend && c.lastSend.newValue;
  if (!n || n.state === 'sending' || n.t === lastToastedSend) return;
  lastToastedSend = n.t;
  if (n.state === 'ok') say('ok', 'Growth Hub confirmed', n.n + (n.n === 1 ? ' entry' : ' entries') + ' received.', { key: 'send' });
  else say(n.state === 'warn' ? 'warn' : 'danger', n.state === 'warn' ? 'Sent, but not confirmed' : 'Could not send', n.msg, { key: 'send' });
});
