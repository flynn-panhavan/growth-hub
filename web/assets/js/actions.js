/* Event handlers: every click, change, input and submit on the pages. */

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.tagName === 'SELECT' || !S) return;
  const a = b.dataset.a,
    i = b.dataset.i;
  if (a === 'nav') {
    page = i;
    render();
    window.scrollTo(0, 0);
    setTimeout(syncNav, 0);
    return;
  }
  if (a === 'range') {
    range = i;
    render();
    return;
  }
  if (a === 'histmore') {
    histN += 14;
    render();
    return;
  }
  if (a === 'logclear') {
    fQ = '';
    fSrc = 'all';
    histN = 14;
    render();
    return;
  }
  if (a === 'logedit') {
    editIdx = +i;
    render();
    const f = $('#logform');
    if (f) {
      f.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const n = $('#lg-note');
      if (n) n.focus({ preventScroll: true });
    }
    return;
  }
  if (a === 'logcancel') {
    editIdx = null;
    render();
    return;
  }
  if (a === 'tstart') {
    if (T) return;
    const s = $('#tm-src'),
      n = Date.now();
    T = {
      src: s && SOURCES.includes(s.value) ? s.value : SOURCES[0],
      note: '',
      startedAt: n,
      acc: 0,
      since: n
    };
    tSave();
    render();
    say('ok', 'Timer started', T.src, { key: 'timer' });
    return;
  }
  if (a === 'tpause') {
    if (!T || !T.since) return;
    T.acc += Date.now() - T.since;
    T.since = 0;
    tSave();
    render();
    say('info', 'Timer paused', tFmt(T.acc) + ' so far', { key: 'timer' });
    return;
  }
  if (a === 'tresume') {
    if (!T || T.since) return;
    T.since = Date.now();
    tSave();
    render();
    say('ok', 'Timer running', T.src, { key: 'timer' });
    return;
  }
  if (a === 'tdiscard') {
    if (!T) return;
    if (
      !(await ask({
        title: 'Discard this timer?',
        message: tFmt(tMs()) + ' on ' + T.src + ' will not be saved.',
        tone: 'danger',
        confirmText: 'Discard timer'
      }))
    )
      return;
    T = null;
    tSave();
    render();
    say('info', 'Timer discarded', 'Nothing was saved.', { key: 'timer' });
    return;
  }
  if (a === 'tstop') {
    if (!T) return;
    const ms = tMs(),
      t0 = new Date(T.startedAt),
      src = T.src,
      note = T.note.trim();
    T = null;
    tSave();
    if (ms < 30000) {
      render();
      say('warn', 'Too short to save', 'Timers under 30 seconds are not logged.', { key: 'timer' });
      return;
    }
    const snap0 = JSON.stringify(S),
      min = Math.min(1440, Math.max(1, Math.round(ms / 60000)));
    S.logs.push({ date: day(t0), src, min, note, h: t0.getHours() });
    S.logs.sort((x, y) => (x.date < y.date ? 1 : -1));
    save();
    render();
    say('ok', 'Session saved', min + ' min on ' + src, { action: undoOf(snap0), key: 'timer' });
    return;
  }
  if (a === 'photopick') {
    const f = $('#prof-file');
    if (f) f.click();
    return;
  }
  if (a === 'profreset') {
    render();
    say('info', 'Changes discarded', 'Your profile was not changed.', { key: 'prof' });
    return;
  }
  const snap = JSON.stringify(S);
  let msg;
  if (a === 'onedone') {
    const o = S.one[day()];
    o.done = !o.done;
    msg = o.done
      ? ['ok', 'Nice work', "Today's focus is done.", { key: 'tog' }]
      : ['info', 'Marked as not done', null, { key: 'tog' }];
  } else if (a === 'onedel') {
    delete S.one[day()];
    msg = ['info', 'Focus removed', 'You can set a new one any time.', { action: undoOf(snap) }];
  } else if (a === 'task') {
    const t = S.tasks[i];
    t.done = !t.done;
    msg = [t.done ? 'ok' : 'info', t.done ? 'Task completed' : 'Task reopened', t.t, { key: 'tog' }];
  } else if (a === 'taskdel') {
    const t = S.tasks.splice(i, 1)[0];
    msg = ['info', 'Task deleted', t && t.t, { action: undoOf(snap) }];
  } else if (a === 'logdel') {
    const l = S.logs[i];
    if (!l) return;
    if (
      !(await ask({
        title: 'Delete this study session?',
        message:
          l.min + ' min on ' + l.src + ' (' + l.date + ') will be removed from your history and your totals.',
        tone: 'danger',
        confirmText: 'Delete session',
        details: ['It will not come back when the tracker syncs again.']
      }))
    )
      return;
    const j = S.logs.indexOf(l);
    if (j < 0) return;
    if (l.id) {
      S.skip = S.skip || [];
      S.skip.push(l.id);
    }
    S.logs.splice(j, 1);
    editIdx = null;
    msg = ['ok', 'Session deleted', l.min + ' min on ' + l.src];
  } else if (a === 'export') {
    const out = { app: 'growth-hub', version: 1, exported: new Date().toISOString(), data: S };
    const u = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })),
      l = document.createElement('a');
    l.href = u;
    l.download = 'growth-hub-backup-' + day() + '.json';
    document.body.appendChild(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
    say('ok', 'Backup downloaded', 'Keep the file somewhere safe.');
    return;
  } else if (a === 'importfile') {
    const f = $('#set-file');
    if (f) f.click();
    return;
  } else if (a === 'wipe') {
    if (
      !(await ask({
        title: 'Delete all your data?',
        message: 'Every study session and task will be removed.',
        tone: 'danger',
        confirmText: 'Delete all data',
        typeToConfirm: 'DELETE',
        details: [
          'Your account, profile, settings and learning paths stay.',
          'Sessions already sent by the tracker will not come back.',
          'Download a backup first if you may need it.'
        ]
      }))
    )
      return;
    const ids = S.logs
      .filter(l => l.id)
      .map(l => l.id)
      .concat(S.skip || []);
    S = Object.assign(blank(), {
      profile: S.profile,
      goal: S.goal,
      quote: S.quote,
      paths: S.paths,
      pathCur: S.pathCur
    });
    S.skip = ids;
    msg = ['ok', 'All data deleted', 'You can undo this right now.', { action: undoOf(snap) }];
  } else if (a === 'photodel') {
    draft = profDraft();
    S.profile.photo = '';
    msg = ['info', 'Photo removed', 'Your initials are shown instead.', { action: undoOf(snap) }];
  } else if (a === 'quotereset') {
    S.quote = '';
    msg = ['info', 'Daily quotes on', 'Your dashboard rotates a new line each day.', { key: 'quote' }];
  } else return;
  save();
  render();
  draft = null;
  if (msg) say(msg[0], msg[1], msg[2], msg[3]);
});
document.addEventListener('change', e => {
  const b = e.target;
  if (!S) return;
  if (b.id === 'hsrc') {
    fSrc = b.value;
    histN = 14;
    histRefresh();
    return;
  }
  if (b.id === 'set-goal') {
    S.goal = Math.max(1, +b.value || 10);
    save();
    render();
    say('ok', 'Weekly goal updated', S.goal + ' hours a week', { key: 'goal' });
  }
});

