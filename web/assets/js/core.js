/* Growth Hub — core constants, helpers, state persistence, data validation, and exports. */
(function (global) {
  'use strict';

  const LEGACY_KEY = 'growthHubV1';
  const PAGE_IDS = ['dash', 'study', 'roadmap', 'profile', 'settings'];
  const TITLES = {
    dash: 'Dashboard',
    study: 'Study',
    roadmap: 'Roadmap',
    profile: 'Profile',
    settings: 'Settings',
  };
  const RANGES = {
    '7d': ['7d', 'Last 7 days'],
    '4w': ['4w', 'Last 4 weeks'],
    '12w': ['12w', 'Last 12 weeks'],
  };
  const QUOTES = [
    'Small steps every day beat big steps once a month.',
    'You do not need to be perfect. You need to show up.',
    'One lab today is one skill tomorrow.',
    'Slow progress is still progress.',
    'Learn it, practice it, write it down.',
    "Your future SOC job is built by today's study.",
    'Be patient with your English. It grows every day.',
  ];
  const SOURCES = [
    'TryHackMe',
    'Hack The Box',
    'LetsDefend',
    'Cisco NetAcad',
    'YouTube',
    'English practice',
    'Other',
  ];
  const SRC_ICON = {
    TryHackMe: 'laptop-code',
    'Hack The Box': 'cube',
    LetsDefend: 'shield-halved',
    'Cisco NetAcad': 'network-wired',
    YouTube: 'play',
    'English practice': 'language',
    Other: 'ellipsis',
  };
  const ROLES = [
    'SOC Analyst (Tier 1)',
    'SOC Analyst (Tier 2)',
    'Network Administrator',
    'Network Engineer',
    'Security Analyst',
    'Penetration Tester',
    'Other',
  ];
  const GOALS = [5, 10, 15, 20, 25, 30];
  const CLOSE_ICON = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';

  const $ = (selector) => document.querySelector(selector);
  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
    );
  const day = (dateObj) => {
    const d = dateObj || new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  };
  const hrs = (minutes) => (minutes / 60).toFixed(1);
  const dur = (minutes) =>
    minutes >= 60
      ? Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '')
      : minutes + ' min';
  const toArray = (value) => (Array.isArray(value) ? value : value ? Object.values(value) : []);
  const clampNum = (value, min, max, fallback) => {
    const parsed = +value;
    return parsed >= min && parsed <= max ? parsed : fallback;
  };
  const clampStr = (value, maxLen) => String(value == null ? '' : value).slice(0, maxLen);

  const emptyProfile = () => ({
    name: '',
    headline: '',
    role: '',
    location: '',
    bio: '',
    target: '',
    photo: '',
  });

  const blankState = () => ({
    goal: 10,
    weekMode: 'rolling',
    profile: emptyProfile(),
    quote: '',
    one: {},
    tasks: [],
    logs: [],
    roadmaps: [],
    activeRoadmapId: '',
  });

  const bar = (percent, variant) =>
    `<div class="sg-meter ${variant || ''}" role="presentation"><span style="--value:${Math.max(
      0,
      Math.min(100, percent || 0)
    )}%"></span></div>`;

  const empty = (icon, text) =>
    `<div class="sg-empty sm"><i class="fa-solid ${icon}" aria-hidden="true"></i>${text}</div>`;

  const panel = (id, title, body, headerExtra) =>
    `<section class="sg-panel" aria-labelledby="${id}"><div class="sg-panel-head"><h2 id="${id}">${title}</h2>${
      headerExtra || ''
    }</div>${body}</section>`;

  function dayLabel(dateKey) {
    const todayKey = day();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (dateKey === todayKey) return 'Today';
    if (dateKey === day(yesterday)) return 'Yesterday';
    const d = new Date(dateKey + 'T00:00:00');
    return isNaN(d)
      ? dateKey
      : d.toLocaleDateString('en', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
        });
  }

  function cleanProfile(raw) {
    const out = emptyProfile();
    if (!raw || typeof raw !== 'object') return out;
    out.name = clampStr(raw.name, 60).trim();
    out.headline = clampStr(raw.headline, 80).trim();
    out.role = ROLES.includes(raw.role) ? raw.role : '';
    out.location = clampStr(raw.location, 80).trim();
    out.bio = clampStr(raw.bio, 280).trim();
    out.target = /^\d{4}-\d{2}-\d{2}$/.test(raw.target) ? raw.target : '';
    out.photo =
      typeof raw.photo === 'string' &&
      raw.photo.length < 60000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(raw.photo)
        ? raw.photo
        : '';
    return out;
  }

  function cleanBackup(raw, currentProfile) {
    const data = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (!['logs', 'tasks', 'goal', 'one'].some((key) => key in data)) return null;

    const arrSlice = (value) => (Array.isArray(value) ? value.slice(0, 5000) : []);
    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    const out = blankState();

    out.goal = clampNum(data.goal, 1, 100, 10);
    out.weekMode = data.weekMode === 'calendar' ? 'calendar' : 'rolling';
    out.quote = clampStr(data.quote, 140);
    out.profile = cleanProfile(data.profile || currentProfile);
    out.logs = arrSlice(data.logs)
      .filter((entry) => entry && dateRe.test(entry.date) && clampNum(entry.min, 1, 1440, 0))
      .map((entry) => {
        const clean = {
          date: entry.date,
          src: clampStr(entry.src, 40) || 'Other',
          min: Math.round(+entry.min),
          note: clampStr(entry.note, 200),
        };
        if (entry.id) {
          clean.id = clampStr(entry.id, 100);
          clean.auto = 1;
        }
        if (entry.h != null && entry.h !== '' && clampNum(entry.h, 0, 23, -1) >= 0) {
          clean.h = Math.floor(+entry.h);
        }
        return clean;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));

    out.tasks = arrSlice(data.tasks)
      .filter((task) => task && task.t)
      .map((task) => ({ t: clampStr(task.t, 200), done: !!task.done }));

    out.one = {};
    if (data.one && typeof data.one === 'object') {
      Object.keys(data.one)
        .slice(0, 400)
        .forEach((key) => {
          const item = data.one[key];
          if (dateRe.test(key) && item && item.t) {
            out.one[key] = { t: clampStr(item.t, 200), done: !!item.done };
          }
        });
    }

    out.skip = arrSlice(data.skip).map((item) => clampStr(item, 100));
    out.roadmaps = Array.isArray(data.roadmaps) && global.GH && global.GH.roadmap
      ? data.roadmaps.slice(0, 20).map((r) => global.GH.roadmap.cleanRoadmap(r)).filter(Boolean)
      : [];
    out.activeRoadmapId = clampStr(data.activeRoadmapId, 60);
    return out;
  }

  function toDb(state) {
    return JSON.parse(JSON.stringify({ ...state, v: 1 }));
  }

  function fromDb(data) {
    if (!data) return blankState();
    const result = {
      goal: clampNum(data.goal, 1, 100, 10),
      weekMode: data.weekMode === 'calendar' ? 'calendar' : 'rolling',
      profile: cleanProfile(data.profile),
      quote: typeof data.quote === 'string' ? data.quote : '',
      one: data.one || {},
      tasks: toArray(data.tasks),
      logs: toArray(data.logs),
      skip: toArray(data.skip),
      roadmaps: toArray(data.roadmaps).map((r) => (r ? { ...r, phases: toArray(r.phases).map((p) => (p ? { ...p, steps: toArray(p.steps) } : p)) } : r)),
      activeRoadmapId: typeof data.activeRoadmapId === 'string' ? data.activeRoadmapId : '',
    };
    if (data.sync) result.sync = data.sync;
    return result;
  }

  function loadState(storageKey) {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey));
      if (parsed) {
        const merged = Object.assign(blankState(), parsed);
        delete merged.cv;
        delete merged.apps;
        delete merged.certs;
        merged.weekMode = parsed.weekMode === 'calendar' ? 'calendar' : 'rolling';
        merged.profile = cleanProfile(parsed.profile);
        return merged;
      }
    } catch (_) {}
    return blankState();
  }

  function downloadFile(filename, content, mimeType) {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function csvCell(value) {
    const text = String(value == null ? '' : value);
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function exportSessionsCsv(state) {
    const header = ['Date', 'Source', 'Minutes', 'Hours', 'Start Hour', 'Origin', 'Notes'];
    const rows = state.logs.map((entry) => [
      entry.date,
      entry.src,
      entry.min,
      (entry.min / 60).toFixed(2),
      Number.isInteger(entry.h) ? entry.h : '',
      entry.auto ? 'Tracker' : 'Manual',
      entry.note || '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    downloadFile('growth-hub-sessions-' + day() + '.csv', csv, 'text/csv;charset=utf-8');
  }

  function exportWeeklyMarkdown(state) {
    const days = weekData(state);
    const totalMin = days.reduce((sum, item) => sum + item.m, 0);
    const goalMin = state.goal * 60;
    const pct = goalMin ? Math.round((totalMin / goalMin) * 100) : 0;
    const modeLabel = state.weekMode === 'calendar' ? 'Mon–Sun' : 'Rolling 7 days';
    const validKeys = new Set(days.map((item) => item.k));
    const weekLogs = state.logs.filter((entry) => validKeys.has(entry.date));

    const bySource = {};
    weekLogs.forEach((entry) => {
      bySource[entry.src] = (bySource[entry.src] || 0) + entry.min;
    });
    const sourceLines = Object.entries(bySource)
      .sort((a, b) => b[1] - a[1])
      .map(([src, min]) => `- **${src}:** ${dur(min)} (${Math.round((min / Math.max(1, totalMin)) * 100)}%)`);

    const dailyLines = days.map((item) => `- ${item.d} (${item.k}): ${dur(item.m)}`);
    const noteLines = weekLogs
      .filter((entry) => entry.note)
      .map((entry) => `- **${entry.date} · ${entry.src}** (${dur(entry.min)}): ${entry.note}`);

    const lines = [
      `# Growth Hub — Weekly Study Summary`,
      ``,
      `- **Generated:** ${day()}`,
      `- **Window:** ${modeLabel} (${days[0].k} to ${days[days.length - 1].k})`,
      `- **Total time:** ${hrs(totalMin)} h of ${state.goal} h goal (${pct}%)`,
      `- **Current streak:** ${calcStreak(state)} ${calcStreak(state) === 1 ? 'day' : 'days'} (best: ${calcBestStreak(state)} ${calcBestStreak(state) === 1 ? 'day' : 'days'})`,
      ``,
      `## Daily Breakdown`,
      ...dailyLines,
      ``,
      `## Time by Source`,
      ...(sourceLines.length ? sourceLines : ['- No sessions logged this week.']),
      ``,
      `## Session Notes`,
      ...(noteLines.length ? noteLines : ['- No notes recorded this week.']),
      ``,
    ];
    downloadFile('growth-hub-weekly-' + day() + '.md', lines.join('\n'), 'text/markdown;charset=utf-8');
  }

  function weekData(state) {
    const mode = state.weekMode === 'calendar' ? 'calendar' : 'rolling';
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const start = new Date(today);
    start.setDate(today.getDate() - (mode === 'calendar' ? (today.getDay() + 6) % 7 : 6));
    const todayKey = day(today);

    const out = [];
    for (let i = 0; i < 7; i++) {
      const current = new Date(start);
      current.setDate(start.getDate() + i);
      const dateKey = day(current);
      const future = current > today && dateKey !== todayKey;
      const minutes = future
        ? 0
        : state.logs
            .filter((entry) => entry.date === dateKey)
            .reduce((sum, entry) => sum + entry.min, 0);
      out.push({
        k: dateKey,
        d: current.toLocaleDateString('en', { weekday: 'short' }),
        m: minutes,
        today: dateKey === todayKey,
        future,
      });
    }
    return out;
  }

  function seriesData(state, rangeKey) {
    if (rangeKey === '7d') return weekData(state);
    const weeks = rangeKey === '4w' ? 4 : 12;
    const out = [];
    for (let bucket = weeks - 1; bucket >= 0; bucket--) {
      const end = new Date();
      end.setDate(end.getDate() - bucket * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const startKey = day(start);
      const endKey = day(end);
      const minutes = state.logs
        .filter((entry) => entry.date >= startKey && entry.date <= endKey)
        .reduce((sum, entry) => sum + entry.min, 0);
      out.push({
        d: start.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        m: minutes,
        today: bucket === 0,
      });
    }
    return out;
  }

  function activeDatesSet(state) {
    const dates = new Set(state.logs.map((entry) => entry.date));
    for (const dateKey in state.one) {
      if (state.one[dateKey].done) dates.add(dateKey);
    }
    return dates;
  }

  function calcStreak(state) {
    const dates = activeDatesSet(state);
    let count = 0;
    const cursor = new Date();
    if (!dates.has(day(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (dates.has(day(cursor))) {
      count++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }

  function calcBestStreak(state) {
    const dates = [...activeDatesSet(state)].sort();
    let best = 0;
    let run = 0;
    let prev = null;
    for (const dateKey of dates) {
      const isConsecutive =
        prev &&
        Math.round(
          (new Date(dateKey + 'T00:00:00') - new Date(prev + 'T00:00:00')) / 86400000
        ) === 1;
      run = isConsecutive ? run + 1 : 1;
      if (run > best) best = run;
      prev = dateKey;
    }
    return best;
  }

  function calcBestWeek(state) {
    const totals = {};
    state.logs.forEach((entry) => {
      const d = new Date(entry.date + 'T00:00:00');
      if (isNaN(d)) return;
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const key = day(d);
      totals[key] = (totals[key] || 0) + entry.min;
    });
    let bestKey = null;
    for (const key in totals) {
      if (!bestKey || totals[key] > totals[bestKey]) bestKey = key;
    }
    return bestKey ? { start: bestKey, min: totals[bestKey] } : null;
  }

  function mottoText(state) {
    return (
      (state.quote && state.quote.trim()) || QUOTES[new Date().getDate() % QUOTES.length]
    );
  }

  function say(type, title, message, extra) {
    const payload = Object.assign({ type, title, message }, extra || {});
    if (global.SGS) {
      global.SGS.toast(payload);
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => global.SGS && global.SGS.toast(payload),
        { once: true }
      );
    }
  }

  function ask(options) {
    return global.SGS
      ? global.SGS.confirm(options)
      : Promise.resolve(global.confirm((options.title || '') + '\n' + (options.message || '')));
  }

  // Shared mutable application state used across modular classic scripts.
  global.GH = {
    LEGACY_KEY,
    PAGE_IDS,
    TITLES,
    RANGES,
    QUOTES,
    SOURCES,
    SRC_ICON,
    ROLES,
    GOALS,
    CLOSE_ICON,
    $,
    esc,
    day,
    hrs,
    dur,
    toArray,
    clampNum,
    clampStr,
    emptyProfile,
    blankState,
    bar,
    empty,
    panel,
    dayLabel,
    cleanProfile,
    cleanBackup,
    toDb,
    fromDb,
    loadState,
    downloadFile,
    exportSessionsCsv,
    exportWeeklyMarkdown,
    weekData,
    seriesData,
    calcStreak,
    calcBestStreak,
    calcBestWeek,
    mottoText,
    say,
    ask,
    // Runtime state populated by app.js
    key: LEGACY_KEY,
    state: null,
    page: 'dash',
    hub: null,
    draft: null,
    editIdx: null,
    range: '7d',
    fSrc: 'all',
    fQ: '',
    histN: 14,
    syncTitleUntil: 0,
    save() {
      try {
        localStorage.setItem(this.key, JSON.stringify(this.state));
      } catch (_) {}
      if (global.hubPush) global.hubPush(toDb(this.state));
    },
    undoOf(snapshot) {
      return {
        label: 'Undo',
        onClick: () => {
          try {
            this.state = JSON.parse(snapshot);
            this.save();
            global.GH.render();
            say('info', 'Restored', 'Your change was undone.', { key: 'undo' });
          } catch (_) {}
        },
      };
    },
  };
})(window);
