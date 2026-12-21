/* Admin page: members of Growth Hub, shown only to the administrator account.
   Loaded after path.js. It reuses S, HUB, page, render, panel, empty, bar, esc and say from the other files.

   Who is the administrator: the VERIFIED email in HUB_ADMIN_EMAIL (web/config/firebase-config.js).
   Hiding this page is only a convenience. Real protection is database.rules.json: only that verified email
   can read the `profiles` node, and every member can write only their own `profiles/<uid>` card.

   Each signed-in member keeps a small summary card at profiles/<uid> (name, email, last seen, study hours,
   path progress). cloud.js writes it through window.hubMemberCard(). No study notes, tasks or photos are in it. */

const adminEmail = () =>
  String(window.HUB_ADMIN_EMAIL || '')
    .trim()
    .toLowerCase();
function isAdmin() {
  const A = window.HUBACCT || {},
    e = adminEmail();
  return !!(e && HUB && !HUB.local && A.verified === true && String(A.email || '').toLowerCase() === e);
}
window.hubIsAdmin = isAdmin;

/* ---- the summary card each member writes about themselves ---- */
window.hubMemberCard = function () {
  const em = String((HUB && HUB.email) || '').toLowerCase();
  const steps = (S.paths || []).flatMap(p => p.phases.flatMap(h => h.items));
  const created = Date.parse((HUB && HUB.created) || '');
  const card = {
    name: (uname() || em.split('@')[0] || 'Member').slice(0, 60),
    email: em,
    lastSeen: Date.now(),
    hours: Math.round((S.logs.reduce((a, l) => a + (+l.min || 0), 0) / 60) * 10) / 10,
    sessions: S.logs.length,
    done: steps.filter(i => i.st === 'done').length,
    total: steps.length,
    streak: streak()
  };
  if (created) card.createdAt = created;
  return card;
};

/* ---- state ---- */
const AD = { st: 'idle', rows: [], q: '', sort: 'seen', at: 0 };
const AD_SORT = [
  ['seen', 'Last active'],
  ['name', 'Name'],
  ['hours', 'Study hours'],
  ['joined', 'Newest']
];

const adNum = v => (typeof v === 'number' && isFinite(v) ? v : 0);
const adRow = (uid, v) => {
  v = v && typeof v === 'object' ? v : {};
  return {
    uid,
    name: String(v.name || '').slice(0, 60),
    email: String(v.email || '').slice(0, 120),
    createdAt: adNum(v.createdAt),
    lastSeen: adNum(v.lastSeen),
    hours: adNum(v.hours),
    sessions: adNum(v.sessions),
    done: adNum(v.done),
    total: adNum(v.total),
    streak: adNum(v.streak)
  };
};
const adDay = ms =>
  ms ? new Date(ms).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown';
function adAgo(ms) {
  if (!ms) return 'Never';
  const m = Math.round((Date.now() - ms) / 6e4);
  if (m < 2) return 'Just now';
  if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60);
  if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : d < 30 ? d + ' days ago' : adDay(ms);
}
const adIsAdminRow = r => !!adminEmail() && r.email.toLowerCase() === adminEmail();
const adIni = r => {
  const w = (r.name || r.email.split('@')[0] || '?').trim().split(/\s+/).filter(Boolean);
  return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};

function adList() {
  const q = AD.q.trim().toLowerCase();
  const rows = AD.rows.filter(r => !q || (r.name + ' ' + r.email).toLowerCase().includes(q));
  const by = {
    seen: (a, b) => b.lastSeen - a.lastSeen,
    name: (a, b) => (a.name || a.email).localeCompare(b.name || b.email),
    hours: (a, b) => b.hours - a.hours,
    joined: (a, b) => b.createdAt - a.createdAt
  }[AD.sort];
  return rows.sort(by || (() => 0));
}

function adRowsHtml(list) {
  if (!list.length)
    return `<tr><td colspan="5">${empty('fa-users', AD.rows.length ? 'No member matches this search.' : 'No members have a profile card yet. A card appears the next time a member opens Growth Hub.')}</td></tr>`;
  return list
    .map(r => {
      const pct = r.total ? Math.round((r.done / r.total) * 100) : 0;
      return `<tr><th scope="row"><div class="adm-who"><span class="hub-avatar sm" aria-hidden="true">${esc(adIni(r))}</span><span class="adm-who-t"><strong>${esc(r.name || 'No name')}</strong><small>${esc(r.email)}</small></span></div></th>
      <td>${adIsAdminRow(r) ? '<span class="sg-badge accent">Administrator</span>' : '<span class="sg-badge plain">Member</span>'}</td>
      <td class="num">${lpFmtH(r.hours)} h</td>
      <td><div class="adm-prog"><span class="sg-small">${r.done} of ${r.total} steps</span>${bar(pct, pct === 100 ? 'ok' : '')}</div></td>
      <td><span title="Joined ${esc(adDay(r.createdAt))}">${adAgo(r.lastSeen)}</span></td></tr>`;
    })
    .join('');
}

