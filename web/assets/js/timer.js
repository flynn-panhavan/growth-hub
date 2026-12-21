/* Built-in study timer: counts by timestamps, so it keeps going if the tab is closed. */

/* ---- built-in study timer: counts by timestamps, so it keeps going if the tab is closed. Kept on this device; the saved session syncs like any other. ---- */
let T = null;
const tKey = () => KEY + ':timer';
function tLoad() {
  try {
    const t = JSON.parse(localStorage.getItem(tKey()));
    T =
      t && +t.startedAt && SOURCES.includes(t.src)
        ? {
            src: t.src,
            note: String(t.note || '').slice(0, 200),
            startedAt: +t.startedAt,
            acc: Math.max(0, +t.acc || 0),
            since: +t.since || 0
          }
        : null;
  } catch (e) {
    T = null;
  }
}
function tSave() {
  try {
    if (T) localStorage.setItem(tKey(), JSON.stringify(T));
    else localStorage.removeItem(tKey());
  } catch (e) {}
}
const tMs = () => (T ? T.acc + (T.since ? Math.max(0, Date.now() - T.since) : 0) : 0);
const tFmt = ms => {
  const s = Math.floor(ms / 1000);
  return (
    String(Math.floor(s / 3600)).padStart(2, '0') +
    ':' +
    String(Math.floor((s % 3600) / 60)).padStart(2, '0') +
    ':' +
    String(s % 60).padStart(2, '0')
  );
};
function tTick() {
  const c = $('#timerchip'),
    d = $('#tm-time');
  if (c) {
    c.hidden = !T;
    if (T) {
      c.classList.toggle('paused', !T.since);
      const x = $('#timerchip-t');
      if (x) x.textContent = tFmt(tMs());
      const l = (T.since ? 'Timer running' : 'Timer paused') + ' on ' + T.src + '. Open Study.';
      if (c.getAttribute('aria-label') !== l) c.setAttribute('aria-label', l);
    }
  }
  if (d) d.textContent = tFmt(tMs());
  if (T && T.since && !/synced #/.test(document.title)) document.title = tFmt(tMs()) + ' · Growth Hub';
  else if (/^\d\d:\d\d:\d\d · /.test(document.title)) document.title = 'Growth Hub';
}
setInterval(tTick, 1000);
window.addEventListener('storage', e => {
  if (S && e.key === tKey()) {
    tLoad();
    render();
  }
});
function timerPanel() {
  if (!T)
    return panel(
      'timertitle',
      'Study timer',
      `<div class="sg-panel-body"><div class="tm-idle"><div class="sg-field"><label for="tm-src">Source</label><div class="sg-select"><select id="tm-src">${SOURCES.map(x => `<option data-icon="${SRC_ICON[x] || 'ellipsis'}">${x}</option>`).join('')}</select></div></div>
  <button type="button" class="sg-btn primary" data-a="tstart"><i class="fa-solid fa-play" aria-hidden="true"></i> Start timer</button></div>
  <p class="sg-small" style="margin:0">It keeps counting if you close this tab. Press Stop to save the session. The browser extension is optional.</p></div>`
    );
  const run = !!T.since;
  return panel(
    'timertitle',
    'Study timer',
    `<div class="sg-panel-body tm-run"><div class="tm-big sg-mono" id="tm-time" role="timer" aria-label="Elapsed time">${tFmt(tMs())}</div>
  <div class="tm-src"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[T.src] || 'ellipsis'}" aria-hidden="true"></i></span><strong>${esc(T.src)}</strong><span class="sg-badge ${run ? 'ok' : 'warn'}">${run ? 'Running' : 'Paused'}</span></div>
  <input class="sg-input" id="tm-note" maxlength="200" placeholder="Notes (optional)" aria-label="Session notes" value="${esc(T.note)}">
  <div class="tm-actions">${run ? '<button type="button" class="sg-btn" data-a="tpause"><i class="fa-solid fa-pause" aria-hidden="true"></i> Pause</button>' : '<button type="button" class="sg-btn" data-a="tresume"><i class="fa-solid fa-play" aria-hidden="true"></i> Resume</button>'}
  <button type="button" class="sg-btn primary" data-a="tstop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop and save</button>
  <button type="button" class="sg-btn ghost" data-a="tdiscard">Discard</button></div></div>`,
    run ? '<span class="sg-badge ok">Running</span>' : '<span class="sg-badge warn">Paused</span>'
  );
}