document.addEventListener('change', async e => {
  const f = e.target;
  if (f.id !== 'set-file' || !S) return;
  const file = f.files && f.files[0];
  f.value = '';
  if (!file) return;
  const bad = () =>
    say('danger', 'Could not read that file', 'Choose a backup you downloaded from Growth Hub.');
  if (file.size > 2e6) return bad();
  let next;
  try {
    next = cleanBackup(JSON.parse(await file.text()));
  } catch (err) {}
  if (!next) return bad();
  if (
    !(await ask({
      title: 'Restore this backup?',
      message: 'Your current data will be replaced by the contents of ' + file.name + '.',
      tone: 'warn',
      confirmText: 'Restore backup',
      details: [
        next.logs.length + ' study sessions',
        next.paths.length + (next.paths.length === 1 ? ' learning path' : ' learning paths'),
        'Download a backup of your current data first if you need it.'
      ]
    }))
  )
    return;
  const snap = JSON.stringify(S);
  S = next;
  save();
  render();
  say('ok', 'Backup restored', next.logs.length + ' sessions loaded.', { action: undoOf(snap) });
});
function histRefresh() {
  const b = $('#histbody');
  if (b) b.innerHTML = histBody();
  const c = $('#histcount');
  if (c) c.textContent = histCount();
}
document.addEventListener('input', e => {
  if (e.target.id === 'tm-note' && T) {
    T.note = e.target.value.slice(0, 200);
    tSave();
    return;
  }
  if (e.target.id === 'hq') {
    fQ = e.target.value;
    histN = 14;
    histRefresh();
    return;
  }
  if (e.target.id === 'pf-bio') {
    const c = $('#pf-bio-n');
    if (c) c.textContent = e.target.value.length + ' / 280';
  }
  if (e.target.id === 'set-quote') {
    const c = $('#set-quote-n');
    if (c) c.textContent = e.target.value.length + ' / 140';
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (!S || !e.target.dataset.f) return;
  const f = e.target,
    v = Object.fromEntries(new FormData(f)),
    k = f.dataset.f;
  let bad = false,
    edited = false;
  if (k === 'one') S.one[day()] = { t: v.t.trim(), done: false };
  if (k === 'task') S.tasks.push({ t: v.t.trim(), done: false });
  if (k === 'log') {
    const l = editIdx != null ? S.logs[editIdx] : null;
    if (l) {
      l.note = (v.note || '').trim();
      if (!l.auto) {
        l.src = v.src;
        l.min = Math.round(+v.min);
        l.date = v.date || l.date;
      }
      editIdx = null;
      edited = true;
    } else S.logs.push({ date: v.date || day(), src: v.src, min: +v.min, note: v.note.trim() });
    S.logs.sort((a, b) => (a.date < b.date ? 1 : -1));
  }
  if (k === 'imp') {
    try {
      importSessions(JSON.parse(v.j).sessions);
    } catch (err) {
      bad = true;
    }
  }
  if (k === 'goal') S.goal = Math.max(1, +v.h || 10);
  if (k === 'quote') S.quote = (v.q || '').trim().slice(0, 140);
  if (k === 'profile') {
    const nm = (v.name || '').trim();
    if (!nm) {
      say('warn', 'Name is required', 'Enter the name you want shown on your profile.', { key: 'prof' });
      return;
    }
    const p = S.profile;
    p.name = nm.slice(0, 60);
    p.headline = (v.headline || '').trim().slice(0, 80);
    p.role = ROLES.includes(v.role) ? v.role : '';
    p.location = (v.location || '').trim().slice(0, 80);
    p.target = /^\d{4}-\d{2}-\d{2}$/.test(v.target || '') ? v.target : '';
    p.bio = (v.bio || '').trim().slice(0, 280);
    if (HUB) HUB.name = p.name;
    if (window.hubSaveName) window.hubSaveName(p.name);
  }
  const FB = {
    one: ['Focus set', v.t],
    task: ['Task added', v.t],
    log: edited
      ? ['Session updated', 'Your changes were saved.']
      : ['Session saved', +v.min + ' min on ' + v.src],
    goal: ['Weekly goal updated', S.goal + ' hours a week'],
    quote: S.quote
      ? ['Motto saved', 'It now shows on your dashboard.']
      : ['Daily quotes on', 'Your dashboard rotates a new line each day.'],
    profile: ['Profile saved', 'Your details are up to date.']
  }[k];
  save();
  render();
  if (bad) {
    say('danger', 'Could not read that data', 'Copy it again from the tracker and paste it here.');
    const e2 = document.getElementById('syncstat');
    if (e2) e2.textContent = 'Could not read that data. Copy it again from the tracker.';
  } else if (FB) say('ok', FB[0], FB[1]);
});