const adMetric = (ic, label, val, unit, foot) =>
  `<div class="sg-metric"><div class="sg-metric-head"><span class="sg-icon-chip"><i class="fa-solid fa-${ic}" aria-hidden="true"></i></span><span class="sg-stat-label">${label}</span></div><div class="sg-metric-value"><b>${val}</b>${unit ? `<span>${unit}</span>` : ''}</div><span class="sg-stat-foot">${foot}</span></div>`;

const AD_RULES = () => `"profiles": {
  ".read": "auth != null && auth.token.email_verified === true && auth.token.email.toLowerCase() === '${adminEmail()}'",
  "$uid": {
    ".read": "auth != null && auth.uid === $uid",
    ".write": "auth != null && auth.uid === $uid && auth.token.email_verified === true",
    ".validate": "newData.hasChildren(['name', 'email'])",
    "name": { ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 60" },
    "email": { ".validate": "newData.isString() && newData.val().toLowerCase() === auth.token.email.toLowerCase()" },
    "createdAt": { ".validate": "newData.isNumber() && (!data.exists() || data.val() === newData.val())" },
    "lastSeen": { ".validate": "newData.isNumber()" },
    "hours": { ".validate": "newData.isNumber()" },
    "sessions": { ".validate": "newData.isNumber()" },
    "done": { ".validate": "newData.isNumber()" },
    "total": { ".validate": "newData.isNumber()" },
    "streak": { ".validate": "newData.isNumber()" },
    "$other": { ".validate": false }
  }
}`;

function adminView() {
  if (!isAdmin())
    return `<div class="sg-page-head"><div><h1 class="sg-h1">Admin</h1></div></div>${empty('fa-lock', 'This page is only for the administrator account.')}`;
  if (page === 'admin' && AD.st === 'idle') setTimeout(adLoad, 0);
  const all = AD.rows,
    week = Date.now() - 7 * 864e5;
  const list = adList();
  const stats = `<div class="sg-stats is-even cols-4">
    ${adMetric('users', 'Members', all.length, '', AD.st === 'ok' ? 'With a profile card' : 'Not loaded yet')}
    ${adMetric('user-clock', 'Active this week', all.filter(r => r.lastSeen >= week).length, 'of ' + all.length, 'Opened the app in 7 days')}
    ${adMetric('stopwatch', 'Study time', lpFmtH(all.reduce((a, r) => a + r.hours, 0)), 'h', all.reduce((a, r) => a + r.sessions, 0) + ' sessions in total')}
    ${adMetric(
      'route',
      'Steps done',
      all.reduce((a, r) => a + r.done, 0),
      'of ' + all.reduce((a, r) => a + r.total, 0),
      'On learning paths'
    )}</div>`;
  let state = '';
  if (AD.st === 'loading')
    state =
      '<div class="sg-note"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Loading members...</div>';
  else if (AD.st === 'denied')
    state = `<div class="sg-note warn" role="alert"><i class="fa-solid fa-lock" aria-hidden="true"></i><div>Firebase did not let this account read the member list. Publish the updated database rules (see Database rules below), then press Refresh.</div></div>`;
  else if (AD.st === 'error')
    state = `<div class="sg-note danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i><div>Could not load members. Check your connection and press Refresh.</div></div>`;
  const tool = `<div class="adm-tool"><input class="sg-input" type="search" id="ad-q" data-ad="q" value="${esc(AD.q)}" placeholder="Search by name or email" aria-label="Search members" autocomplete="off">
    <div class="sg-select sm"><select data-ad="sort" aria-label="Sort members">${lpOpts(AD_SORT, AD.sort)}</select></div>
    <span class="sg-small" id="ad-count" role="status">${list.length} of ${all.length}</span></div>`;
  const table = `<div class="adm-wrap"><table class="adm-table"><thead><tr><th scope="col">Member</th><th scope="col">Role</th><th scope="col" class="num">Study</th><th scope="col">Path progress</th><th scope="col">Last active</th></tr></thead><tbody id="ad-rows">${adRowsHtml(list)}</tbody></table></div>`;
  return `<div class="sg-page-head adm-head"><div><h1 class="sg-h1">Admin</h1><p class="sg-sub">See who uses Growth Hub and how they are doing. Only the administrator account sees this page.</p></div>
    <div class="lp-actions"><button type="button" class="sg-btn" data-a="ad-csv"${all.length ? '' : ' disabled'}><i class="fa-solid fa-file-csv" aria-hidden="true"></i> Export CSV</button>
    <button type="button" class="sg-btn primary" data-a="ad-load"${AD.st === 'loading' ? ' disabled' : ''}><i class="fa-solid fa-rotate" aria-hidden="true"></i> Refresh</button></div></div>
    <div class="sg-note"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><div>This page is hidden from other people, but hiding is not security. The database rules decide who can read member data, and only <strong>${esc(adminEmail())}</strong> (verified) can read the list below.</div></div>
    ${state}${stats}
    ${panel('ad-mem', 'Members', `<div class="sg-panel-body">${tool}${table}${AD.at ? `<p class="sg-small adm-at">Updated ${adAgo(AD.at).toLowerCase()}. Each member's card refreshes when they open the app.</p>` : ''}</div>`)}
    ${panel('ad-rules', 'Database rules', `<div class="sg-panel-body"><p class="sg-sub adm-lead">Member cards need these rules in Firebase (Realtime Database, Rules). They are already in <code>database.rules.json</code>: paste that file and press Publish.</p><pre class="adm-code" tabindex="0" aria-label="Rules for the profiles node"><code>${esc(AD_RULES())}</code></pre><div><button type="button" class="sg-btn sm" data-a="ad-copy"><i class="fa-solid fa-copy" aria-hidden="true"></i> Copy rules</button></div></div>`)}`;
}
VIEWS.admin = adminView;
TITLES.admin = 'Admin';

