/* Dashboard page. */

function dash() {
  const o = S.one[day()],
    w = week(),
    wk = w.reduce((a, x) => a + x.m, 0),
    goalM = S.goal * 60,
    max = Math.max(60, ...w.map(x => x.m));
  const hr = new Date().getHours(),
    hi = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const sd = streak(),
    td = S.tasks.filter(t => t.done).length;
  const hero = `<section class="sg-card sg-hero" aria-labelledby="onetitle"><span class="sg-eyebrow"><i class="fa-solid fa-bullseye" aria-hidden="true"></i> Today's focus</span>
  <h2 class="sg-h3" id="onetitle">What is the one thing I must do today?</h2>
  ${
    o
      ? `<div class="one-big ${o.done ? 'done' : ''}">${esc(o.t)}</div>
   <div class="one-actions"><button type="button" class="sg-btn primary sm" data-a="onedone"><i class="fa-solid ${o.done ? 'fa-rotate-left' : 'fa-check'}" aria-hidden="true"></i> ${o.done ? 'Mark as not done' : 'Mark as done'}</button> <button type="button" class="sg-btn ghost sm" data-a="onedel"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Remove</button></div>`
      : `<form class="hub-form" data-f="one" style="margin-top:10px"><input class="sg-input" name="t" placeholder="Example: Finish 2 TryHackMe rooms" aria-label="Your one thing for today" required><button class="sg-btn primary">Set my goal</button></form>`
  }</section>`;
  const tasks = panel(
    'tasktitle',
    "Today's tasks",
    `<div class="sg-panel-body"><form class="hub-form" data-f="task"><input class="sg-input" name="t" placeholder="Add a task" aria-label="New task" required><button class="sg-btn"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add</button></form></div>
  <div class="sg-rows">${S.tasks.map((t, i) => `<div class="sg-row"><input type="checkbox" data-a="task" data-i="${i}" ${t.done ? 'checked' : ''} aria-label="Done: ${esc(t.t)}"><span class="t ${t.done ? 'd' : ''}">${esc(t.t)}</span><button type="button" class="sg-icon-btn" data-a="taskdel" data-i="${i}" aria-label="Delete task">${X}</button></div>`).join('') || empty('fa-list-check', 'No tasks yet. Add your first one.')}</div>`,
    S.tasks.length
      ? `<span class="sg-badge ${td === S.tasks.length ? 'ok' : 'plain'}">${td}/${S.tasks.length} done</span>`
      : ''
  );
  const weekP = panel(
    'dweek',
    'This week',
    `<div class="sg-panel-body"><div class="sg-week hub-chart" role="img" aria-label="Minutes studied per day: ${w.map(x => x.d + ' ' + x.m).join(', ')}">${w.map((x, n) => `<div class="sg-day${n === 6 ? ' today' : ''}"><i style="--h:${Math.round((x.m / max) * 100)}%" title="${x.m} min"></i><span>${x.d}</span></div>`).join('')}</div></div>`,
    `<span class="sg-badge plain sg-mono">${hrs(wk)} h</span>`
  );

  const recent = panel(
    'drecent',
    'Recent study',
    `<div class="sg-rows">${
      S.logs
        .slice(0, 4)
        .map(
          l =>
            `<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[l.src] || 'ellipsis'}" aria-hidden="true"></i></span><span class="t"><strong>${esc(l.src)}</strong><small class="sg-row-sub">${dayLabel(l.date)}${l.note ? ' · ' + esc(l.note) : ''}</small></span><span class="sg-mono sg-row-val">${dur(l.min)}</span></div>`
        )
        .join('') || empty('fa-inbox', 'No sessions yet. Log one in Study.')
    }</div>`,
    `<button type="button" class="sg-btn ghost sm" data-a="nav" data-i="study">See all</button>`
  );
  return `<div class="sg-page-head"><div><h1 class="sg-h1">${hi}${firstName() ? ', ' + esc(firstName()) : ''}</h1><p class="sg-sub">${new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</p></div></div>
 <figure class="hub-motto"><i class="fa-solid fa-quote-left hub-motto-mark" aria-hidden="true"></i><blockquote>${esc(mottoText())}</blockquote><figcaption><i class="fa-solid ${S.quote && S.quote.trim() ? 'fa-pen' : 'fa-bolt'}" aria-hidden="true"></i> ${S.quote && S.quote.trim() ? 'Your motto' : 'Daily push'}</figcaption></figure>
 ${startCard()}
 <div class="sg-grid main-side">
  <div class="sg-stack"><div class="sg-stats is-even cols-2">
   <div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid fa-fire" aria-hidden="true"></i></span><span class="sg-stat-label">Day streak</span></div><div class="sg-metric-value"><b>${sd}</b><span>${sd === 1 ? 'day' : 'days'}</span></div><span class="sg-stat-foot">Study or finish your one thing each day</span></div>
   <div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid fa-clock" aria-hidden="true"></i></span><span class="sg-stat-label">Last 7 days</span></div><div class="sg-metric-value"><b>${hrs(wk)}</b><span>of ${S.goal} h goal</span></div>${bar((wk / goalM) * 100, wk >= goalM ? 'ok' : '')}</div>
  </div>${hero}${tasks}</div>
  <div class="sg-stack">${weekP}${recent}
${window.lpDashCard ? window.lpDashCard() : ''}
</div>
 </div>`;
}

/* "Get started" checklist on the dashboard: shown until the three first steps are done (or hidden on this device) */
const startKey = () => KEY + ':start-hidden';
function startSteps() {
  return [
    {
      done: !!(S.profile && S.profile.name),
      t: 'Add your name',
      s: 'It appears in your greeting.',
      go: 'profile',
      btn: 'Open Profile'
    },
    {
      done: S.logs.length > 0,
      t: 'Log your first study session',
      s: 'Use the timer or add a session by hand.',
      go: 'study',
      btn: 'Open Study'
    },
    {
      done: S.paths.length > 0,
      t: 'Build a learning path',
      s: 'Pick a template or start from a blank page.',
      go: 'path',
      btn: 'Open Path'
    }
  ];
}
function startCard() {
  let hidden = false;
  try {
    hidden = !!localStorage.getItem(startKey());
  } catch (e) {}
  const steps = startSteps(),
    n = steps.filter(x => x.done).length;
  if (hidden || n === steps.length) return '';
  return `<section class="sg-card start-card" aria-labelledby="start-h">
    <div class="start-top"><div><span class="sg-eyebrow"><i class="fa-solid fa-rocket" aria-hidden="true"></i> Get started</span>
      <h2 class="sg-h3" id="start-h">${n} of ${steps.length} quick steps done</h2></div>
      <button type="button" class="sg-btn ghost sm" data-a="starthide">Hide</button></div>
    ${bar(Math.round((n / steps.length) * 100))}
    <ol class="start-list">${steps
      .map(
        x => `<li class="${x.done ? 'is-done' : ''}"><i class="fa-solid ${x.done ? 'fa-circle-check' : 'fa-circle'}" aria-hidden="true"></i>
        <span class="start-t"><strong>${x.t}</strong><small>${x.done ? 'Done' : x.s}</small></span>
        ${x.done ? '' : `<button type="button" class="sg-btn sm" data-a="nav" data-i="${x.go}">${x.btn}</button>`}</li>`
      )
      .join('')}</ol></section>`;
}
document.addEventListener('click', e => {
  if (!S || !e.target.closest('[data-a="starthide"]')) return;
  try {
    localStorage.setItem(startKey(), '1');
  } catch (err) {}
  render();
  say('info', 'Checklist hidden', 'You can still reach every page from the menu.', { key: 'start' });
});
