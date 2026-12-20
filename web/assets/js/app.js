/* Growth Hub — event wiring, URL hash routing, extension sync, account menu, Firebase boot, and PWA registration. */
(function (global) {
  'use strict';

  const GH = global.GH;
  const {
    $,
    day,
    SOURCES,
    ROLES,
    PAGE_IDS,
    LEGACY_KEY,
    cleanBackup,
    loadState,
    fromDb,
    toDb,
    downloadFile,
    exportSessionsCsv,
    exportWeeklyMarkdown,
    say,
    ask,
    render,
  } = GH;

  const DOMAIN_MAP = [
    ['tryhackme', 'TryHackMe'],
    ['hackthebox', 'Hack The Box'],
    ['letsdefend', 'LetsDefend'],
    ['netacad', 'Cisco NetAcad'],
    ['youtube', 'YouTube'],
  ];

  function resolveSource(session) {
    const raw = String(session.domain || session.src || '').trim().slice(0, 40);
    const lower = raw.toLowerCase();
    const exact = SOURCES.find((src) => src.toLowerCase() === lower);
    if (exact) return exact;
    const mapped = DOMAIN_MAP.find((pair) => lower.includes(pair[0]));
    return mapped ? mapped[1] : raw || 'Other';
  }

  function applyPageFromHash() {
    const rawHash = location.hash.replace(/^#/, '');
    if (PAGE_IDS.includes(rawHash)) {
      GH.page = rawHash;
      return true;
    }
    return false;
  }

  function navigateTo(nextPage, updateHash) {
    if (!PAGE_IDS.includes(nextPage)) nextPage = 'dash';
    GH.page = nextPage;
    if (updateHash !== false) {
      const targetHash = nextPage === 'dash' ? '' : '#' + nextPage;
      if (location.hash !== targetHash) {
        history.replaceState(null, '', location.pathname + location.search + targetHash);
      }
    }
    render();
    global.scrollTo(0, 0);
    setTimeout(GH.syncNav, 0);
  }

  /* ---------- extension sync (URL hash or postMessage) ---------- */
  function importSessions(list, token) {
    const state = GH.state;
    state.skip = state.skip || [];
    let count = 0;
    const before = JSON.stringify(state.logs);
    const isFirst = !state.sync;

    list.slice(0, 2000).forEach((entry) => {
      if (!entry || !entry.id) return;
      const min = Math.round(+entry.min);
      if (!(min > 0) || min > 1440 || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return;
      const id = 'll:' + String(entry.id).slice(0, 80);
      if (state.skip.includes(id)) return;
      const row = {
        id,
        date: entry.date,
        src: resolveSource(entry),
        min,
        note: String(entry.note || '').slice(0, 200),
        auto: 1,
      };
      const existingIdx = state.logs.findIndex((item) => item.id === id);
      if (existingIdx >= 0) {
        if (!row.note) row.note = state.logs[existingIdx].note || '';
        state.logs[existingIdx] = row;
      } else {
        state.logs.push(row);
      }
      count++;
    });

    state.logs.sort((a, b) => (a.date < b.date ? 1 : -1));
    state.sync = { t: new Date().toLocaleString() };
    GH.save();

    if (token) {
      document.title = 'Growth Hub · synced #' + token;
      // Hold confirmation title long enough for the extension tab poll to see it, then restore normal title / timer.
      GH.syncTitleUntil = Date.now() + 8000;
      setTimeout(() => {
        if (Date.now() >= GH.syncTitleUntil) GH.timer.tick();
      }, 8200);
    }

    say('ok', 'Synced from tracker', count + ' study ' + (count === 1 ? 'entry' : 'entries'), {
      key: 'sync',
    });

    if (!isFirst && JSON.stringify(state.logs) === before) return;
    const active = document.activeElement;
    if (active && /INPUT|SELECT|TEXTAREA/.test(active.tagName)) return;
    render();
  }

  function handleHash() {
    const syncMatch = location.hash.match(/^#sync=([\w-]+)$/);
    if (syncMatch && GH.state) {
      try {
        const binary = atob(syncMatch[1].replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
        const decoded = JSON.parse(new TextDecoder().decode(bytes));
        importSessions(Array.isArray(decoded) ? decoded : decoded.s, decoded.k);
      } catch (_) {}
      const restoreHash = GH.page === 'dash' ? '' : '#' + GH.page;
      history.replaceState(null, '', location.pathname + location.search + restoreHash);
      return;
    }

    if (GH.state && applyPageFromHash()) {
      render();
      global.scrollTo(0, 0);
    }
  }

  global.addEventListener('message', (event) => {
    const data = event.data;
    if (
      GH.state &&
      event.source === global &&
      data &&
      ['learnloop', 'growthhub-tracker'].includes(data.source) &&
      data.type === 'sessions' &&
      Array.isArray(data.sessions)
    ) {
      importSessions(data.sessions);
    }
  });
  global.addEventListener('hashchange', handleHash);

  setInterval(() => {
    const el = document.getElementById('syncstat');
    if (el) el.textContent = GH.syncText();
  }, 1500);

  /* ---------- profile photo resize ---------- */
  function readProfileDraft() {
    const form = $('#profform');
    return form ? Object.fromEntries(new FormData(form)) : null;
  }

  function resizePhoto(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        try {
          const size = 192;
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = size;
          const ctx = canvas.getContext('2d');
          const crop = Math.min(img.width, img.height);
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, (img.width - crop) / 2, (img.height - crop) / 2, crop, crop, 0, 0, size, size);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('image'));
      };
      img.src = url;
    });
  }

  /* ---------- global click actions ---------- */
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-a]');
    if (!button || button.tagName === 'SELECT' || !GH.state) return;

    const action = button.dataset.a;
    const index = button.dataset.i;
    const state = GH.state;

    if (action === 'nav') return navigateTo(index, true);
    if (action === 'range') {
      GH.range = index;
      return render();
    }
    if (action === 'histmore') {
      GH.histN += 14;
      return render();
    }
    if (action === 'logclear') {
      GH.fQ = '';
      GH.fSrc = 'all';
      GH.histN = 14;
      return render();
    }
    if (action === 'logedit') {
      GH.editIdx = +index;
      render();
      const form = $('#logform');
      if (form) {
        form.scrollIntoView({ block: 'center', behavior: 'smooth' });
        const noteInput = $('#lg-note');
        if (noteInput) noteInput.focus({ preventScroll: true });
      }
      return;
    }
    if (action === 'logcancel') {
      GH.editIdx = null;
      return render();
    }

    // Study timer controls
    if (action === 'tstart') {
      if (GH.timer.get()) return;
      const srcSelect = $('#tm-src');
      const now = Date.now();
      const src = srcSelect && SOURCES.includes(srcSelect.value) ? srcSelect.value : SOURCES[0];
      GH.timer.set({ src, note: '', startedAt: now, acc: 0, since: now });
      render();
      say('ok', 'Timer started', src, { key: 'timer' });
      return;
    }
    if (action === 'tpause') {
      const t = GH.timer.get();
      if (!t || !t.since) return;
      GH.timer.set({ ...t, acc: t.acc + (Date.now() - t.since), since: 0 });
      render();
      say('info', 'Timer paused', GH.timer.fmt(GH.timer.get().acc) + ' so far', { key: 'timer' });
      return;
    }
    if (action === 'tresume') {
      const t = GH.timer.get();
      if (!t || t.since) return;
      GH.timer.set({ ...t, since: Date.now() });
      render();
      say('ok', 'Timer running', t.src, { key: 'timer' });
      return;
    }
    if (action === 'tdiscard') {
      const t = GH.timer.get();
      if (!t) return;
      const confirmed = await ask({
        title: 'Discard this timer?',
        message: GH.timer.fmt(GH.timer.ms()) + ' on ' + t.src + ' will not be saved.',
        tone: 'danger',
        confirmText: 'Discard timer',
      });
      if (!confirmed) return;
      GH.timer.set(null);
      render();
      say('info', 'Timer discarded', 'Nothing was saved.', { key: 'timer' });
      return;
    }
    if (action === 'tstop') {
      const t = GH.timer.get();
      if (!t) return;
      const elapsed = GH.timer.ms();
      const started = new Date(t.startedAt);
      const src = t.src;
      const note = t.note.trim();
      GH.timer.set(null);
      if (elapsed < 30000) {
        render();
        say('warn', 'Too short to save', 'Timers under 30 seconds are not logged.', { key: 'timer' });
        return;
      }
      const prevSnap = JSON.stringify(state);
      const minutes = Math.min(1440, Math.max(1, Math.round(elapsed / 60000)));
      state.logs.push({ date: day(started), src, min: minutes, note, h: started.getHours() });
      state.logs.sort((a, b) => (a.date < b.date ? 1 : -1));
      GH.save();
      render();
      say('ok', 'Session saved', minutes + ' min on ' + src, {
        action: GH.undoOf(prevSnap),
        key: 'timer',
      });
      return;
    }

    if (action === 'photopick') {
      const fileInput = $('#prof-file');
      if (fileInput) fileInput.click();
      return;
    }
    if (action === 'profreset') {
      GH.draft = null;
      render();
      say('info', 'Changes discarded', 'Your profile was not changed.', { key: 'prof' });
      return;
    }
    if (action === 'export') {
      const payload = {
        app: 'growth-hub',
        version: 1,
        exported: new Date().toISOString(),
        data: state,
      };
      downloadFile(
        'growth-hub-backup-' + day() + '.json',
        JSON.stringify(payload, null, 2),
        'application/json'
      );
      say('ok', 'Backup downloaded', 'Keep the file somewhere safe.');
      return;
    }
    if (action === 'exportcsv') {
      if (!state.logs.length) {
        say('info', 'Nothing to export', 'Log a study session first.');
        return;
      }
      exportSessionsCsv(state);
      say('ok', 'CSV exported', state.logs.length + ' study sessions saved.');
      return;
    }
    if (action === 'exportmd') {
      exportWeeklyMarkdown(state);
      say('ok', 'Weekly summary exported', 'Saved as a Markdown report.');
      return;
    }
    if (action === 'importfile') {
      const fileInput = $('#set-file');
      if (fileInput) fileInput.click();
      return;
    }

    // Mutating actions with toast feedback and undo where applicable
    const snapshot = JSON.stringify(state);
    let toast = null;

    if (action === 'onedone') {
      const one = state.one[day()];
      one.done = !one.done;
      toast = one.done
        ? ['ok', 'Nice work', "Today's focus is done.", { key: 'tog' }]
        : ['info', 'Marked as not done', null, { key: 'tog' }];
    } else if (action === 'onedel') {
      delete state.one[day()];
      toast = ['info', 'Focus removed', 'You can set a new one any time.', { action: GH.undoOf(snapshot) }];
    } else if (action === 'task') {
      const task = state.tasks[index];
      task.done = !task.done;
      toast = [task.done ? 'ok' : 'info', task.done ? 'Task completed' : 'Task reopened', task.t, { key: 'tog' }];
    } else if (action === 'taskdel') {
      const removed = state.tasks.splice(index, 1)[0];
      toast = ['info', 'Task deleted', removed && removed.t, { action: GH.undoOf(snapshot) }];
    } else if (action === 'weekmode') {
      const nextMode = index === 'calendar' ? 'calendar' : 'rolling';
      if (state.weekMode === nextMode) return;
      state.weekMode = nextMode;
      toast = [
        'ok',
        'Week range updated',
        nextMode === 'calendar' ? 'Monday to Sunday' : 'Last 7 days',
        { key: 'pref' },
      ];
    } else if (action === 'logdel') {
      const entry = state.logs[index];
      if (!entry) return;
      const confirmed = await ask({
        title: 'Delete this study session?',
        message: entry.min + ' min on ' + entry.src + ' (' + entry.date + ') will be removed from your history and your totals.',
        tone: 'danger',
        confirmText: 'Delete session',
        details: ['It will not come back when the tracker syncs again.'],
      });
      if (!confirmed) return;
      const realIdx = state.logs.indexOf(entry);
      if (realIdx < 0) return;
      if (entry.id) {
        state.skip = state.skip || [];
        state.skip.push(entry.id);
      }
      state.logs.splice(realIdx, 1);
      GH.editIdx = null;
      toast = ['ok', 'Session deleted', entry.min + ' min on ' + entry.src];
    } else if (action === 'wipe') {
      const confirmed = await ask({
        title: 'Delete all your data?',
        message: 'Every study session and task will be removed.',
        tone: 'danger',
        confirmText: 'Delete all data',
        typeToConfirm: 'DELETE',
        details: [
          'Your account, profile and settings stay.',
          'Sessions already sent by the tracker will not come back.',
          'Download a backup first if you may need it.',
        ],
      });
      if (!confirmed) return;
      const skipIds = state.logs
        .filter((entry) => entry.id)
        .map((entry) => entry.id)
        .concat(state.skip || []);
      GH.state = Object.assign(GH.blankState(), {
        profile: state.profile,
        goal: state.goal,
        weekMode: state.weekMode,
        quote: state.quote,
      });
      GH.state.skip = skipIds;
      toast = ['ok', 'All data deleted', 'You can undo this right now.', { action: GH.undoOf(snapshot) }];
    } else if (action === 'photodel') {
      GH.draft = readProfileDraft();
      state.profile.photo = '';
      toast = ['info', 'Photo removed', 'Your initials are shown instead.', { action: GH.undoOf(snapshot) }];
    } else if (action === 'quotereset') {
      state.quote = '';
      toast = ['info', 'Daily quotes on', 'Your dashboard rotates a new line each day.', { key: 'quote' }];
    } else {
      return;
    }

    GH.save();
    render();
    GH.draft = null;
    if (toast) say(toast[0], toast[1], toast[2], toast[3]);
  });

  /* ---------- form inputs, selects, and submissions ---------- */
  document.addEventListener('change', (event) => {
    const target = event.target;
    if (!GH.state) return;
    if (target.id === 'hsrc') {
      GH.fSrc = target.value;
      GH.histN = 14;
      GH.historyRefresh();
      return;
    }
    if (target.id === 'set-goal') {
      GH.state.goal = Math.max(1, +target.value || 10);
      GH.save();
      render();
      say('ok', 'Weekly goal updated', GH.state.goal + ' hours a week', { key: 'goal' });
    }
  });

  document.addEventListener('change', async (event) => {
    const input = event.target;
    if (input.id !== 'set-file' || !GH.state) return;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const badFile = () =>
      say('danger', 'Could not read that file', 'Choose a backup you downloaded from Growth Hub.');
    if (file.size > 2e6) return badFile();
    let parsed;
    try {
      parsed = cleanBackup(JSON.parse(await file.text()), GH.state.profile);
    } catch (_) {}
    if (!parsed) return badFile();

    const confirmed = await ask({
      title: 'Restore this backup?',
      message: 'Your current data will be replaced by the contents of ' + file.name + '.',
      tone: 'warn',
      confirmText: 'Restore backup',
      details: [
        parsed.logs.length + ' study sessions',
        'Download a backup of your current data first if you need it.',
      ],
    });
    if (!confirmed) return;

    const prevSnap = JSON.stringify(GH.state);
    GH.state = parsed;
    GH.save();
    render();
    say('ok', 'Backup restored', parsed.logs.length + ' sessions loaded.', {
      action: GH.undoOf(prevSnap),
    });
  });

  document.addEventListener('change', async (event) => {
    const input = event.target;
    if (input.id !== 'prof-file' || !GH.state) return;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 8e6) {
      say('danger', 'Could not use that photo', 'Choose a JPG, PNG or WebP image under 8 MB.');
      return;
    }
    try {
      const dataUrl = await resizePhoto(file);
      GH.draft = readProfileDraft();
      GH.state.profile.photo = dataUrl;
      GH.save();
      render();
      GH.draft = null;
      say('ok', 'Photo updated', 'Your profile photo was saved.', { key: 'photo' });
    } catch (_) {
      say('danger', 'Could not read that image', 'Try a different file.');
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    const timer = GH.timer.get();
    if (target.id === 'tm-note' && timer) {
      timer.note = target.value.slice(0, 200);
      GH.timer.save();
      return;
    }
    if (target.id === 'hq') {
      GH.fQ = target.value;
      GH.histN = 14;
      GH.historyRefresh();
      return;
    }
    if (target.id === 'pf-bio') {
      const counter = $('#pf-bio-n');
      if (counter) counter.textContent = target.value.length + ' / 280';
      return;
    }
    if (target.id === 'set-quote') {
      const counter = $('#set-quote-n');
      if (counter) counter.textContent = target.value.length + ' / 140';
    }
  });

  document.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    if (!GH.state || !form.dataset.f) return;

    const values = Object.fromEntries(new FormData(form));
    const formKey = form.dataset.f;
    const state = GH.state;
    let badImport = false;
    let edited = false;

    if (formKey === 'one') state.one[day()] = { t: values.t.trim(), done: false };
    if (formKey === 'task') state.tasks.push({ t: values.t.trim(), done: false });
    if (formKey === 'log') {
      const existing = GH.editIdx != null ? state.logs[GH.editIdx] : null;
      if (existing) {
        existing.note = (values.note || '').trim();
        if (!existing.auto) {
          existing.src = values.src;
          existing.min = Math.round(+values.min);
          existing.date = values.date || existing.date;
        }
        GH.editIdx = null;
        edited = true;
      } else {
        state.logs.push({
          date: values.date || day(),
          src: values.src,
          min: +values.min,
          note: (values.note || '').trim(),
        });
      }
      state.logs.sort((a, b) => (a.date < b.date ? 1 : -1));
    }
    if (formKey === 'imp') {
      try {
        importSessions(JSON.parse(values.j).sessions);
      } catch (_) {
        badImport = true;
      }
    }
    if (formKey === 'goal') state.goal = Math.max(1, +values.h || 10);
    if (formKey === 'quote') state.quote = (values.q || '').trim().slice(0, 140);
    if (formKey === 'profile') {
      const name = (values.name || '').trim();
      if (!name) {
        say('warn', 'Name is required', 'Enter the name you want shown on your profile.', { key: 'prof' });
        return;
      }
      const p = state.profile;
      p.name = name.slice(0, 60);
      p.headline = (values.headline || '').trim().slice(0, 80);
      p.role = ROLES.includes(values.role) ? values.role : '';
      p.location = (values.location || '').trim().slice(0, 80);
      p.target = /^\d{4}-\d{2}-\d{2}$/.test(values.target || '') ? values.target : '';
      p.bio = (values.bio || '').trim().slice(0, 280);
      if (GH.hub) GH.hub.name = p.name;
      if (global.hubSaveName) global.hubSaveName(p.name);
    }

    const feedback = {
      one: ['Focus set', values.t],
      task: ['Task added', values.t],
      log: edited
        ? ['Session updated', 'Your changes were saved.']
        : ['Session saved', +values.min + ' min on ' + values.src],
      goal: ['Weekly goal updated', state.goal + ' hours a week'],
      quote: state.quote
        ? ['Motto saved', 'It now shows on your dashboard.']
        : ['Daily quotes on', 'Your dashboard rotates a new line each day.'],
      profile: ['Profile saved', 'Your details are up to date.'],
    }[formKey];

    GH.save();
    render();

    if (badImport) {
      say('danger', 'Could not read that data', 'Copy it again from the tracker and paste it here.');
      const statusEl = document.getElementById('syncstat');
      if (statusEl) statusEl.textContent = 'Could not read that data. Copy it again from the tracker.';
    } else if (feedback) {
      say('ok', feedback[0], feedback[1]);
    }
  });

  /* ---------- account menu (desktop sidebar footer & mobile top bar) ---------- */
  let menuAnchor = null;
  const menuEl = () => document.getElementById('acct-menu');
  const menuItems = () => [...menuEl().querySelectorAll('[role="menuitem"]')];

  function positionMenu(button) {
    const menu = menuEl();
    const rect = button.getBoundingClientRect();
    const width = Math.min(300, innerWidth - 24);
    menu.style.width = width + 'px';
    menu.style.top = menu.style.bottom = menu.style.left = menu.style.right = 'auto';
    const openUp = button.id === 'side-user';
    menu.classList.toggle('up', openUp);
    if (openUp) {
      menu.style.left = Math.max(12, Math.min(rect.left, innerWidth - width - 12)) + 'px';
      menu.style.bottom = innerHeight - rect.top + 8 + 'px';
    } else {
      menu.style.top = rect.bottom + 8 + 'px';
      menu.style.right = Math.max(12, innerWidth - rect.right) + 'px';
    }
  }

  function openMenu(button, focusFirst) {
    const menu = menuEl();
    if (!menu || !GH.state) return;
    GH.menuFill();
    menuAnchor = button;
    menu.hidden = false;
    positionMenu(button);
    button.setAttribute('aria-expanded', 'true');
    if (focusFirst) {
      const first = menuItems()[0];
      if (first) first.focus();
    }
  }

  function closeMenu(returnFocus) {
    const menu = menuEl();
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    document.querySelectorAll('[data-acct]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
    if (returnFocus && menuAnchor) menuAnchor.focus();
    menuAnchor = null;
  }

  document.addEventListener('click', (event) => {
    const menu = menuEl();
    const trigger = event.target.closest('[data-acct]');
    if (trigger) {
      if (!menu.hidden && menuAnchor === trigger) closeMenu(false);
      else {
        closeMenu(false);
        openMenu(trigger, event.detail === 0);
      }
      return;
    }
    if (!menu || menu.hidden) return;
    if (menu.contains(event.target)) {
      if (event.target.closest('.sg-menu-item')) closeMenu(!event.target.closest('[data-a="nav"]'));
      return;
    }
    closeMenu(false);
  });

  document.addEventListener('keydown', (event) => {
    const menu = menuEl();
    if (!menu) return;
    const trigger = event.target.closest && event.target.closest('[data-acct]');
    if (trigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      if (menu.hidden) openMenu(trigger, false);
      const items = menuItems();
      (event.key === 'ArrowUp' ? items[items.length - 1] : items[0]).focus();
      return;
    }
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
      return;
    }
    if (event.key === 'Tab') {
      closeMenu(false);
      return;
    }
    if (!menu.contains(document.activeElement)) return;
    const items = menuItems();
    const idx = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(idx + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  });
  global.addEventListener('resize', () => closeMenu(false));

  /* ---------- cloud.js lifecycle hooks ---------- */
  let firstRemote = true;

  global.hubBoot = (user) => {
    GH.hub = user;
    GH.key = user.local ? LEGACY_KEY : LEGACY_KEY + ':' + user.uid;
    if (!user.local) {
      try {
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy && !localStorage.getItem(GH.key)) {
          localStorage.setItem(GH.key, legacy);
          localStorage.removeItem(LEGACY_KEY);
        }
      } catch (_) {}
    }
    GH.state = loadState(GH.key);
    GH.timer.load();
    applyPageFromHash();

    try {
      const pendingSync = sessionStorage.getItem('hubPendingSync');
      if (pendingSync) {
        sessionStorage.removeItem('hubPendingSync');
        history.replaceState(null, '', location.pathname + location.search + pendingSync);
      }
    } catch (_) {}

    render();
    handleHash();

    try {
      const welcome = sessionStorage.getItem('hubWelcome');
      if (welcome) {
        sessionStorage.removeItem('hubWelcome');
        say(
          'ok',
          welcome === 'new' ? 'Account created' : 'Signed in',
          welcome === 'new'
            ? 'Welcome to Growth Hub. Check your inbox to confirm your email.'
            : GH.firstName()
            ? 'Welcome back, ' + GH.firstName() + '.'
            : 'Welcome back.',
          { key: 'welcome' }
        );
      }
    } catch (_) {}
  };

  global.hubRemote = (raw) => {
    if (!GH.state) return;
    if (raw == null) {
      if (firstRemote) {
        firstRemote = false;
        if (global.hubPush) global.hubPush(toDb(GH.state));
      }
      return;
    }
    firstRemote = false;
    const incoming = fromDb(raw);
    if (JSON.stringify(incoming) === JSON.stringify(GH.state)) return;
    GH.state = incoming;
    try {
      localStorage.setItem(GH.key, JSON.stringify(GH.state));
    } catch (_) {}
    const active = document.activeElement;
    if (active && /INPUT|TEXTAREA/.test(active.tagName) && active.value) return;
    render();
  };

  global.hubSignOut = () => {
    try {
      localStorage.removeItem(GH.key);
      localStorage.removeItem(GH.timer.key());
    } catch (_) {}
  };

  global.hubStatus = (status) => {
    const badge = document.getElementById('cloudstat');
    if (!badge) return;
    const map = {
      synced: ['fa-cloud', 'Synced'],
      saving: ['fa-arrows-rotate', 'Saving'],
      offline: ['fa-cloud-bolt', 'Offline'],
      error: ['fa-triangle-exclamation', 'Not saved'],
    }[status];
    if (status === 'error') {
      say('danger', 'Not saved', 'Your changes could not be saved to your account. Check your connection.', {
        key: 'cloud',
        duration: 8000,
      });
    }
    if (!map) {
      badge.hidden = true;
      return;
    }
    badge.hidden = false;
    badge.className =
      'sg-badge ' +
      (status === 'synced' ? 'ok' : status === 'saving' ? 'plain' : status === 'offline' ? 'warn' : 'danger');
    badge.innerHTML = '<i class="fa-solid ' + map[0] + '" aria-hidden="true"></i> ' + map[1];
  };

  /* ---------- PWA service worker registration (HTTP/HTTPS only) ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    global.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  /* ---------- safety net if Firebase script fails to load ---------- */
  setTimeout(() => {
    if (!GH.state && !global.__cloud) {
      global.hubBoot({ uid: 'local', local: true });
      const bar = document.getElementById('verifybar');
      if (bar) {
        bar.hidden = false;
        bar.className = 'sg-note danger';
        bar.querySelector('div').textContent =
          'Sign-in could not load, so Growth Hub is running in local mode. Reload the page to try again.';
      }
    }
  }, 2500);
})(window);
