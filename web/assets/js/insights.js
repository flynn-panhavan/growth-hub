/* Growth Hub — study insights (best time of day, weekday averages, 12-week trend). */
(function (global) {
  'use strict';

  const GH = global.GH;
  const { day, hrs, dur, bar, empty, panel, seriesData } = GH;

  const BUCKETS = [
    ['Morning', '5 am to noon', 'sun'],
    ['Afternoon', 'noon to 5 pm', 'cloud-sun'],
    ['Evening', '5 pm to 10 pm', 'moon'],
    ['Night', '10 pm to 5 am', 'star'],
  ];

  const WEEKDAYS = [
    ['Sun', 'Sunday'],
    ['Mon', 'Monday'],
    ['Tue', 'Tuesday'],
    ['Wed', 'Wednesday'],
    ['Thu', 'Thursday'],
    ['Fri', 'Friday'],
    ['Sat', 'Saturday'],
  ];

  const bucketOfHour = (hour) =>
    hour >= 5 && hour < 12 ? 0 : hour >= 12 && hour < 17 ? 1 : hour >= 17 && hour < 22 ? 2 : 3;

  function renderInsights() {
    const state = GH.state;
    const from = new Date();
    from.setDate(from.getDate() - 83);
    const windowStart = day(from);
    const windowLogs = state.logs.filter((entry) => entry.date >= windowStart);

    // 1. Best time of day (only sessions with a start hour recorded by the timer)
    const timed = state.logs.filter(
      (entry) => Number.isInteger(entry.h) && entry.h >= 0 && entry.h < 24
    );
    const buckets = BUCKETS.map(([name, rangeLabel, icon]) => ({
      n: name,
      r: rangeLabel,
      ic: icon,
      m: 0,
    }));
    timed.forEach((entry) => {
      buckets[bucketOfHour(entry.h)].m += entry.min;
    });
    const totalTimed = buckets.reduce((sum, b) => sum + b.m, 0);
    const topBucket = buckets.reduce((best, b) => (b.m > best.m ? b : best), buckets[0]);

    const todHtml =
      timed.length >= 3 && totalTimed > 0
        ? `<div class="sg-panel-body">
            <p class="ins-lead">You study most in the <b>${topBucket.n.toLowerCase()}</b>: ${Math.round(
            (topBucket.m / totalTimed) * 100
          )}% of your timed minutes.</p>
            <div class="study-mix">${buckets
              .map(
                (b) =>
                  `<div><div class="study-mix-h"><span><i class="fa-solid fa-${b.ic}" aria-hidden="true"></i> ${
                    b.n
                  } <small class="sg-small">${b.r}</small></span><span class="sg-mono">${dur(
                    b.m
                  )}</span></div>${bar((b.m / totalTimed) * 100, b === topBucket ? 'ok' : '')}</div>`
              )
              .join('')}</div>
            <p class="sg-small" style="margin:0">Based on ${
              timed.length
            } timed sessions. Sessions without a start time, such as manual or extension entries, are left out.</p>
          </div>`
        : empty('fa-clock', 'Run the study timer for a few sessions to find your best time of day.');

    // 2. Average per weekday over last 12 weeks (84 days = 12 occurrences of each weekday)
    const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
    windowLogs.forEach((entry) => {
      const d = new Date(entry.date + 'T00:00:00');
      if (!isNaN(d)) weekdayTotals[d.getDay()] += entry.min;
    });
    const avgDays = [1, 2, 3, 4, 5, 6, 0].map((idx) => ({
      s: WEEKDAYS[idx][0],
      f: WEEKDAYS[idx][1],
      m: Math.round(weekdayTotals[idx] / 12),
    }));
    const avgMax = Math.max(30, ...avgDays.map((item) => item.m));
    const bestDay = avgDays.reduce((best, item) => (item.m > best.m ? item : best), avgDays[0]);

    const weekdayHtml =
      bestDay.m > 0
        ? `<div class="sg-panel-body">
            <p class="ins-lead">Your strongest day is <b>${bestDay.f}</b>, with <b>${dur(
            bestDay.m
          )}</b> on average.</p>
            <div class="sg-week hub-chart" style="grid-template-columns:repeat(7,minmax(0,1fr))" role="img" aria-label="Average minutes per weekday: ${avgDays
              .map((item) => item.f + ' ' + item.m)
              .join(', ')}">${avgDays
              .map(
                (item) =>
                  `<div class="sg-day${item === bestDay ? ' today' : ''}"><i style="--h:${Math.round(
                    (item.m / avgMax) * 100
                  )}%" title="${item.f}: ${dur(item.m)} on average"></i><span>${item.s}</span></div>`
              )
              .join('')}</div>
            <p class="sg-small" style="margin:0">Average per day over the last 12 weeks, counting days with no study as zero.</p>
          </div>`
        : empty('fa-calendar-week', 'Log some study time and your weekday pattern appears here.');

    // 3. 12-week trend (most recent 4 weeks vs previous 4 weeks)
    const series = seriesData(state, '12w');
    const recent4 = series.slice(8).reduce((sum, item) => sum + item.m, 0);
    const prev4 = series.slice(4, 8).reduce((sum, item) => sum + item.m, 0);
    const all12 = series.reduce((sum, item) => sum + item.m, 0);
    const max12 = Math.max(300, ...series.map((item) => item.m));
    const changePct = prev4 ? Math.round(((recent4 - prev4) / prev4) * 100) : null;

    const trendNote = !all12
      ? ''
      : !prev4
      ? recent4
        ? 'You started logging in the last 4 weeks.'
        : ''
      : Math.abs(changePct) < 5
      ? 'Steady compared with the 4 weeks before.'
      : changePct > 0
      ? `Up ${changePct}% on the 4 weeks before.`
      : `Down ${Math.abs(changePct)}% on the 4 weeks before.`;

    const trendHtml = all12
      ? `<div class="sg-panel-body">
          <p class="ins-lead">Last 4 weeks: <b>${hrs(recent4)} h</b>. ${trendNote}</p>
          <div class="sg-week hub-chart dense" style="grid-template-columns:repeat(12,minmax(0,1fr))" role="img" aria-label="Hours per week for the last 12 weeks: ${series
            .map((item) => item.d + ' ' + hrs(item.m))
            .join(', ')}">${series
            .map(
              (item, idx) =>
                `<div class="sg-day${item.today ? ' today' : ''}"><i style="--h:${Math.round(
                  (item.m / max12) * 100
                )}%" title="Week of ${item.d}: ${hrs(item.m)} h"></i><span>${
                  idx % 2 ? '&nbsp;' : item.d
                }</span></div>`
            )
            .join('')}</div>
          <p class="sg-small" style="margin:0">Average ${hrs(
            all12 / 12
          )} h per week. Each bar is one week, starting on the date shown.</p>
        </div>`
      : empty('fa-chart-line', 'Your 12-week trend appears after your first logged session.');

    return `<section class="ins" aria-labelledby="institle">
      <div class="ins-head">
        <h2 class="sg-h2" id="institle">Insights</h2>
        <p class="sg-small">Patterns from your last 12 weeks of study.</p>
      </div>
      <div class="ins-grid">
        ${panel('insd', 'Best time of day', todHtml)}
        ${panel('insw', 'Average per weekday', weekdayHtml)}
        ${panel('inst', '12-week trend', trendHtml)}
      </div>
    </section>`;
  }

  GH.renderInsights = renderInsights;
})(window);
