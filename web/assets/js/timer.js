/* Growth Hub — built-in study timer (persisted by timestamps in localStorage). */
(function (global) {
  'use strict';

  const GH = global.GH;
  const { $, esc, SOURCES, SRC_ICON, panel } = GH;

  let currentTimer = null;

  const timerKey = () => GH.key + ':timer';

  function loadTimer() {
    try {
      const saved = JSON.parse(localStorage.getItem(timerKey()));
      currentTimer =
        saved && +saved.startedAt && SOURCES.includes(saved.src)
          ? {
              src: saved.src,
              note: String(saved.note || '').slice(0, 200),
              startedAt: +saved.startedAt,
              acc: Math.max(0, +saved.acc || 0),
              since: +saved.since || 0,
            }
          : null;
    } catch (_) {
      currentTimer = null;
    }
  }

  function saveTimer() {
    try {
      if (currentTimer) localStorage.setItem(timerKey(), JSON.stringify(currentTimer));
      else localStorage.removeItem(timerKey());
    } catch (_) {}
  }

  function elapsedMs() {
    if (!currentTimer) return 0;
    return currentTimer.acc + (currentTimer.since ? Math.max(0, Date.now() - currentTimer.since) : 0);
  }

  function formatElapsed(ms) {
    const totalSec = Math.floor(ms / 1000);
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function tick() {
    const chip = $('#timerchip');
    const display = $('#tm-time');

    if (chip) {
      chip.hidden = !currentTimer;
      if (currentTimer) {
        chip.classList.toggle('paused', !currentTimer.since);
        const timeEl = $('#timerchip-t');
        if (timeEl) timeEl.textContent = formatElapsed(elapsedMs());
        const label =
          (currentTimer.since ? 'Timer running' : 'Timer paused') +
          ' on ' +
          currentTimer.src +
          '. Open Study.';
        if (chip.getAttribute('aria-label') !== label) chip.setAttribute('aria-label', label);
      }
    }

    if (display) display.textContent = formatElapsed(elapsedMs());

    // Respect temporary "#<token>" sync confirmation title, then resume showing live timer.
    const holdingSyncTitle = Date.now() < (GH.syncTitleUntil || 0);
    if (!holdingSyncTitle) {
      if (currentTimer && currentTimer.since) {
        document.title = formatElapsed(elapsedMs()) + ' · Growth Hub';
      } else if (/^\d\d:\d\d:\d\d · /.test(document.title) || / · synced #/.test(document.title)) {
        document.title = 'Growth Hub';
      }
    }
  }

  function renderPanel() {
    if (!currentTimer) {
      return panel(
        'timertitle',
        'Study timer',
        `<div class="sg-panel-body">
          <div class="tm-idle">
            <div class="sg-field">
              <label for="tm-src">Source</label>
              <div class="sg-select">
                <select id="tm-src">${SOURCES.map(
                  (src) => `<option data-icon="${SRC_ICON[src] || 'ellipsis'}">${src}</option>`
                ).join('')}</select>
              </div>
            </div>
            <button type="button" class="sg-btn primary" data-a="tstart">
              <i class="fa-solid fa-play" aria-hidden="true"></i> Start timer
            </button>
          </div>
          <p class="sg-small" style="margin:0">It keeps counting if you close this tab. Press Stop to save the session. The browser extension is optional.</p>
        </div>`
      );
    }

    const isRunning = !!currentTimer.since;
    return panel(
      'timertitle',
      'Study timer',
      `<div class="sg-panel-body tm-run">
        <div class="tm-big sg-mono" id="tm-time" role="timer" aria-label="Elapsed time">${formatElapsed(
          elapsedMs()
        )}</div>
        <div class="tm-src">
          <span class="sg-icon-chip sm"><i class="fa-solid fa-${
            SRC_ICON[currentTimer.src] || 'ellipsis'
          }" aria-hidden="true"></i></span>
          <strong>${esc(currentTimer.src)}</strong>
          <span class="sg-badge ${isRunning ? 'ok' : 'warn'}">${isRunning ? 'Running' : 'Paused'}</span>
        </div>
        <input class="sg-input" id="tm-note" maxlength="200" placeholder="Notes (optional)" aria-label="Session notes" value="${esc(
          currentTimer.note
        )}">
        <div class="tm-actions">
          ${
            isRunning
              ? '<button type="button" class="sg-btn" data-a="tpause"><i class="fa-solid fa-pause" aria-hidden="true"></i> Pause</button>'
              : '<button type="button" class="sg-btn" data-a="tresume"><i class="fa-solid fa-play" aria-hidden="true"></i> Resume</button>'
          }
          <button type="button" class="sg-btn primary" data-a="tstop"><i class="fa-solid fa-stop" aria-hidden="true"></i> Stop and save</button>
          <button type="button" class="sg-btn ghost" data-a="tdiscard">Discard</button>
        </div>
      </div>`,
      isRunning ? '<span class="sg-badge ok">Running</span>' : '<span class="sg-badge warn">Paused</span>'
    );
  }

  setInterval(tick, 1000);
  global.addEventListener('storage', (event) => {
    if (GH.state && event.key === timerKey()) {
      loadTimer();
      GH.render();
    }
  });

  GH.timer = {
    key: timerKey,
    get: () => currentTimer,
    set: (value) => {
      currentTimer = value;
      saveTimer();
    },
    load: loadTimer,
    save: saveTimer,
    ms: elapsedMs,
    fmt: formatElapsed,
    tick,
    panel: renderPanel,
  };
})(window);
