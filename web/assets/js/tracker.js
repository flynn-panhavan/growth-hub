/* Import of study sessions from the browser extension (message, link and file import). */

const MAP = [
  ['tryhackme', 'TryHackMe'],
  ['hackthebox', 'Hack The Box'],
  ['letsdefend', 'LetsDefend'],
  ['netacad', 'Cisco NetAcad'],
  ['youtube', 'YouTube']
];
function srcOf(s) {
  const raw = String(s.domain || s.src || '')
      .trim()
      .slice(0, 40),
    d = raw.toLowerCase();
  const k = SOURCES.find(x => x.toLowerCase() === d);
  if (k) return k;
  const m = MAP.find(x => d.includes(x[0]));
  return m ? m[1] : raw || 'Other';
}
function syncText() {
  return S && S.sync ? 'Last sync: ' + S.sync.t : 'Tracker extension: nothing received yet (optional).';
}
setInterval(() => {
  const e = document.getElementById('syncstat');
  if (e) e.textContent = syncText();
}, 1500);
function importSessions(list, k) {
  S.skip = S.skip || [];
  let n = 0;
  const before = JSON.stringify(S.logs),
    first = !S.sync;
  list.slice(0, 2000).forEach(s => {
    if (!s || !s.id) return;
    const min = Math.round(+s.min);
    if (!(min > 0) || min > 1440 || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return;
    const id = 'll:' + String(s.id).slice(0, 80);
    if (S.skip.includes(id)) return;
    const row = { id, date: s.date, src: srcOf(s), min, note: String(s.note || '').slice(0, 200), auto: 1 };
    const i = S.logs.findIndex(l => l.id === id);
    if (i >= 0) {
      if (!row.note) row.note = S.logs[i].note || '';
      S.logs[i] = row;
    } else S.logs.push(row);
    n++;
  });
  S.logs.sort((a, b) => (a.date < b.date ? 1 : -1));
  S.sync = { t: new Date().toLocaleString() };
  save();
  document.title = 'Growth Hub' + (k ? ' · synced #' + k : '');
  say('ok', 'Synced from tracker', n + ' study ' + (n === 1 ? 'entry' : 'entries'), { key: 'sync' });
  if (!first && JSON.stringify(S.logs) === before) return;
  const a = document.activeElement;
  if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) return;
  render();
}
window.addEventListener('message', e => {
  const d = e.data;
  if (
    S &&
    e.source === window &&
    d &&
    ['learnloop', 'growthhub-tracker'].includes(d.source) &&
    d.type === 'sessions' &&
    Array.isArray(d.sessions)
  )
    importSessions(d.sessions);
});
function hashSync() {
  const m = location.hash.match(/^#sync=([\w-]+)$/);
  if (!m || !S) return;
  try {
    const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
    importSessions(Array.isArray(d) ? d : d.s, d.k);
  } catch (e) {}
  history.replaceState(null, '', location.pathname + location.search);
}
window.addEventListener('hashchange', hashSync);
