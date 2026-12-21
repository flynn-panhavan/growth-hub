/* Insights panels: best time of day, average per weekday, 12-week trend. */

/* ---- insights: best time of day, average per weekday, 12-week trend ---- */
const BUCKETS = [
  ['Morning', '5 am to noon', 'sun'],
  ['Afternoon', 'noon to 5 pm', 'cloud-sun'],
  ['Evening', '5 pm to 10 pm', 'moon'],
  ['Night', '10 pm to 5 am', 'star']
];
const bucketOf = h => (h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 22 ? 2 : 3);
const WD = [
  ['Sun', 'Sunday'],
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday']
];
function insights() {
  const from = new Date();
  from.setDate(from.getDate() - 83);
  const fk = day(from),
    win = S.logs.filter(l => l.date >= fk);
  /* time of day: only sessions that have a start time (made with the timer) */
  const timed = S.logs.filter(l => Number.isInteger(l.h) && l.h >= 0 && l.h < 24),
    tb = BUCKETS.map(b => ({ n: b[0], r: b[1], ic: b[2], m: 0 }));
  timed.forEach(l => {
    tb[bucketOf(l.h)].m += l.min;
  });
  const tt = tb.reduce((a, b) => a + b.m, 0),
    top = tb.reduce((a, b) => (b.m > a.m ? b : a), tb[0]);
  const tod =
    timed.length >= 3 && tt > 0
      ? `<div class="sg-panel-body"><p class="ins-lead">You study most in the <b>${top.n.toLowerCase()}</b>: ${Math.round((top.m / tt) * 100)}% of your timed minutes.</p>
  <div class="study-mix">${tb.map(b => `<div><div class="study-mix-h"><span><i class="fa-solid fa-${b.ic}" aria-hidden="true"></i> ${b.n} <small class="sg-small">${b.r}</small></span><span class="sg-mono">${dur(b.m)}</span></div>${bar((b.m / tt) * 100, b === top ? 'ok' : '')}</div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Based on ${timed.length} timed sessions. Sessions without a start time, such as manual or extension entries, are left out.</p></div>`
      : empty('fa-clock', 'Run the study timer for a few sessions to find your best time of day.');
  /* weekday averages over the last 12 weeks (84 days, so every weekday appears 12 times) */
  const sum = [0, 0, 0, 0, 0, 0, 0];
  win.forEach(l => {
    const d = new Date(l.date + 'T00:00:00');
    if (!isNaN(d)) sum[d.getDay()] += l.min;
  });
  const avg = [1, 2, 3, 4, 5, 6, 0].map(i => ({ s: WD[i][0], f: WD[i][1], m: Math.round(sum[i] / 12) })),
    amax = Math.max(30, ...avg.map(x => x.m)),
    best = avg.reduce((a, b) => (b.m > a.m ? b : a), avg[0]);
  const wkd =
    best.m > 0
      ? `<div class="sg-panel-body"><p class="ins-lead">Your strongest day is <b>${best.f}</b>, with <b>${dur(best.m)}</b> on average.</p>
  <div class="sg-week hub-chart" style="grid-template-columns:repeat(7,minmax(0,1fr))" role="img" aria-label="Average minutes per weekday: ${avg.map(x => x.f + ' ' + x.m).join(', ')}">${avg.map(x => `<div class="sg-day${x === best ? ' today' : ''}"><i style="--h:${Math.round((x.m / amax) * 100)}%" title="${x.f}: ${dur(x.m)} on average"></i><span>${x.s}</span></div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Average per day over the last 12 weeks, counting days with no study as zero.</p></div>`
      : empty('fa-calendar-week', 'Log some study time and your weekday pattern appears here.');
  /* 12-week trend: this 4 weeks against the 4 before */
  const ser = series('12w'),
    rec = ser.slice(8).reduce((a, x) => a + x.m, 0),
    prev = ser.slice(4, 8).reduce((a, x) => a + x.m, 0),
    all = ser.reduce((a, x) => a + x.m, 0),
    mx = Math.max(300, ...ser.map(x => x.m));
  const ch = prev ? Math.round(((rec - prev) / prev) * 100) : null;
  const says = !all
    ? ''
    : !prev
      ? rec
        ? 'You started logging in the last 4 weeks.'
        : ''
      : Math.abs(ch) < 5
        ? 'Steady compared with the 4 weeks before.'
        : ch > 0
          ? `Up ${ch}% on the 4 weeks before.`
          : `Down ${Math.abs(ch)}% on the 4 weeks before.`;
  const trend = all
    ? `<div class="sg-panel-body"><p class="ins-lead">Last 4 weeks: <b>${hrs(rec)} h</b>. ${says}</p>
  <div class="sg-week hub-chart dense" style="grid-template-columns:repeat(12,minmax(0,1fr))" role="img" aria-label="Hours per week for the last 12 weeks: ${ser.map(x => x.d + ' ' + hrs(x.m)).join(', ')}">${ser.map((x, n) => `<div class="sg-day${x.today ? ' today' : ''}"><i style="--h:${Math.round((x.m / mx) * 100)}%" title="Week of ${x.d}: ${hrs(x.m)} h"></i><span>${n % 2 ? '&nbsp;' : x.d}</span></div>`).join('')}</div>
  <p class="sg-small" style="margin:0">Average ${hrs(all / 12)} h per week. Each bar is one week, starting on the date shown.</p></div>`
    : empty('fa-chart-line', 'Your 12-week trend appears after your first logged session.');
  return `<section class="ins" aria-labelledby="institle"><div class="ins-head"><h2 class="sg-h2" id="institle">Insights</h2><p class="sg-small">Patterns from your last 12 weeks of study.</p></div>
  <div class="ins-grid">${panel('insd', 'Best time of day', tod)}${panel('insw', 'Average per weekday', wkd)}${panel('inst', '12-week trend', trend)}</div></section>`;
}
