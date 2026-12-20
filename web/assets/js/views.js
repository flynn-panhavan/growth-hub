/* Growth Hub — view renderers (Dashboard, Study, Profile, Settings controls, Account chrome). */
(function (global) {
  'use strict';

  const GH = global.GH;
  const {
    $,
    esc,
    day,
    hrs,
    dur,
    bar,
    empty,
    panel,
    dayLabel,
    weekData,
    seriesData,
    calcStreak,
    calcBestStreak,
    calcBestWeek,
    mottoText,
    TITLES,
    RANGES,
    SOURCES,
    SRC_ICON,
    ROLES,
    GOALS,
    CLOSE_ICON,
  } = GH;

  const userName = () =>
    ((GH.state && GH.state.profile && GH.state.profile.name) || (GH.hub && GH.hub.name) || '').trim();
  const firstName = () => userName().split(/\s+/)[0] || '';

  function initials() {
    const name = userName();
    const source = name || (GH.hub && GH.hub.email ? GH.hub.email.split('@')[0].replace(/[._-]+/g, ' ') : '');
    const parts = source.trim().split(/\s+/).filter(Boolean);
    return parts.length
      ? ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
      : '?';
  }

  function avatar(sizeClass) {
    const photo = GH.state && GH.state.profile && GH.state.profile.photo;
    return `<span class="hub-avatar ${sizeClass || ''}" aria-hidden="true">${
      photo ? `<img src="${esc(photo)}" alt="">` : esc(initials())
    }</span>`;
  }

  function accountState() {
    const acct = global.HUBACCT || {};
    if (!GH.hub || GH.hub.local) return { k: 'local', ic: 'hard-drive', t: 'Local mode', b: 'Local mode' };
    if (acct.verified === false) return { k: 'warn', ic: 'circle-exclamation', t: 'Email not verified', b: 'Not verified' };
    return { k: 'ok', ic: 'circle-check', t: 'Signed in', b: 'Verified' };
  }

  function syncText() {
    return GH.state && GH.state.sync
      ? 'Last sync: ' + GH.state.sync.t
      : 'Tracker extension: nothing received yet (optional).';
  }

  function syncNav() {
    document.querySelectorAll('#nav [aria-current]').forEach((el) => el.removeAttribute('aria-current'));
    const active = document.querySelector('#nav .sg-nav-b[data-i="' + GH.page + '"]');
    if (active) active.setAttribute('aria-current', 'page');
  }

  function dashboardView() {
    const state = GH.state;
    const one = state.one[day()];
    const week = weekData(state);
    const weekMin = week.reduce((sum, item) => sum + item.m, 0);
    const goalMin = state.goal * 60;
    const chartMax = Math.max(60, ...week.map((item) => item.m));
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const currentStreak = calcStreak(state);
    const tasksDone = state.tasks.filter((task) => task.done).length;
    const weekLabel = state.weekMode === 'calendar' ? 'This week (Mon–Sun)' : 'Last 7 days';

    const hero = `<section class="sg-card sg-hero" aria-labelledby="onetitle">
      <span class="sg-eyebrow"><i class="fa-solid fa-bullseye" aria-hidden="true"></i> Today's focus</span>
      <h2 class="sg-h3" id="onetitle">What is the one thing I must do today?</h2>
      ${
        one
          ? `<div class="one-big ${one.done ? 'done' : ''}">${esc(one.t)}</div>
             <div class="one-actions">
               <button type="button" class="sg-btn primary sm" data-a="onedone">
                 <i class="fa-solid ${one.done ? 'fa-rotate-left' : 'fa-check'}" aria-hidden="true"></i>
                 ${one.done ? 'Mark as not done' : 'Mark as done'}
               </button>
               <button type="button" class="sg-btn ghost sm" data-a="onedel">
                 <i class="fa-solid fa-xmark" aria-hidden="true"></i> Remove
               </button>
             </div>`
          : `<form class="hub-form" data-f="one" style="margin-top:10px">
               <input class="sg-input" name="t" placeholder="Example: Finish 2 TryHackMe rooms" aria-label="Your one thing for today" required>
               <button class="sg-btn primary">Set my goal</button>
             </form>`
      }
    </section>`;

    const tasks = panel(
      'tasktitle',
      "Today's tasks",
      `<div class="sg-panel-body">
        <form class="hub-form" data-f="task">
          <input class="sg-input" name="t" placeholder="Add a task" aria-label="New task" required>
          <button class="sg-btn"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add</button>
        </form>
      </div>
      <div class="sg-rows">${
        state.tasks
          .map(
            (task, idx) =>
              `<div class="sg-row">
                <input type="checkbox" data-a="task" data-i="${idx}" ${
                task.done ? 'checked' : ''
              } aria-label="Done: ${esc(task.t)}">
                <span class="t ${task.done ? 'd' : ''}">${esc(task.t)}</span>
                <button type="button" class="sg-icon-btn" data-a="taskdel" data-i="${idx}" aria-label="Delete task">${CLOSE_ICON}</button>
              </div>`
          )
          .join('') || empty('fa-list-check', 'No tasks yet. Add your first one.')
      }</div>`,
      state.tasks.length
        ? `<span class="sg-badge ${tasksDone === state.tasks.length ? 'ok' : 'plain'}">${tasksDone}/${
            state.tasks.length
          } done</span>`
        : ''
    );

    const weekPanel = panel(
      'dweek',
      'This week',
      `<div class="sg-panel-body">
        <div class="sg-week hub-chart" role="img" aria-label="Minutes studied per day: ${week
          .map((item) => item.d + ' ' + item.m)
          .join(', ')}">${week
          .map(
            (item) =>
              `<div class="sg-day${item.today ? ' today' : ''}${
                item.future ? ' future' : ''
              }"><i style="--h:${Math.round((item.m / chartMax) * 100)}%" title="${item.d}: ${
                item.m
              } min"></i><span>${item.d}</span></div>`
          )
          .join('')}</div>
      </div>`,
      `<span class="sg-badge plain sg-mono">${hrs(weekMin)} h</span>`
    );

    const recent = panel(
      'drecent',
      'Recent study',
      `<div class="sg-rows">${
        state.logs
          .slice(0, 4)
          .map(
            (entry) =>
              `<div class="sg-row">
                <span class="sg-icon-chip sm"><i class="fa-solid fa-${
                  SRC_ICON[entry.src] || 'ellipsis'
                }" aria-hidden="true"></i></span>
                <span class="t"><strong>${esc(entry.src)}</strong><small class="sg-row-sub">${dayLabel(
                entry.date
              )}${entry.note ? ' · ' + esc(entry.note) : ''}</small></span>
                <span class="sg-mono sg-row-val">${dur(entry.min)}</span>
              </div>`
          )
          .join('') || empty('fa-inbox', 'No sessions yet. Log one in Study.')
      }</div>`,
      '<button type="button" class="sg-btn ghost sm" data-a="nav" data-i="study">See all</button>'
    );

    return `<div class="sg-page-head">
      <div>
        <h1 class="sg-h1">${greeting}${firstName() ? ', ' + esc(firstName()) : ''}</h1>
        <p class="sg-sub">${new Date().toLocaleDateString('en', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}</p>
      </div>
    </div>
    <figure class="hub-motto">
      <i class="fa-solid fa-quote-left hub-motto-mark" aria-hidden="true"></i>
      <blockquote>${esc(mottoText(state))}</blockquote>
      <figcaption><i class="fa-solid ${
        state.quote && state.quote.trim() ? 'fa-pen' : 'fa-bolt'
      }" aria-hidden="true"></i> ${state.quote && state.quote.trim() ? 'Your motto' : 'Daily push'}</figcaption>
    </figure>
    <div class="sg-grid main-side">
      <div class="sg-stack">
        <div class="sg-stats is-even cols-2">
          <div class="sg-metric">
            <div class="sg-metric-head">
              <span class="sg-icon-chip"><i class="fa-solid fa-fire" aria-hidden="true"></i></span>
              <span class="sg-stat-label">Day streak</span>
            </div>
            <div class="sg-metric-value"><b>${currentStreak}</b><span>${
              currentStreak === 1 ? 'day' : 'days'
            }</span></div>
            <span class="sg-stat-foot">Study or finish your one thing each day</span>
          </div>
          <div class="sg-metric">
            <div class="sg-metric-head">
              <span class="sg-icon-chip"><i class="fa-solid fa-clock" aria-hidden="true"></i></span>
              <span class="sg-stat-label">${weekLabel}</span>
            </div>
            <div class="sg-metric-value"><b>${hrs(weekMin)}</b><span>of ${state.goal} h goal</span></div>
            ${bar((weekMin / goalMin) * 100, weekMin >= goalMin ? 'ok' : '')}
          </div>
        </div>
        ${hero}
        ${tasks}
      </div>
      <div class="sg-stack">${weekPanel}${GH.roadmap ? GH.roadmap.dashboardCard() : ''}${recent}</div>
    </div>`;
  }

  function filteredLogs() {
    const query = GH.fQ.trim().toLowerCase();
    return GH.state.logs
      .map((entry, idx) => [entry, idx])
      .filter(
        ([entry]) =>
          (GH.fSrc === 'all' || entry.src === GH.fSrc) &&
          (!query || (entry.src + ' ' + (entry.note || '')).toLowerCase().includes(query))
      );
  }

  function historyBody() {
    const items = filteredLogs();
    if (!GH.state.logs.length) {
      return empty(
        'fa-inbox',
        'No sessions yet. Log your first one above, or start the tracker extension.'
      );
    }
    if (!items.length) {
      return (
        empty('fa-magnifying-glass', 'No sessions match your search.') +
        '<div class="study-more"><button type="button" class="sg-btn sm" data-a="logclear">Clear search</button></div>'
      );
    }
    const groups = [];
    items.forEach(([entry, idx]) => {
      let group = groups[groups.length - 1];
      if (!group || group.date !== entry.date) {
        group = { date: entry.date, items: [], min: 0 };
        groups.push(group);
      }
      group.items.push([entry, idx]);
      group.min += entry.min;
    });
    const shown = groups.slice(0, GH.histN);
    return (
      shown
        .map(
          (group) =>
            `<div class="sg-daygroup">
              <div class="sg-daygroup-h"><span>${dayLabel(group.date)}</span><span class="sg-mono">${dur(
              group.min
            )}</span></div>
              <div class="sg-rows">${group.items
                .map(
                  ([entry, idx]) =>
                    `<div class="sg-row${GH.editIdx === idx ? ' is-editing' : ''}">
                      <span class="sg-icon-chip sm"><i class="fa-solid fa-${
                        SRC_ICON[entry.src] || 'ellipsis'
                      }" aria-hidden="true"></i></span>
                      <span class="t"><strong>${esc(entry.src)}</strong>${
                      entry.auto ? ' <span class="sg-badge plain study-auto">Auto</span>' : ''
                    }<small class="sg-row-sub">${
                      entry.note ? esc(entry.note) : 'No notes'
                    }</small></span>
                      <span class="sg-mono sg-row-val">${dur(entry.min)}</span>
                      <button type="button" class="sg-icon-btn" data-a="logedit" data-i="${idx}" aria-label="Edit session: ${esc(
                      entry.src
                    )}, ${entry.min} minutes"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
                      <button type="button" class="sg-icon-btn" data-a="logdel" data-i="${idx}" aria-label="Delete session: ${esc(
                      entry.src
                    )}, ${entry.min} minutes">${CLOSE_ICON}</button>
                    </div>`
                )
                .join('')}</div>
            </div>`
        )
        .join('') +
      (groups.length > shown.length
        ? `<div class="study-more"><button type="button" class="sg-btn sm" data-a="histmore">Show older sessions (${
            groups.length - shown.length
          } more ${groups.length - shown.length === 1 ? 'day' : 'days'})</button></div>`
        : '')
    );
  }

  function historyCount() {
    const shown = filteredLogs().length;
    const total = GH.state.logs.length;
    return shown === total ? total + ' ' + (total === 1 ? 'session' : 'sessions') : shown + ' of ' + total;
  }

  function historyRefresh() {
    const body = $('#histbody');
    if (body) body.innerHTML = historyBody();
    const count = $('#histcount');
    if (count) count.textContent = historyCount();
  }

  function studyView() {
    const state = GH.state;
    if (GH.editIdx != null && !state.logs[GH.editIdx]) GH.editIdx = null;
    const week = weekData(state);
    const totalMin = week.reduce((sum, item) => sum + item.m, 0);
    const goalMin = state.goal * 60;
    const pct = Math.round((totalMin / goalMin) * 100);
    const series = seriesData(state, GH.range);
    const seriesMax = Math.max(GH.range === '7d' ? 60 : 300, ...series.map((item) => item.m));
    const seriesTotal = series.reduce((sum, item) => sum + item.m, 0);
    const bestS = calcBestStreak(state);
    const bestW = calcBestWeek(state);
    const currentS = calcStreak(state);
    const editing = GH.editIdx != null ? state.logs[GH.editIdx] : null;
    const weekKeys = new Set(week.map((item) => item.k));
    const weekLogs = state.logs.filter((entry) => weekKeys.has(entry.date));
    const sessionCount = weekLogs.length;
    const avgMin = sessionCount ? Math.round(totalMin / sessionCount) : 0;

    const bySource = {};
    weekLogs.forEach((entry) => {
      bySource[entry.src] = (bySource[entry.src] || 0) + entry.min;
    });
    const sourceEntries = Object.entries(bySource).sort((a, b) => b[1] - a[1]);

    const metric = (icon, label, value, unit, foot, extra) =>
      `<div class="sg-metric">
        <div class="sg-metric-head">
          <span class="sg-icon-chip"><i class="fa-solid ${icon}" aria-hidden="true"></i></span>
          <span class="sg-stat-label">${label}</span>
        </div>
        <div class="sg-metric-value"><b>${value}</b><span>${unit}</span></div>
        ${extra || ''}
        <span class="sg-stat-foot">${foot}</span>
      </div>`;

    const stats = `<div class="sg-stats is-even cols-4">
      ${metric(
        'fa-clock',
        'This week',
        hrs(totalMin),
        'of ' + state.goal + ' h goal',
        pct >= 100 ? 'Weekly goal reached' : Math.max(0, 100 - pct) + '% to go',
        bar(pct, pct >= 100 ? 'ok' : '')
      )}
      ${metric('fa-fire', 'Day streak', currentS, currentS === 1 ? 'day' : 'days', 'Best: ' + bestS + (bestS === 1 ? ' day' : ' days'))}
      ${metric('fa-trophy', 'Best week', bestW ? hrs(bestW.min) : '0', 'hours', bestW ? 'Week of ' + dayLabel(bestW.start) : 'No sessions yet')}
      ${metric('fa-hourglass-half', 'Average session', avgMin, 'min', sessionCount + (sessionCount === 1 ? ' session' : ' sessions') + (state.weekMode === 'calendar' ? ' this week' : ' in the last 7 days'))}
    </div>`;

    const lock = editing && editing.auto ? ' disabled' : '';
    const logForm = panel(
      'logtitle',
      editing ? 'Edit session' : 'Log a session',
      `<div class="sg-panel-body">
        <form class="sg-form-grid" id="logform" data-f="log">
          <div class="sg-field">
            <label for="lg-src">Source</label>
            <div class="sg-select">
              <select id="lg-src" name="src"${lock}>${SOURCES.map(
                (src) =>
                  `<option data-icon="${SRC_ICON[src] || 'ellipsis'}"${
                    editing && editing.src === src ? ' selected' : ''
                  }>${src}</option>`
              ).join('')}</select>
            </div>
          </div>
          <div class="sg-field">
            <label for="lg-min">Duration (minutes)</label>
            <input class="sg-input" id="lg-min" type="number" name="min" min="1" max="1440" placeholder="e.g. 45" value="${
              editing ? editing.min : ''
            }"${lock} required>
          </div>
          <div class="sg-field">
            <label for="lg-date">Date</label>
            <input class="sg-input" id="lg-date" type="date" name="date" value="${
              editing ? editing.date : day()
            }" max="${day()}"${lock}>
          </div>
          <div class="sg-field sg-span-all">
            <label for="lg-note">Notes <span class="sg-optional">(optional)</span></label>
            <input class="sg-input" id="lg-note" name="note" maxlength="200" placeholder="What did you learn or practise?" value="${
              editing ? esc(editing.note || '') : ''
            }">
          </div>
          ${
            editing && editing.auto
              ? '<p class="sg-small sg-span-all" style="margin:0">This session was synced from the tracker, so only the note can be changed.</p>'
              : ''
          }
          <div class="sg-form-actions">
            ${editing ? '<button type="button" class="sg-btn ghost" data-a="logcancel">Cancel</button> ' : ''}
            <button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> ${
              editing ? 'Save changes' : 'Save session'
            }</button>
          </div>
        </form>
      </div>`
    );

    const tools =
      state.logs.length > 3
        ? `<div class="study-tools">
            <div class="sg-icon-field">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
              <input class="sg-input" id="hq" type="search" placeholder="Search source or notes" aria-label="Search sessions" value="${esc(
                GH.fQ
              )}">
            </div>
            <div class="sg-select sm">
              <select id="hsrc" aria-label="Filter by source">
                <option value="all" data-icon="layer-group"${GH.fSrc === 'all' ? ' selected' : ''}>All sources</option>
                ${SOURCES.map(
                  (src) =>
                    `<option data-icon="${SRC_ICON[src] || 'ellipsis'}"${
                      GH.fSrc === src ? ' selected' : ''
                    }>${src}</option>`
                ).join('')}
              </select>
            </div>
          </div>`
        : '';

    const history = panel(
      'histtitle',
      'Session history',
      tools + `<div id="histbody">${historyBody()}</div>`,
      state.logs.length ? `<span class="sg-badge plain" id="histcount">${historyCount()}</span>` : ''
    );

    const dense = series.length > 7;
    const chart = panel(
      'weektitle',
      'Study time',
      `<div class="sg-panel-body">
        <div class="sg-week hub-chart${dense ? ' dense' : ''}" style="grid-template-columns:repeat(${
        series.length
      },minmax(0,1fr))" role="img" aria-label="Minutes studied per ${
        GH.range === '7d' ? 'day' : 'week'
      }: ${series.map((item) => item.d + ' ' + item.m).join(', ')}">${series
        .map(
          (item, idx) =>
            `<div class="sg-day${item.today ? ' today' : ''}${
              item.future ? ' future' : ''
            }"><i style="--h:${Math.round((item.m / seriesMax) * 100)}%" title="${item.d}: ${
              item.m
            } min"></i><span>${dense && idx % 2 ? '&nbsp;' : item.d}</span></div>`
        )
        .join('')}</div>
        <p class="sg-small study-total">Total ${hrs(seriesTotal)} h${
        GH.range === '7d' ? '' : ' · average ' + hrs(seriesTotal / series.length) + ' h per week'
      }</p>
      </div>`,
      `<div class="sg-seg sm" role="group" aria-label="Chart range">${Object.entries(RANGES)
        .map(
          ([key, label]) =>
            `<button type="button" data-a="range" data-i="${key}" aria-pressed="${
              key === GH.range
            }" aria-label="${label[1]}">${label[0]}</button>`
        )
        .join('')}</div>`
    );

    const goal = panel(
      'goaltitle',
      'Weekly goal',
      `<div class="sg-panel-body study-goal">
        <div class="study-goal-top"><b>${hrs(totalMin)} h</b><span>of ${state.goal} h</span><span class="sg-badge ${
        pct >= 100 ? 'ok' : 'plain'
      }">${pct}%</span></div>
        ${bar(pct, pct >= 100 ? 'ok' : '')}
        <form class="study-goal-form" data-f="goal">
          <div class="sg-field">
            <label for="gh">Target (hours per week)</label>
            <input class="sg-input" id="gh" type="number" name="h" min="1" max="100" value="${state.goal}">
          </div>
          <button class="sg-btn">Update</button>
        </form>
      </div>`
    );

    const mix = panel(
      'mixtitle',
      'Time by source',
      sourceEntries.length
        ? `<div class="sg-panel-body study-mix">${sourceEntries
            .map(
              ([src, min]) =>
                `<div><div class="study-mix-h"><span><i class="fa-solid fa-${
                  SRC_ICON[src] || 'ellipsis'
                }" aria-hidden="true"></i> ${esc(src)}</span><span class="sg-mono">${dur(
                  min
                )}</span></div>${bar((min / totalMin) * 100)}</div>`
            )
            .join('')}</div>`
        : empty('fa-chart-pie', 'Sources appear here once you log a session.'),
      `<span class="sg-badge plain">${state.weekMode === 'calendar' ? 'Mon–Sun' : '7 days'}</span>`
    );

    const backup = `<details class="sg-panel">
      <summary>Import from tracker (backup)</summary>
      <div class="sg-panel-body">
        <p class="sg-small" style="margin:0 0 12px">Sessions normally sync automatically. If they do not, copy the data from the extension and paste it here.</p>
        <form class="hub-form" data-f="imp">
          <textarea class="sg-input" name="j" rows="3" placeholder="Paste tracker data" aria-label="Tracker data" required></textarea>
          <button class="sg-btn"><i class="fa-solid fa-file-import" aria-hidden="true"></i> Import</button>
        </form>
      </div>
    </details>`;

    return `<div class="sg-page-head">
      <div>
        <h1 class="sg-h1">Study</h1>
        <p class="sg-sub">Time your sessions with the built-in timer and track progress toward your weekly goal. The tracker extension is optional and sends its time here too.</p>
      </div>
      <span class="sg-badge plain hub-sync" role="status">
        <i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i>
        <span id="syncstat">${esc(syncText())}</span>
      </span>
    </div>
    ${stats}
    <div class="sg-grid main-side">
      <div class="sg-stack">${GH.timer.panel()}${logForm}${history}</div>
      <div class="sg-stack">${chart}${goal}${mix}${backup}</div>
    </div>
    ${GH.renderInsights()}`;
  }

  function profileFields() {
    const p = GH.state.profile;
    return [
      ['Full name', userName()],
      ['Professional headline', p.headline],
      ['Target role', p.role],
      ['Location', p.location],
      ['About you', p.bio],
      ['Photo', p.photo],
    ];
  }

  function profileView() {
    const p = GH.state.profile;
    const d = GH.draft || {};
    const val = (key, fallback) => esc(d[key] !== undefined ? d[key] : fallback);
    const role = d.role !== undefined ? d.role : p.role;
    const fields = profileFields();
    const done = fields.filter((item) => item[1]).length;
    const pct = Math.round((done / fields.length) * 100);
    const missing = fields.filter((item) => !item[1]).map((item) => item[0].toLowerCase());
    const totalMin = GH.state.logs.reduce((sum, entry) => sum + entry.min, 0);
    const since = GH.hub && GH.hub.created ? new Date(GH.hub.created) : null;
    const target = p.target ? new Date(p.target + 'T00:00:00') : null;
    const fmtMonth = (dateObj) => dateObj.toLocaleDateString('en', { month: 'long', year: 'numeric' });

    const meta = [
      p.role ? ['bullseye', esc(p.role)] : null,
      p.location ? ['location-dot', esc(p.location)] : null,
      target && !isNaN(target) ? ['flag', 'Job-ready target: ' + fmtMonth(target)] : null,
      since && !isNaN(since) ? ['calendar-check', 'Member since ' + fmtMonth(since)] : null,
    ].filter(Boolean);

    const hero = `<section class="sg-card sg-hero prof-hero" aria-label="Profile summary">
      ${avatar('xl')}
      <div class="prof-id">
        <h2 class="prof-name">${esc(userName() || 'Your name')}</h2>
        <p class="prof-headline${p.headline ? '' : ' empty'}">${esc(
      p.headline || 'Add a professional headline'
    )}</p>
        ${
          meta.length
            ? `<div class="prof-meta">${meta
                .map((m) => `<span><i class="fa-solid fa-${m[0]}" aria-hidden="true"></i>${m[1]}</span>`)
                .join('')}</div>`
            : ''
        }
        ${p.bio ? `<p class="prof-bio">${esc(p.bio)}</p>` : ''}
      </div>
      <div class="prof-complete">
        <div class="prof-complete-h"><span>Profile completeness</span><b>${pct}%</b></div>
        ${bar(pct, pct === 100 ? 'ok' : '')}
        <small class="sg-small">${
          missing.length ? 'Still to add: ' + missing.join(', ') + '.' : 'Your profile is complete.'
        }</small>
      </div>
    </section>`;

    const form = panel(
      'pinfo',
      'Personal information',
      `<div class="sg-panel-body">
        <form class="prof-form" id="profform" data-f="profile">
          <div class="prof-photo-row">
            ${avatar('lg')}
            <div>
              <strong>Profile photo</strong>
              <div class="sg-small">JPG, PNG or WebP. It is cropped to a square and saved with your account.</div>
              <div class="prof-photo-actions">
                <button type="button" class="sg-btn sm" data-a="photopick">
                  <i class="fa-solid fa-camera" aria-hidden="true"></i> ${p.photo ? 'Change photo' : 'Upload photo'}
                </button>
                ${p.photo ? '<button type="button" class="sg-btn ghost sm" data-a="photodel">Remove</button>' : ''}
                <input type="file" id="prof-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden aria-label="Profile photo">
              </div>
            </div>
          </div>
          <div class="sg-form-grid prof-grid">
            <div class="sg-field">
              <label for="pf-name">Full name</label>
              <input class="sg-input" id="pf-name" name="name" maxlength="60" autocomplete="name" value="${val(
                'name',
                userName()
              )}" required>
            </div>
            <div class="sg-field">
              <label for="pf-headline">Professional headline <span class="sg-optional">(optional)</span></label>
              <input class="sg-input" id="pf-headline" name="headline" maxlength="80" placeholder="e.g. Aspiring SOC Analyst" value="${val(
                'headline',
                p.headline
              )}">
            </div>
            <div class="sg-field">
              <label for="pf-role">Target role</label>
              <div class="sg-select">
                <select id="pf-role" name="role">
                  <option value="" data-icon="bullseye"${role ? '' : ' selected'}>Not set</option>
                  ${ROLES.map(
                    (r) => `<option data-icon="bullseye"${role === r ? ' selected' : ''}>${r}</option>`
                  ).join('')}
                </select>
              </div>
            </div>
            <div class="sg-field">
              <label for="pf-target">Job-ready target date <span class="sg-optional">(optional)</span></label>
              <input class="sg-input" id="pf-target" type="date" name="target" value="${val('target', p.target)}">
            </div>
            <div class="sg-field sg-span-all">
              <label for="pf-location">Location <span class="sg-optional">(optional)</span></label>
              <input class="sg-input" id="pf-location" name="location" maxlength="80" autocomplete="address-level2" placeholder="City, Country" value="${val(
                'location',
                p.location
              )}">
            </div>
            <div class="sg-field sg-span-all">
              <label for="pf-bio">About you <span class="sg-optional">(optional)</span></label>
              <textarea class="sg-input" id="pf-bio" name="bio" rows="4" maxlength="280" placeholder="A short summary of your background and what you are working towards.">${val(
                'bio',
                p.bio
              )}</textarea>
              <div class="prof-count"><span class="sg-small" id="pf-bio-n" aria-live="polite">${
                (d.bio !== undefined ? d.bio : p.bio).length
              } / 280</span></div>
            </div>
          </div>
          <div class="sg-form-actions">
            <button type="button" class="sg-btn ghost" data-a="profreset">Discard changes</button>
            <button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save changes</button>
          </div>
        </form>
      </div>`
    );

    const snapRow = (icon, label, value) =>
      `<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-${icon}" aria-hidden="true"></i></span><span class="t">${label}</span><span class="sg-mono sg-row-val">${value}</span></div>`;

    const currentS = calcStreak(GH.state);
    const bestS = calcBestStreak(GH.state);
    const snap = panel(
      'psnap',
      'Progress snapshot',
      `<div class="sg-rows">
        ${snapRow('clock', 'Study time logged', hrs(totalMin) + ' h')}
        ${snapRow('fire', 'Current streak', currentS + (currentS === 1 ? ' day' : ' days'))}
        ${snapRow('trophy', 'Best streak', bestS + (bestS === 1 ? ' day' : ' days'))}
      </div>`
    );

    const acct = panel(
      'pacct',
      'Account',
      `<div class="sg-rows">
        <div class="sg-row" id="acct-local" hidden>
          <span class="sg-icon-chip sm"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i></span>
          <span class="t"><strong>Local mode</strong><small class="sg-row-sub" id="acct-local-t">Your data is only in this browser. Add your Firebase config in <code>firebase-config.js</code> to turn on sign-in and sync.</small></span>
        </div>
        <div id="acct-rows">
          <div class="sg-row">
            <span class="sg-icon-chip sm"><i class="fa-solid fa-envelope" aria-hidden="true"></i></span>
            <span class="t"><strong>Email</strong><small class="sg-row-sub" id="acct-email">-</small></span>
            <span class="sg-badge plain" id="acct-verified">...</span>
          </div>
          <div class="sg-row" id="acct-verify-btn">
            <span class="sg-icon-chip sm warn"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></span>
            <span class="t"><strong>Confirm your email</strong><small class="sg-row-sub">We send a link to your inbox.</small></span>
            <button type="button" class="sg-btn sm" data-cloud="verify">Send link</button>
          </div>
          <div class="sg-row">
            <span class="sg-icon-chip sm"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span>
            <span class="t"><strong>Password and sign-out</strong><small class="sg-row-sub">Managed in Settings.</small></span>
            <button type="button" class="sg-btn sm" data-a="nav" data-i="settings">Open Settings</button>
          </div>
        </div>
      </div>`
    );

    return `<div class="sg-page-head">
      <div>
        <h1 class="sg-h1">Profile</h1>
        <p class="sg-sub">Your details and study focus. Only you can see them. Password, sign-out and data tools are in <button type="button" class="sg-link" data-a="nav" data-i="settings">Settings</button>.</p>
      </div>
    </div>
    ${hero}
    <div class="sg-grid main-side">
      <div class="sg-stack">${form}</div>
      <div class="sg-stack">${snap}${acct}</div>
    </div>`;
  }

  function goalSelect() {
    const select = $('#set-goal');
    if (!select || !GH.state) return;
    const list = GOALS.includes(GH.state.goal)
      ? GOALS
      : [...GOALS, GH.state.goal].sort((a, b) => a - b);
    if (
      select.options.length !== list.length ||
      !list.every((num, idx) => +select.options[idx].value === num)
    ) {
      select.innerHTML = list
        .map((num) => `<option value="${num}" data-icon="bullseye">${num} hours</option>`)
        .join('');
    }
    select.value = String(GH.state.goal);
  }

  function weekModeButtons() {
    if (!GH.state) return;
    document.querySelectorAll('[data-a="weekmode"]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.i === GH.state.weekMode));
    });
  }

  function quoteField() {
    const input = $('#set-quote');
    if (!input || !GH.state || document.activeElement === input) return;
    input.value = GH.state.quote || '';
    const counter = $('#set-quote-n');
    if (counter) counter.textContent = input.value.length + ' / 140';
  }

  function menuFill() {
    const menu = document.getElementById('acct-menu');
    if (!menu || !GH.state) return;
    const acct = accountState();
    const email = (GH.hub && GH.hub.email) || '';
    const isLocal = !GH.hub || GH.hub.local;
    menu.innerHTML = `<div class="acct-head">
      ${avatar('')}
      <div class="acct-id">
        <strong>${esc(userName() || 'Your account')}</strong>
        ${email ? `<span class="acct-mail">${esc(email)}</span>` : ''}
        <span class="sg-badge ${acct.k === 'local' ? 'plain' : acct.k}">
          <i class="fa-solid fa-${acct.ic}" aria-hidden="true"></i> ${acct.b}
        </span>
      </div>
    </div>
    <hr class="sg-menu-sep">
    <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="profile">
      <i class="fa-solid fa-user" aria-hidden="true"></i> Profile
    </button>
    <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="settings">
      <i class="fa-solid fa-gear" aria-hidden="true"></i> Settings
    </button>
    <hr class="sg-menu-sep">
    ${
      isLocal
        ? '<p class="acct-note"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i><span>Local mode. Your data stays in this browser, so there is nothing to sign out of.</span></p>'
        : '<button type="button" role="menuitem" class="sg-menu-item danger" data-cloud="signout"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button>'
    }`;
  }

  function updateChrome() {
    if (!GH.state) return;
    const sideUser = $('#side-user');
    const topAvatar = $('#top-avatar');
    const acct = accountState();
    const email = (GH.hub && GH.hub.email) || '';
    GH.timer.tick();

    if (sideUser) {
      sideUser.innerHTML = `${avatar('sm')}<span class="hub-user-t"><strong>${esc(
        userName() || 'Set up your profile'
      )}</strong><small class="hub-user-s ${acct.k}"><i class="fa-solid fa-${
        acct.ic
      }" aria-hidden="true"></i> ${acct.t}</small></span><i class="fa-solid fa-angle-up hub-user-chev" aria-hidden="true"></i>`;
      sideUser.setAttribute(
        'aria-label',
        'Account menu. ' + (userName() || email || 'Your account') + ', ' + acct.t
      );
      sideUser.title = email || acct.t;
    }

    if (topAvatar) {
      topAvatar.innerHTML = avatar('sm');
      topAvatar.title = email || 'Account menu';
    }

    menuFill();
  }

  const VIEWS = {
    dash: dashboardView,
    study: studyView,
    roadmap: () => (GH.roadmap ? GH.roadmap.view() : ''),
    profile: profileView,
  };

  function render() {
    if (!GH.state) return;
    for (const key in VIEWS) {
      const container = $('#' + key);
      if (container) container.innerHTML = VIEWS[key]();
    }
    document.querySelectorAll('.page').forEach((el) => {
      el.classList.toggle('on', el.id === GH.page);
    });
    goalSelect();
    weekModeButtons();
    quoteField();
    syncNav();
    const titleEl = document.getElementById('pagetitle');
    if (titleEl) titleEl.textContent = TITLES[GH.page] || 'Dashboard';
    updateChrome();
    if (global.hubAccount) global.hubAccount();
  }

  GH.userName = userName;
  GH.firstName = firstName;
  GH.syncText = syncText;
  GH.syncNav = syncNav;
  GH.historyRefresh = historyRefresh;
  GH.menuFill = menuFill;
  GH.updateChrome = updateChrome;
  GH.render = render;
  global.hubMenu = () => updateChrome();
})(window);
