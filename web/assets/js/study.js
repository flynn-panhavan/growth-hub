/* Study page: charts, session history, log form. */

function dayLabel(k) {
  const t = day(),
    y = new Date();
  y.setDate(y.getDate() - 1);
  if (k === t) return 'Today';
  if (k === day(y)) return 'Yesterday';
  const d = new Date(k + 'T00:00:00');
  return isNaN(d)
    ? k
    : d.toLocaleDateString('en', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
      });
}
const dur = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');
let editIdx = null,
  range = '7d',
  fSrc = 'all',
  fQ = '',
  histN = 14;
function series(r) {
  if (r === '7d') return week().map((x, n, a) => ({ ...x, today: n === a.length - 1 }));
  const n = r === '4w' ? 4 : 12,
    out = [];
  for (let b = n - 1; b >= 0; b--) {
    const end = new Date();
    end.setDate(end.getDate() - b * 7);
    const st = new Date(end);
    st.setDate(st.getDate() - 6);
    const a = day(st),
      z = day(end);
    out.push({
      d: st.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      m: S.logs.filter(l => l.date >= a && l.date <= z).reduce((t, l) => t + l.min, 0),
      today: b === 0
    });
  }
  return out;
}
function bestStreak() {
  const d = new Set(S.logs.map(l => l.date));
  for (const k in S.one) if (S.one[k].done) d.add(k);
  let best = 0,
    run = 0,
    prev = null;
  for (const k of [...d].sort()) {
    run =
      prev && Math.round((new Date(k + 'T00:00:00') - new Date(prev + 'T00:00:00')) / 864e5) === 1
        ? run + 1
        : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}
function bestWeek() {
  const m = {};
  S.logs.forEach(l => {
    const d = new Date(l.date + 'T00:00:00');
    if (isNaN(d)) return;
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = day(d);
    m[k] = (m[k] || 0) + l.min;
  });
  let bk = null;
  for (const k in m) if (!bk || m[k] > m[bk]) bk = k;
  return bk ? { start: bk, min: m[bk] } : null;
}
function filtered() {
  const q = fQ.trim().toLowerCase();
  return S.logs
    .map((l, i) => [l, i])
    .filter(
      ([l]) =>
        (fSrc === 'all' || l.src === fSrc) && (!q || (l.src + ' ' + (l.note || '')).toLowerCase().includes(q))
    );
}
function histBody() {
  const items = filtered();
  if (!S.logs.length)
    return empty('fa-inbox', 'No sessions yet. Log your first one above, or start the tracker extension.');
  if (!items.length)
    return (
      empty('fa-magnifying-glass', 'No sessions match your search.') +
      '<div class="study-more"><button type="button" class="sg-btn sm" data-a="logclear">Clear search</button></div>'
    );
  const groups = [];
  items.forEach(([l, i]) => {
    let g = groups[groups.length - 1];
    if (!g || g.date !== l.date) {
      g = { date: l.date, items: [], min: 0 };
      groups.push(g);
    }
    g.items.push([l, i]);
    g.min += l.min;
  });
  const shown = groups.slice(0, histN);
  return (
    shown
      .map(
        g => `<div class="sg-daygroup"><div class="sg-daygroup-h"><span>${dayLabel(g.date)}</span><span class="sg-mono">${dur(g.min)}</span></div>
  <div class="sg-rows">${g.items.map(([l, i]) => `<div class="sg-row${editIdx === i ? ' is-editing' : ''}"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[l.src] || 'ellipsis'}" aria-hidden="true"></i></span><span class="t"><strong>${esc(l.src)}</strong>${l.auto ? ' <span class="sg-badge plain study-auto">Auto</span>' : ''}<small class="sg-row-sub">${l.note ? esc(l.note) : 'No notes'}</small></span><span class="sg-mono sg-row-val">${dur(l.min)}</span><button type="button" class="sg-icon-btn" data-a="logedit" data-i="${i}" aria-label="Edit session: ${esc(l.src)}, ${l.min} minutes"><i class="fa-solid fa-pen" aria-hidden="true"></i></button><button type="button" class="sg-icon-btn" data-a="logdel" data-i="${i}" aria-label="Delete session: ${esc(l.src)}, ${l.min} minutes">${X}</button></div>`).join('')}</div></div>`
      )
      .join('') +
    (groups.length > shown.length
      ? `<div class="study-more"><button type="button" class="sg-btn sm" data-a="histmore">Show older sessions (${groups.length - shown.length} more ${groups.length - shown.length === 1 ? 'day' : 'days'})</button></div>`
      : '')
  );
}
function histCount() {
  const n = filtered().length,
    t = S.logs.length;
  return n === t ? t + ' ' + (t === 1 ? 'session' : 'sessions') : n + ' of ' + t;
}
function study() {
  if (editIdx != null && !S.logs[editIdx]) editIdx = null;
  const w = week(),
    tot = w.reduce((a, x) => a + x.m, 0),
    goalM = S.goal * 60,
    pct = Math.round((tot / goalM) * 100);
  const ser = series(range),
    max = Math.max(range === '7d' ? 60 : 300, ...ser.map(x => x.m)),
    serTot = ser.reduce((a, x) => a + x.m, 0);
  const bs = bestStreak(),
    bw = bestWeek(),
    cur = streak(),
    ed = editIdx != null ? S.logs[editIdx] : null;
  const from = new Date();
  from.setDate(from.getDate() - 6);
  const fk = day(from);
  const recent = S.logs.filter(l => l.date >= fk),
    n7 = recent.length,
    avg = n7 ? Math.round(tot / n7) : 0;
  const bySrc = {};
  recent.forEach(l => (bySrc[l.src] = (bySrc[l.src] || 0) + l.min));
  const srcs = Object.entries(bySrc).sort((a, b) => b[1] - a[1]);
  const stat = (ic, label, val, unit, foot, extra) =>
    `<div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid ${ic}" aria-hidden="true"></i></span><span class="sg-stat-label">${label}</span></div><div class="sg-metric-value"><b>${val}</b><span>${unit}</span></div>${extra || ''}<span class="sg-stat-foot">${foot}</span></div>`;
  const stats = `<div class="sg-stats is-even cols-4">
  ${stat('fa-clock', 'This week', hrs(tot), 'of ' + S.goal + ' h goal', pct >= 100 ? 'Weekly goal reached' : Math.max(0, 100 - pct) + '% to go', bar(pct, pct >= 100 ? 'ok' : ''))}
  ${stat('fa-fire', 'Day streak', cur, cur === 1 ? 'day' : 'days', 'Best: ' + bs + (bs === 1 ? ' day' : ' days'))}
  ${stat('fa-trophy', 'Best week', bw ? hrs(bw.min) : '0', 'hours', bw ? 'Week of ' + dayLabel(bw.start) : 'No sessions yet')}
  ${stat('fa-hourglass-half', 'Average session', avg, 'min', n7 + (n7 === 1 ? ' session' : ' sessions') + ' in the last 7 days')}
 </div>`;
  const lock = ed && ed.auto ? ' disabled' : '';
  const form = panel(
    'logtitle',
    ed ? 'Edit session' : 'Log a session',
    `<div class="sg-panel-body"><form class="sg-form-grid" id="logform" data-f="log">
  <div class="sg-field"><label for="lg-src">Source</label><div class="sg-select"><select id="lg-src" name="src"${lock}>${SOURCES.map(x => `<option data-icon="${SRC_ICON[x] || 'ellipsis'}"${ed && ed.src === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
  <div class="sg-field"><label for="lg-min">Duration (minutes)</label><input class="sg-input" id="lg-min" type="number" name="min" min="1" max="1440" placeholder="e.g. 45" value="${ed ? ed.min : ''}"${lock} required></div>
  <div class="sg-field"><label for="lg-date">Date</label><input class="sg-input" id="lg-date" type="date" name="date" value="${ed ? ed.date : day()}" max="${day()}"${lock}></div>
  <div class="sg-field sg-span-all"><label for="lg-note">Notes <span class="sg-optional">(optional)</span></label><input class="sg-input" id="lg-note" name="note" maxlength="200" placeholder="What did you learn or practise?" value="${ed ? esc(ed.note || '') : ''}"></div>
  ${ed && ed.auto ? '<p class="sg-small sg-span-all" style="margin:0">This session was synced from the tracker, so only the note can be changed.</p>' : ''}
  <div class="sg-form-actions">${ed ? '<button type="button" class="sg-btn ghost" data-a="logcancel">Cancel</button> ' : ''}<button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> ${ed ? 'Save changes' : 'Save session'}</button></div></form></div>`
  );
  const tools =
    S.logs.length > 3
      ? `<div class="study-tools"><div class="sg-icon-field"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input class="sg-input" id="hq" type="search" placeholder="Search source or notes" aria-label="Search sessions" value="${esc(fQ)}"></div><div class="sg-select sm"><select id="hsrc" aria-label="Filter by source"><option value="all" data-icon="layer-group"${fSrc === 'all' ? ' selected' : ''}>All sources</option>${SOURCES.map(x => `<option data-icon="${SRC_ICON[x] || 'ellipsis'}"${fSrc === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>`
      : '';
  const hist = panel(
    'histtitle',
    'Session history',
    tools + `<div id="histbody">${histBody()}</div>`,
    S.logs.length ? `<span class="sg-badge plain" id="histcount">${histCount()}</span>` : ''
  );
  const dense = ser.length > 7;
  const chart = panel(
    'weektitle',
    'Study time',
    `<div class="sg-panel-body">
  <div class="sg-week hub-chart${dense ? ' dense' : ''}" style="grid-template-columns:repeat(${ser.length},minmax(0,1fr))" role="img" aria-label="Minutes studied per ${range === '7d' ? 'day' : 'week'}: ${ser.map(x => x.d + ' ' + x.m).join(', ')}">${ser.map((x, n) => `<div class="sg-day${x.today ? ' today' : ''}"><i style="--h:${Math.round((x.m / max) * 100)}%" title="${x.d}: ${x.m} min"></i><span>${dense && n % 2 ? '&nbsp;' : x.d}</span></div>`).join('')}</div>
  <p class="sg-small study-total">Total ${hrs(serTot)} h${range === '7d' ? '' : ' · average ' + hrs(serTot / ser.length) + ' h per week'}</p></div>`,
    `<div class="sg-seg sm" role="group" aria-label="Chart range">${Object.entries(RANGES)
      .map(
        ([k, v]) =>
          `<button type="button" data-a="range" data-i="${k}" aria-pressed="${k === range}" aria-label="${v[1]}">${v[0]}</button>`
      )
      .join('')}</div>`
  );
  const goal = panel(
    'goaltitle',
    'Weekly goal',
    `<div class="sg-panel-body study-goal">
  <div class="study-goal-top"><b>${hrs(tot)} h</b><span>of ${S.goal} h</span><span class="sg-badge ${pct >= 100 ? 'ok' : 'plain'}">${pct}%</span></div>${bar(pct, pct >= 100 ? 'ok' : '')}
  <form class="study-goal-form" data-f="goal"><div class="sg-field"><label for="gh">Target (hours per week)</label><input class="sg-input" id="gh" type="number" name="h" min="1" max="100" value="${S.goal}"></div><button class="sg-btn">Update</button></form></div>`
  );
  const mix = panel(
    'mixtitle',
    'Time by source',
    srcs.length
      ? `<div class="sg-panel-body study-mix">${srcs.map(([k, m]) => `<div><div class="study-mix-h"><span><i class="fa-solid fa-${SRC_ICON[k] || 'ellipsis'}" aria-hidden="true"></i> ${esc(k)}</span><span class="sg-mono">${dur(m)}</span></div>${bar((m / tot) * 100)}</div>`).join('')}</div>`
      : empty('fa-chart-pie', 'Sources appear here once you log a session.'),
    '<span class="sg-badge plain">7 days</span>'
  );
  const backup = `<details class="sg-panel"><summary>Import from tracker (backup)</summary><div class="sg-panel-body"><p class="sg-small" style="margin:0 0 12px">Sessions normally sync automatically. If they do not, copy the data from the extension and paste it here.</p><form class="hub-form" data-f="imp"><textarea class="sg-input" name="j" rows="3" placeholder="Paste tracker data" aria-label="Tracker data" required></textarea><button class="sg-btn"><i class="fa-solid fa-file-import" aria-hidden="true"></i> Import</button></form></div></details>`;
  return `<div class="sg-page-head"><div><h1 class="sg-h1">Study</h1><p class="sg-sub">Time your sessions with the built-in timer and track progress toward your weekly goal. The tracker extension is optional and sends its time here too.</p></div>
  <span class="sg-badge plain hub-sync" role="status"><i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i><span id="syncstat">${esc(syncText())}</span></span></div>
 ${stats}
 <div class="sg-grid main-side"><div class="sg-stack">${timerPanel()}${form}${hist}</div><div class="sg-stack">${chart}${goal}${mix}${backup}</div></div>
 ${insights()}`;
}