/* ---- loading the member list (one read, no live listener) ---- */
function adLoad() {
  const db = window.HUBFB && window.HUBFB.db;
  if (!db || !isAdmin()) {
    AD.st = 'error';
    return render();
  }
  AD.st = 'loading';
  render();
  db.ref('profiles')
    .once('value')
    .then(snap => {
      const v = snap.val() || {};
      AD.rows = Object.keys(v).map(k => adRow(k, v[k]));
      AD.st = 'ok';
      AD.at = Date.now();
    })
    .catch(e => {
      AD.st = e && /permission/i.test(String(e.code || e.message)) ? 'denied' : 'error';
    })
    .then(() => {
      if (page === 'admin') render();
    });
}
window.hubAdminLoad = adLoad;

/* ---- the sidebar item and the account menu follow the role ---- */
window.hubAdminNav = function () {
  const on = isAdmin();
  document.querySelectorAll('[data-i="admin"][data-a="nav"]').forEach(b => {
    b.hidden = !on;
  });
  if (!on && page === 'admin') {
    page = 'dash';
    document.querySelectorAll('.page').forEach(el => el.classList.toggle('on', el.id === page));
    const t = document.getElementById('pagetitle');
    if (t) t.textContent = TITLES[page];
    syncNav();
  }
};

/* ---- actions ---- */
function adCsv() {
  const cell = v => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; /* a spreadsheet must not run a member's name as a formula */
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const head = [
    'Name',
    'Email',
    'Role',
    'Study hours',
    'Sessions',
    'Steps done',
    'Steps total',
    'Streak',
    'Joined',
    'Last active'
  ];
  const lines = adList().map(r =>
    [
      r.name,
      r.email,
      adIsAdminRow(r) ? 'Administrator' : 'Member',
      r.hours,
      r.sessions,
      r.done,
      r.total,
      r.streak,
      r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : '',
      r.lastSeen ? new Date(r.lastSeen).toISOString() : ''
    ]
      .map(cell)
      .join(',')
  );
  const blob = new Blob(['\ufeff' + [head.map(cell).join(',')].concat(lines).join('\r\n')], {
    type: 'text/csv;charset=utf-8'
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'growth-hub-members-' + day() + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say(
    'ok',
    'Members exported',
    lines.length + ' ' + (lines.length === 1 ? 'member' : 'members') + ' saved as a CSV file.'
  );
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a^="ad-"]');
  if (!b || !S || !isAdmin()) return;
  const a = b.dataset.a;
  if (a === 'ad-load') adLoad();
  else if (a === 'ad-csv') adCsv();
  else if (a === 'ad-copy') {
    const done = () =>
      say('ok', 'Rules copied', 'Paste them into the Firebase console, Realtime Database, Rules.');
    const fail = () => say('warn', 'Could not copy', 'Select the text and copy it yourself.');
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(AD_RULES()).then(done, fail);
    else fail();
  }
});
/* search and sort only redraw the table, so the search box keeps focus while you type */
function adRedraw() {
  const list = adList(),
    rows = document.getElementById('ad-rows'),
    n = document.getElementById('ad-count');
  if (rows) rows.innerHTML = adRowsHtml(list);
  if (n) n.textContent = list.length + ' of ' + AD.rows.length;
}
document.addEventListener('input', e => {
  if (e.target.dataset && e.target.dataset.ad === 'q') {
    AD.q = e.target.value.slice(0, 80);
    adRedraw();
  }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.ad === 'sort' && AD_SORT.some(s => s[0] === e.target.value)) {
    AD.sort = e.target.value;
    adRedraw();
  }
});
