// Manual timer. This file only keeps the toolbar badge up to date.
// Badge colours: Soft Glass --warn-text and --ok (light values). The badge cannot read CSS variables.
const DEFAULT_SITES = ['tryhackme.com', 'hackthebox.com', 'letsdefend.io', 'netacad.com', 'youtube.com', 'English practice'];
const el = (t) => (t ? (t.accum || 0) + (t.status === 'running' ? Date.now() - t.startedAt : 0) : 0);

async function badge() {
  const { timer, badge: show } = await chrome.storage.local.get(['timer', 'badge']);
  if (!timer || show === false) { chrome.action.setBadgeText({ text: '' }); return; }
  const paused = timer.status === 'paused';
  chrome.action.setBadgeText({ text: paused ? 'II' : Math.floor(el(timer) / 60000) + 'm' });
  chrome.action.setBadgeBackgroundColor({ color: paused ? '#8f4d04' : '#2f6f53' });
}
function setup() {
  chrome.alarms.get('tick', (a) => { if (!a) chrome.alarms.create('tick', { periodInMinutes: 0.5 }); });
}
chrome.runtime.onInstalled.addListener(async () => {
  const { sites } = await chrome.storage.local.get('sites');
  if (!sites) await chrome.storage.local.set({ sites: DEFAULT_SITES });
  setup(); badge();
});
chrome.runtime.onStartup.addListener(() => { setup(); badge(); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'tick') badge(); });
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && (c.timer || c.badge)) badge(); });
setup(); badge();

// ---- Keyboard shortcut: start (last used site), pause or resume ----
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'toggle-timer') return;
  const { timer, lastSite, sites = [] } = await chrome.storage.local.get(['timer', 'lastSite', 'sites']);
  const now = Date.now();
  if (!timer) {
    const site = sites.includes(lastSite) ? lastSite : sites[0];
    if (site) await chrome.storage.local.set({ timer: { site, status: 'running', startedAt: now, accum: 0 }, lastSite: site });
  } else if (timer.status === 'running') await chrome.storage.local.set({ timer: { ...timer, status: 'paused', accum: el(timer), startedAt: null } });
  else await chrome.storage.local.set({ timer: { ...timer, status: 'running', startedAt: now } });
});

// ---- Send to Growth Hub (runs here so it finishes even if the popup closes) ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Same page if origin and path match; "/" and "/index.html" and a trailing slash count as the same.
const norm = (u) => {
  try {
    const x = new URL(String(u));
    const path = decodeURI(x.pathname).toLowerCase().replace(/\/index\.html$/, '/').replace(/\/+$/, '');
    return (x.protocol === 'file:' ? 'file://' : x.origin.toLowerCase()) + path;
  } catch { return String(u).split('#')[0].split('?')[0].toLowerCase(); }
};
function b64(obj) {
  let bin = ''; new TextEncoder().encode(JSON.stringify(obj)).forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const setSend = (o) => chrome.storage.local.set({ lastSend: { ...o, t: Date.now() } });

async function sendToHub(mode) {
  const { hub = '', daily = {} } = await chrome.storage.local.get(['hub', 'daily']);
  if (!hub) return setSend({ state: 'error', msg: 'Add your Growth Hub address first.' });
  const sessions = [], cutoff = Date.now() - 90 * 864e5;
  for (const [date, doms] of Object.entries(daily)) if (new Date(date + 'T00:00:00').getTime() >= cutoff)
    for (const [domain, sec] of Object.entries(doms)) { const min = Math.round(sec / 60); if (min > 0) sessions.push({ id: `${date}:${domain}`, date, min, domain }); }
  if (!sessions.length) return setSend({ state: 'error', msg: 'Nothing saved yet. Press Stop and save first.' });
  await setSend({ state: 'sending', msg: 'Sending...' });
  const k = Math.random().toString(36).slice(2, 8);
  const url = hub.split('#')[0] + '#sync=' + b64({ k, s: sessions });
  try {
    const tabs = await chrome.tabs.query({});
    let tab = tabs.find((t) => t.url && norm(t.url) === norm(hub));
    if (tab) await chrome.tabs.update(tab.id, { url, active: false });
    else if (mode === 'open') tab = await chrome.tabs.create({ url, active: true });
    else return setSend({ state: 'error', msg: 'Growth Hub is not open. Open it, then press Send.' });
    for (let i = 0; i < 12; i++) {
      await sleep(500);
      const t = await chrome.tabs.get(tab.id);
      if (t.title && t.title.includes('#' + k)) {
        await setSend({ state: 'ok', n: sessions.length, msg: 'Sent' });
        chrome.action.setBadgeText({ text: '\u2713' }); chrome.action.setBadgeBackgroundColor({ color: '#2f6f53' });
        await sleep(4000); return badge();
      }
    }
    return setSend({ state: 'warn', msg: 'Sent, but Growth Hub did not confirm. Refresh the Growth Hub page (to load the new version), then press Send.' });
  } catch (e) { return setSend({ state: 'error', msg: 'Could not send: ' + e.message }); }
}
chrome.runtime.onMessage.addListener((m, _s, res) => {
  if (m && m.type === 'send') { sendToHub(m.mode === 'open' ? 'open' : 'quiet'); res({ ok: true }); }
});
