/* Learning Path: build, edit and follow your own roadmap.
   Loaded after script.js. It reuses S, save, render, say, ask, undoOf, panel, empty, bar, esc and day from there.
   Data (inside S):  paths = [{ id, name, desc, target, phases: [{ id, name, items: [{ id, t, kind, st, h, url, note }] }] }]
                     pathCur = id of the path that is open */

const LP_ST = { todo: 'To do', doing: 'In progress', done: 'Done' };
const LP_ST_ICON = { todo: 'circle', doing: 'circle-half-stroke', done: 'check' };
const LP_KIND = {
  topic: ['Topic', 'book-open'],
  course: ['Course', 'graduation-cap'],
  lab: ['Lab', 'flask'],
  project: ['Project', 'screwdriver-wrench'],
  practice: ['Practice', 'pen-nib'],
  exam: ['Exam', 'award']
};
const LP_MAX = { paths: 12, phases: 12, items: 60 };

/* ---- ready-made starting points: [title, type, hours, link?] ---- */
const LP_TPL = [
  {
    id: 'foundation',
    icon: 'layer-group',
    name: 'IT foundation',
    desc: 'Computer and OS basics, networking, servers, security basics and scripting. A common base for any IT or digital role.',
    phases: [
      [
        'Computer and OS basics',
        [
          ['How a computer works: CPU, RAM, storage', 'topic', 3],
          ['Windows: settings, users and tools', 'topic', 3],
          ['Linux command line basics', 'lab', 8],
          ['Files, folders and permissions', 'topic', 2],
          ['Set up a virtual machine', 'lab', 3]
        ]
      ],
      [
        'Networking',
        [
          ['OSI and TCP/IP models', 'topic', 4],
          ['IP addresses and subnetting', 'topic', 8],
          ['DNS, DHCP and HTTP', 'topic', 4],
          ['Routers, switches and VLANs', 'topic', 6],
          ['Cisco Networking Academy: networking course', 'course', 20, 'https://www.netacad.com'],
          ['Build a small network in Packet Tracer', 'lab', 5]
        ]
      ],
      [
        'Servers and databases',
        [
          ['Set up a Linux server', 'lab', 6],
          ['Users, services and logs', 'topic', 4],
          ['SQL basics', 'course', 8],
          ['Backup and recovery basics', 'topic', 3]
        ]
      ],
      [
        'Security basics',
        [
          ['CIA triad and common threats', 'topic', 3],
          ['Passwords, MFA and encryption', 'topic', 3],
          ['Firewalls and basic hardening', 'topic', 4],
          ['Introduction to Cybersecurity course', 'course', 15, 'https://www.netacad.com'],
          ['TryHackMe: finish one beginner room', 'lab', 3, 'https://tryhackme.com']
        ]
      ],
      [
        'Scripting',
        [
          ['Python basics', 'course', 12],
          ['Bash scripting basics', 'topic', 6],
          ['Automate one small task', 'project', 5]
        ]
      ],
      [
        'Language and typing',
        [
          ['English words for IT: 10 new words a week', 'practice', 2],
          ['Khmer typing practice', 'practice', 4],
          ['Handwriting Khmer numbers', 'practice', 2]
        ]
      ]
    ]
  },
  {
    id: 'soc',
    icon: 'shield-halved',
    name: 'Cybersecurity: SOC analyst',
    desc: 'From networking and Linux to log analysis, SIEM, hands-on labs, a certification and a lab portfolio.',
    phases: [
      [
        'Foundations',
        [
          ['Networking basics', 'topic', 10],
          ['Linux basics', 'lab', 8],
          ['Windows and Active Directory basics', 'topic', 6]
        ]
      ],
      [
        'Security fundamentals',
        [
          ['Threats, attacks and vulnerabilities', 'topic', 6],
          ['Cryptography basics', 'topic', 4],
          ['Identity and access control', 'topic', 4],
          ['Introduction to Cybersecurity course', 'course', 15, 'https://www.netacad.com']
        ]
      ],
      [
        'Blue team tools',
        [
          ['Read and analyse logs', 'lab', 6],
          ['Wireshark packet analysis', 'lab', 8],
          ['Introduction to SIEM', 'topic', 6],
          ['Endpoint detection basics', 'topic', 4],
          ['Analyse a phishing email', 'lab', 4]
        ]
      ],
      [
        'Hands-on practice',
        [
          ['TryHackMe: SOC Level 1 path', 'course', 40, 'https://tryhackme.com'],
          ['LetsDefend: investigate 10 alerts', 'lab', 15, 'https://letsdefend.io'],
          ['Hack The Box: 3 easy machines', 'lab', 15, 'https://www.hackthebox.com']
        ]
      ],
      [
        'Certification',
        [
          ['Security+ study plan', 'course', 40],
          ['Security+ practice tests', 'practice', 10],
          ['Security+ exam', 'exam', 2]
        ]
      ],
      [
        'Portfolio',
        [
          ['Write up 5 labs', 'project', 10],
          ['Publish a lab journal online', 'project', 4],
          ['Build a home lab', 'project', 10]
        ]
      ]
    ]
  },
  {
    id: 'ccna',
    icon: 'network-wired',
    name: 'Networking: CCNA',
    desc: 'The main CCNA areas in a sensible order, with labs and exam preparation.',
    phases: [
      [
        'Network fundamentals',
        [
          ['Network devices and topologies', 'topic', 5],
          ['IPv4 addressing and subnetting', 'topic', 10],
          ['IPv6 basics', 'topic', 4],
          ['Wireless basics', 'topic', 3]
        ]
      ],
      [
        'Network access',
        [
          ['VLANs and trunking', 'lab', 6],
          ['Spanning tree basics', 'topic', 4],
          ['EtherChannel', 'lab', 3]
        ]
      ],
      [
        'IP connectivity',
        [
          ['Static routing', 'lab', 5],
          ['OSPF single area', 'lab', 8],
          ['First hop redundancy basics', 'topic', 3]
        ]
      ],
      [
        'IP services',
        [
          ['DHCP and DNS', 'lab', 4],
          ['NAT and PAT', 'lab', 5],
          ['NTP, SNMP and syslog', 'topic', 4]
        ]
      ],
      [
        'Security fundamentals',
        [
          ['Access control lists', 'lab', 6],
          ['Port security and DHCP snooping', 'lab', 4],
          ['VPN and wireless security basics', 'topic', 3]
        ]
      ],
      [
        'Automation',
        [
          ['Network automation concepts', 'topic', 3],
          ['REST APIs and JSON', 'topic', 4]
        ]
      ],
      [
        'Exam preparation',
        [
          ['Full practice exam 1', 'practice', 3],
          ['Review weak topics', 'practice', 8],
          ['Full practice exam 2', 'practice', 3],
          ['CCNA exam', 'exam', 2]
        ]
      ]
    ]
  }
];

/* ---- small helpers ---- */
const lpHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const lpId = () => Math.random().toString(36).slice(2, 9);
const lpFmtH = h => String(Math.round((+h || 0) * 10) / 10);
const lpArr = x => (Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : []);
const lpStr = (v, n) => String(v == null ? '' : v).slice(0, n);

function lpUrl(v) {
  v = lpStr(v, 300).trim();
  if (!v) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) ? u.href : '';
  } catch (e) {
    return '';
  }
}

/* Makes any saved or imported data safe and the right shape (Firebase drops empty lists, backups can be edited by hand). */
function lpClean(raw) {
  const seen = new Set();
  const id = v => {
    let k = lpStr(v, 24).replace(/[^\w-]/g, '');
    if (!k || seen.has(k)) k = lpId();
    seen.add(k);
    return k;
  };
  return lpArr(raw)
    .slice(0, LP_MAX.paths)
    .filter(p => p && typeof p === 'object')
    .map(p => ({
      id: id(p.id),
      name: lpStr(p.name, 60).trim() || 'Untitled path',
      desc: lpStr(p.desc, 240),
      target: /^\d{4}-\d{2}-\d{2}$/.test(p.target) ? p.target : '',
      phases: lpArr(p.phases)
        .slice(0, LP_MAX.phases)
        .filter(h => h && typeof h === 'object')
        .map(h => ({
          id: id(h.id),
          name: lpStr(h.name, 60).trim() || 'Phase',
          items: lpArr(h.items)
            .slice(0, LP_MAX.items)
            .filter(i => i && typeof i === 'object')
            .map(i => ({
              id: id(i.id),
              t: lpStr(i.t, 120).trim() || 'Untitled step',
              kind: lpHas(LP_KIND, i.kind) ? i.kind : 'topic',
              st: lpHas(LP_ST, i.st) ? i.st : 'todo',
              h: Math.max(0, Math.min(999, Math.round((+i.h || 0) * 10) / 10)),
              url: lpUrl(i.url),
              note: lpStr(i.note, 500)
            }))
        }))
    }));
}

const lpFromTpl = t => ({
  id: lpId(),
  name: t.name,
  desc: t.desc,
  target: '',
  phases: t.phases.map(([n, its]) => ({
    id: lpId(),
    name: n,
    items: its.map(([x, k, h, u]) => ({
      id: lpId(),
      t: x,
      kind: k,
      st: 'todo',
      h: h || 0,
      url: u || '',
      note: ''
    }))
  }))
});

/* ---- state that is not saved: what is selected, which layout, edit mode ---- */
/* view: 'phase' = one phase at a time (default), 'map' = every phase side by side, 'list' = outline */
const LP = { sel: null, edit: false, view: 'phase', ph: null, fil: 'all', make: false, focus: null };

const lpPaths = () => S.paths || (S.paths = []);
function lpCur() {
  const a = lpPaths();
  return a.find(p => p.id === S.pathCur) || a[0] || null;
}
function lpFind(p, id) {
  for (const h of p.phases) {
    const i = h.items.findIndex(x => x.id === id);
    if (i >= 0) return { h, i, it: h.items[i] };
  }
  return null;
}
/* the phase shown in 'one phase' view: the one picked, else the first unfinished one */
function lpPhase(p) {
  const h =
    p.phases.find(x => x.id === LP.ph) ||
    p.phases.find(x => x.items.some(i => i.st !== 'done')) ||
    p.phases[p.phases.length - 1] ||
    null;
  LP.ph = h ? h.id : null; /* stay on this phase even after its last step is ticked */
  return h;
}
const lpAll = p => p.phases.flatMap(h => h.items.map(i => ({ i, h })));
function lpStats(p) {
  const it = p.phases.flatMap(h => h.items),
    n = it.length;
  const d = it.filter(i => i.st === 'done').length,
    g = it.filter(i => i.st === 'doing').length;
  const sum = a => a.reduce((s, i) => s + (+i.h || 0), 0);
  return {
    n,
    d,
    g,
    pct: n ? Math.round((d / n) * 100) : 0,
    hAll: sum(it),
    hLeft: sum(it.filter(i => i.st !== 'done'))
  };
}
function lpDays(p) {
  if (!p.target) return null;
  return Math.round((new Date(p.target + 'T00:00:00') - new Date(day() + 'T00:00:00')) / 864e5);
}
const lpNext = (p, n) => {
  const all = lpAll(p);
  return all
    .filter(x => x.i.st === 'doing')
    .concat(all.filter(x => x.i.st === 'todo'))
    .slice(0, n);
};
const lpOpts = (list, sel) =>
  list
    .map(([v, l]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`)
    .join('');
const lpDate = s =>
  new Date(s + 'T00:00:00').toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });

/* ---- pieces of the page ---- */
const lpDot = it =>
  `<button type="button" class="lp-dot ${it.st}" data-a="lp-cycle" data-i="${it.id}" aria-label="${esc(it.t)}: ${LP_ST[it.st]}. Change status"></button>`;

function lpCard(it, sel) {
  const k = LP_KIND[it.kind];
  return `<li class="lp-item st-${it.st}">${lpDot(it)}
    <button type="button" class="lp-card${sel ? ' is-sel' : ''}" data-a="lp-selit" data-i="${it.id}" aria-pressed="${sel}">
      <span class="lp-t">${esc(it.t)}</span>
      <span class="lp-m"><span class="lp-k"><i class="fa-solid fa-${k[1]}" aria-hidden="true"></i>${k[0]}</span><span class="lp-hrs">${it.h ? lpFmtH(it.h) + ' h' : ''}</span><span class="lp-lk">${it.url ? '<i class="fa-solid fa-up-right-from-square" aria-hidden="true"></i><span class="sg-sr">Has a link</span>' : ''}</span></span>
    </button></li>`;
}

function lpLane(h, n, cur) {
  const tot = h.items.length,
    done = h.items.filter(i => i.st === 'done').length;
  const pct = tot ? Math.round((done / tot) * 100) : 0,
    fin = tot > 0 && done === tot,
    isCur = !!cur && cur.id === h.id;
  const hh = h.items.reduce((s, i) => s + (+i.h || 0), 0);
  const its = h.items.filter(i => LP.fil === 'all' || i.st === LP.fil);
  const selPh = LP.sel && LP.sel.k === 'phase' && LP.sel.id === h.id;
  const tag = isCur
    ? '<span class="sg-badge accent">You are here</span>'
    : fin
      ? '<span class="sg-badge ok"><i class="fa-solid fa-check" aria-hidden="true"></i> Complete</span>'
      : '';
  return `<li class="lp-lane${fin ? ' is-done' : ''}${isCur ? ' is-cur' : ''}${selPh ? ' is-sel' : ''}" aria-label="Phase ${n + 1}: ${esc(h.name)}">
    <div class="lp-lane-top"><span class="lp-phase">Phase ${n + 1}</span>${tag}
      ${LP.edit ? `<button type="button" class="sg-icon-btn" data-a="lp-selph" data-i="${h.id}" aria-label="Edit phase: ${esc(h.name)}"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>` : ''}</div>
    <div class="lp-lane-h"><h3 class="lp-lane-t">${esc(h.name)}</h3><small>${done} of ${tot} done${hh ? ' · ' + lpFmtH(hh) + ' h' : ''}</small></div>
    ${bar(pct, fin ? 'ok' : '')}
    <ol class="lp-items">${its.map(i => lpCard(i, !!LP.sel && LP.sel.k === 'item' && LP.sel.id === i.id)).join('')}</ol>
    ${its.length ? '' : `<p class="sg-small lp-none">${tot ? 'No steps match this filter.' : 'No steps yet.'}</p>`}
    ${LP.edit ? `<button type="button" class="sg-btn ghost sm lp-add" data-a="lp-additem" data-i="${h.id}"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add step</button>` : ''}
  </li>`;
}

function lpOutline(p, cur) {
  return (
    p.phases
      .map((h, n) => {
        const tot = h.items.length,
          done = h.items.filter(i => i.st === 'done').length;
        const its = h.items.filter(i => LP.fil === 'all' || i.st === LP.fil);
        const rows = its
          .map(i => {
            const k = LP_KIND[i.kind],
              sel = !!LP.sel && LP.sel.k === 'item' && LP.sel.id === i.id;
            return `<div class="sg-row lp-row st-${i.st}">${lpDot(i)}
        <button type="button" class="lp-rowt${sel ? ' is-sel' : ''}" data-a="lp-selit" data-i="${i.id}" aria-pressed="${sel}">${esc(i.t)}</button>
        <span class="sg-badge plain">${k[0]}</span>${i.h ? `<span class="sg-mono sg-row-val">${lpFmtH(i.h)} h</span>` : ''}</div>`;
          })
          .join('');
        return `<section class="lp-ol" aria-label="Phase ${n + 1}: ${esc(h.name)}">
      <div class="lp-ol-h"><span class="lp-num sm" aria-hidden="true">${n + 1}</span><h3 class="lp-lane-t">${esc(h.name)}</h3>
        <span class="sg-small">${done} of ${tot} done</span>${cur && cur.id === h.id ? '<span class="sg-badge accent">You are here</span>' : ''}
        ${LP.edit ? `<button type="button" class="sg-icon-btn" data-a="lp-selph" data-i="${h.id}" aria-label="Edit phase: ${esc(h.name)}"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>` : ''}</div>
      <div class="sg-rows">${rows || `<p class="sg-small lp-none lp-pad">${tot ? 'No steps match this filter.' : 'No steps yet.'}</p>`}</div>
      ${LP.edit ? `<div class="lp-pad"><button type="button" class="sg-btn ghost sm" data-a="lp-additem" data-i="${h.id}"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add step</button></div>` : ''}
    </section>`;
      })
      .join('') +
    (LP.edit
      ? `<div class="lp-pad"><button type="button" class="sg-btn ghost" data-a="lp-addphase"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add phase</button></div>`
      : '')
  );
}

/* one phase at a time: phase tabs on top, the chosen phase below, previous and next at the bottom */
function lpFocus(p, cur) {
  const sh = lpPhase(p),
    n = p.phases.indexOf(sh);
  const tabs = p.phases
    .map((h, k) => {
      const tot = h.items.length,
        d = h.items.filter(i => i.st === 'done').length,
        fin = tot > 0 && d === tot,
        on = h === sh;
      return `<button type="button" class="lp-tab${on ? ' is-on' : ''}${fin ? ' is-done' : ''}${cur && cur.id === h.id ? ' is-cur' : ''}" data-a="lp-ph" data-i="${h.id}" aria-pressed="${on}">
        <span class="lp-tab-n" aria-hidden="true">${fin ? '<i class="fa-solid fa-check"></i>' : k + 1}</span><span class="lp-tab-t">${esc(h.name)}</span><small>${d}/${tot}</small></button>`;
    })
    .join('');
  const add = LP.edit
    ? `<button type="button" class="lp-tab lp-tab-add" data-a="lp-addphase"><i class="fa-solid fa-plus" aria-hidden="true"></i><span class="lp-tab-t">Add phase</span></button>`
    : '';
  const go = (h, dir) =>
    h
      ? `<button type="button" class="sg-btn ghost sm lp-go" data-a="lp-ph" data-i="${h.id}">${dir < 0 ? '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>' : ''}<span><small>${dir < 0 ? 'Previous' : 'Next'}</small>${esc(h.name)}</span>${dir > 0 ? '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>' : ''}</button>`
      : '<span></span>';
  return `<div class="lp-tabs" role="group" aria-label="Phases">${tabs}${add}</div>
    <div class="lp-focus"><ol class="lp-lanes is-focus">${lpLane(sh, n, cur)}</ol>
    <div class="lp-pager">${go(p.phases[n - 1], -1)}${go(p.phases[n + 1], 1)}</div></div>`;
}

function lpCanvas(p) {
  const cur = p.phases.find(h => h.items.some(i => i.st !== 'done'));
  const seg = (name, key, list) =>
    `<div class="sg-seg" role="group" aria-label="${name}">${list.map(([v, l, ic]) => `<button type="button" data-a="lp-${key}" data-i="${v}" aria-pressed="${LP[key === 'fil' ? 'fil' : 'view'] === v}">${ic ? `<i class="fa-solid fa-${ic}" aria-hidden="true"></i> ` : ''}${l}</button>`).join('')}</div>`;
  const ctr = `<div class="lp-ctr">${seg('Show steps', 'fil', [
    ['all', 'All'],
    ['todo', 'To do'],
    ['doing', 'In progress'],
    ['done', 'Done']
  ])}${seg('Layout', 'view', [
    ['phase', 'Phase', 'flag'],
    ['map', 'All phases', 'map'],
    ['list', 'Outline', 'layer-group']
  ])}</div>`;
  let body;
  if (!p.phases.length && !LP.edit) {
    body = `<div class="sg-panel-body">${empty('fa-route', 'This path has no phases yet. Press Edit roadmap to add the first one.')}</div>`;
  } else if (LP.view === 'list') {
    body = lpOutline(p, cur);
  } else if (LP.view === 'phase' && p.phases.length) {
    body = lpFocus(p, cur);
  } else {
    const lanes =
      p.phases.map((h, n) => lpLane(h, n, cur)).join('') +
      (LP.edit
        ? `<li class="lp-lane lp-lane-new"><button type="button" class="lp-addph" data-a="lp-addphase"><i class="fa-solid fa-plus" aria-hidden="true"></i><span>Add phase</span></button></li>`
        : '');
    body = `<div class="lp-scroll" tabindex="0" role="region" aria-label="Roadmap phases. Scroll sideways to see more."><ol class="lp-lanes">${lanes}</ol></div>`;
  }
  return panel('lp-roadmap', 'Roadmap', body, ctr);
}

const lpStat = (label, val, unit, foot) =>
  `<div class="lp-stat"><dt>${label}</dt><dd><b>${val}</b>${unit ? `<span>${unit}</span>` : ''}</dd><dd class="lp-stat-foot">${foot}</dd></div>`;

function lpHero(p) {
  const st = lpStats(p),
    dl = lpDays(p);
  let tgt = '',
    need = '',
    tgtStat;
  if (dl != null) {
    tgt =
      dl < 0
        ? `<span class="sg-badge warn">Target date passed ${-dl} ${dl === -1 ? 'day' : 'days'} ago</span>`
        : dl === 0
          ? '<span class="sg-badge warn">Target date is today</span>'
          : '';
    if (dl > 0 && st.hLeft > 0)
      need = `To finish by your target date, plan about ${lpFmtH(st.hLeft / Math.max(1, dl / 7))} hours a week on this path.`;
    tgtStat = lpStat(
      'Target date',
      lpDate(p.target),
      '',
      dl > 0 ? `${dl} ${dl === 1 ? 'day' : 'days'} left` : dl === 0 ? 'Due today' : 'Past due'
    );
  } else {
    tgtStat = lpStat('Target date', 'Not set', '', 'Add one in Edit roadmap');
  }
  return `<section class="sg-card lp-hero" aria-labelledby="lp-name">
    <div class="lp-hero-top">
      <div class="lp-ring" style="--p:${st.pct}" role="img" aria-label="${st.pct}% complete"><span>${st.pct}%</span></div>
      <div class="lp-hero-t"><span class="sg-eyebrow"><i class="fa-solid fa-route" aria-hidden="true"></i> Learning path</span>
        <h2 class="sg-h3" id="lp-name">${esc(p.name)}</h2>${p.desc ? `<p class="sg-sub">${esc(p.desc)}</p>` : ''}
        ${tgt ? `<div class="lp-chips">${tgt}</div>` : ''}${need ? `<p class="sg-small lp-need"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i> ${need}</p>` : ''}</div></div>
    <dl class="lp-stats">
      ${lpStat('Steps done', st.d, 'of ' + st.n, st.n - st.d ? st.n - st.d + ' still to go' : st.n ? 'All steps done' : 'No steps yet')}
      ${lpStat('In progress', st.g, st.g === 1 ? 'step' : 'steps', 'Steps you have started')}
      ${lpStat('Hours left', lpFmtH(st.hLeft), 'h', 'of ' + lpFmtH(st.hAll) + ' h planned')}
      ${tgtStat}
    </dl></section>`;
}

/* ---- side column: details, editors, what is next ---- */
function lpNextPanel(p) {
  const nx = lpNext(p, 5);
  const rows = nx
    .map(
      ({ i, h }) =>
        `<div class="sg-row">${lpDot(i)}<span class="t"><button type="button" class="lp-rowt" data-a="lp-selit" data-i="${i.id}">${esc(i.t)}</button><small class="sg-row-sub">${esc(h.name)}${i.st === 'doing' ? ' · In progress' : ''}</small></span>${i.h ? `<span class="sg-mono sg-row-val">${lpFmtH(i.h)} h</span>` : ''}</div>`
    )
    .join('');
  return panel(
    'lp-next',
    'Up next',
    `<div class="sg-rows">${rows || empty('fa-flag-checkered', p.phases.some(h => h.items.length) ? 'Every step is done. Well done!' : 'Add steps to see what comes next.')}</div>`
  );
}

function lpItemView(p, x) {
  const it = x.it,
    k = LP_KIND[it.kind];
  return panel(
    'lp-det',
    'Step details',
    `<div class="sg-panel-body lp-det">
    <div class="lp-chips"><span class="sg-badge accent"><i class="fa-solid fa-${k[1]}" aria-hidden="true"></i> ${k[0]}</span><span class="sg-small">${esc(x.h.name)}</span></div>
    <h3 class="sg-h3 lp-det-t">${esc(it.t)}</h3>
    <div class="lp-field"><span class="lp-lbl" id="lp-st-l">Status</span>
      <div class="sg-seg lp-status" role="group" aria-labelledby="lp-st-l">${Object.entries(LP_ST)
        .map(
          ([v, l]) =>
            `<button type="button" data-a="lp-setst" data-i="${it.id}" data-v="${v}" aria-pressed="${it.st === v}"><i class="fa-solid fa-${LP_ST_ICON[v]}" aria-hidden="true"></i> ${l}</button>`
        )
        .join('')}</div></div>
    <dl class="lp-tiles">
      <div class="lp-tile"><dt>Estimate</dt><dd>${it.h ? lpFmtH(it.h) + ' h' : 'Not set'}</dd></div>
      <div class="lp-tile"><dt>Phase</dt><dd>${p.phases.indexOf(x.h) + 1} of ${p.phases.length}</dd></div></dl>
    ${it.url ? `<a class="sg-btn" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-up-right-from-square" aria-hidden="true"></i> Open resource</a>` : ''}
    ${it.note ? `<p class="lp-note">${esc(it.note)}</p>` : ''}
    <div class="lp-tools"><button type="button" class="sg-btn ghost sm" data-a="lp-desel">Close</button><span class="lp-sp"></span><button type="button" class="sg-btn sm" data-a="lp-editit"><i class="fa-solid fa-pen" aria-hidden="true"></i> Edit step</button></div></div>`
  );
}

function lpItemForm(p, x) {
  const it = x.it,
    flat = lpAll(p),
    pos = flat.findIndex(y => y.i.id === it.id);
  return panel(
    'lp-edit',
    'Edit step',
    `<div class="sg-panel-body"><form class="sg-form-grid lp-form" data-lpf="item" data-i="${it.id}">
    <div class="sg-field sg-span-all"><label for="lpf-t">Step title</label><input class="sg-input" id="lpf-t" name="t" maxlength="120" value="${esc(it.t)}" required></div>
    <div class="sg-field"><label for="lpf-k">Type</label><div class="sg-select"><select id="lpf-k" name="kind">${lpOpts(
      Object.entries(LP_KIND).map(([v, a]) => [v, a[0]]),
      it.kind
    )}</select></div></div>
    <div class="sg-field"><label for="lpf-s">Status</label><div class="sg-select"><select id="lpf-s" name="st">${lpOpts(Object.entries(LP_ST), it.st)}</select></div></div>
    <div class="sg-field"><label for="lpf-h">Estimated hours</label><input class="sg-input" id="lpf-h" type="number" name="h" min="0" max="999" step="0.5" value="${it.h || ''}" placeholder="e.g. 4"></div>
    <div class="sg-field sg-span-all"><label for="lpf-p">Phase</label><div class="sg-select"><select id="lpf-p" name="phase">${lpOpts(
      p.phases.map(h => [h.id, h.name]),
      x.h.id
    )}</select></div></div>
    <div class="sg-field sg-span-all"><label for="lpf-u">Link <span class="sg-optional">(optional)</span></label><input class="sg-input" id="lpf-u" name="url" type="text" inputmode="url" maxlength="300" placeholder="https://" value="${esc(it.url)}"></div>
    <div class="sg-field sg-span-all"><label for="lpf-n">Notes <span class="sg-optional">(optional)</span></label><textarea class="sg-input" id="lpf-n" name="note" rows="3" maxlength="500" placeholder="What to focus on, or what you learned">${esc(it.note)}</textarea></div>
    <div class="sg-form-actions"><button type="button" class="sg-btn ghost" data-a="lp-desel">Close</button><button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save step</button></div></form>
    <div class="lp-tools">
      <button type="button" class="sg-icon-btn" data-a="lp-mvit" data-i="${it.id}" data-d="-1" aria-label="Move step earlier"${pos <= 0 ? ' disabled' : ''}><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
      <button type="button" class="sg-icon-btn" data-a="lp-mvit" data-i="${it.id}" data-d="1" aria-label="Move step later"${pos >= flat.length - 1 ? ' disabled' : ''}><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></button>
      <span class="lp-sp"></span>
      <button type="button" class="sg-btn danger-ghost sm" data-a="lp-delit" data-i="${it.id}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Delete step</button></div></div>`
  );
}

function lpPhaseForm(p, h) {
  const n = p.phases.indexOf(h);
  return panel(
    'lp-edit',
    'Edit phase',
    `<div class="sg-panel-body"><form class="sg-form-grid lp-form" data-lpf="phase" data-i="${h.id}">
    <div class="sg-field sg-span-all"><label for="lpf-pn">Phase name</label><input class="sg-input" id="lpf-pn" name="name" maxlength="60" value="${esc(h.name)}" required></div>
    <p class="sg-small sg-span-all lp-nomargin">${h.items.length} ${h.items.length === 1 ? 'step' : 'steps'} in this phase.</p>
    <div class="sg-form-actions"><button type="button" class="sg-btn ghost" data-a="lp-desel">Close</button><button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save phase</button></div></form>
    <div class="lp-tools">
      <button type="button" class="sg-icon-btn" data-a="lp-mvph" data-i="${h.id}" data-d="-1" aria-label="Move phase earlier"${n <= 0 ? ' disabled' : ''}><i class="fa-solid fa-arrow-left" aria-hidden="true"></i></button>
      <button type="button" class="sg-icon-btn" data-a="lp-mvph" data-i="${h.id}" data-d="1" aria-label="Move phase later"${n >= p.phases.length - 1 ? ' disabled' : ''}><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
      <button type="button" class="sg-btn ghost sm" data-a="lp-additem" data-i="${h.id}"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add step</button>
      <span class="lp-sp"></span>
      <button type="button" class="sg-btn danger-ghost sm" data-a="lp-delph" data-i="${h.id}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Delete phase</button></div></div>`
  );
}

function lpPathForm(p) {
  return panel(
    'lp-pset',
    'Path settings',
    `<div class="sg-panel-body"><form class="sg-form-grid lp-form" data-lpf="path">
    <div class="sg-field sg-span-all"><label for="lpf-name">Path name</label><input class="sg-input" id="lpf-name" name="name" maxlength="60" value="${esc(p.name)}" required></div>
    <div class="sg-field sg-span-all"><label for="lpf-desc">Goal <span class="sg-optional">(optional)</span></label><textarea class="sg-input" id="lpf-desc" name="desc" rows="2" maxlength="240" placeholder="What do you want to be able to do at the end?">${esc(p.desc)}</textarea></div>
    <div class="sg-field sg-span-all"><label for="lpf-tg">Target date <span class="sg-optional">(optional)</span></label><input class="sg-input" id="lpf-tg" type="date" name="target" value="${esc(p.target)}"></div>
    <div class="sg-form-actions"><button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save settings</button></div></form>
    <div class="lp-tools"><button type="button" class="sg-btn ghost sm" data-a="lp-dup"><i class="fa-solid fa-clone" aria-hidden="true"></i> Duplicate</button><span class="lp-sp"></span>
      <button type="button" class="sg-btn danger-ghost sm" data-a="lp-delpath"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Delete path</button></div></div>`
  );
}

function lpSide(p) {
  const s = LP.sel;
  let f = '';
  if (s && s.k === 'item') {
    const x = lpFind(p, s.id);
    if (x) f = LP.edit ? lpItemForm(p, x) : lpItemView(p, x);
  } else if (s && s.k === 'phase' && LP.edit) {
    const h = p.phases.find(y => y.id === s.id);
    if (h) f = lpPhaseForm(p, h);
  }
  if (f) return f;
  LP.sel = null;
  return lpNextPanel(p) + (LP.edit ? lpPathForm(p) : '');
}

/* ---- template chooser (first visit, or "New path") ---- */
function lpChooser() {
  const has = lpPaths().length > 0;
  const cards = LP_TPL.map(t => {
    const its = t.phases.reduce((s, ph) => s + ph[1].length, 0),
      hrs = t.phases.reduce((s, ph) => s + ph[1].reduce((a, i) => a + (i[2] || 0), 0), 0);
    return `<article class="sg-card lp-tpl"><span class="sg-icon-chip lg"><i class="fa-solid fa-${t.icon}" aria-hidden="true"></i></span>
      <h2 class="sg-h3">${esc(t.name)}</h2><p class="sg-sub">${esc(t.desc)}</p>
      <p class="sg-small">${t.phases.length} phases · ${its} steps · about ${hrs} h</p>
      <button type="button" class="sg-btn primary" data-a="lp-usetpl" data-i="${t.id}">Use this template</button></article>`;
  }).join('');
  return `<div class="sg-page-head"><div><h1 class="sg-h1">Learning Path</h1>
    <p class="sg-sub">${has ? 'Choose a starting point for your new path. You can change everything later.' : 'Build your own roadmap: phases, steps, links and time estimates. Start from a template, a blank page or your own file. You can change everything later.'}</p></div>
    ${has ? '<button type="button" class="sg-btn ghost" data-a="lp-cancelnew">Cancel</button>' : ''}</div>
    <div class="sg-grid cols-2 lp-tpls">${cards}
      <article class="sg-card lp-tpl"><span class="sg-icon-chip lg"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i></span>
        <h2 class="sg-h3">Blank path</h2><p class="sg-sub">Start from an empty page and add your own phases and steps.</p><p class="sg-small">Full control from the first step</p>
        <button type="button" class="sg-btn" data-a="lp-usetpl" data-i="blank">Start blank</button></article>
      ${lpiCard()}</div>`;
}

function lpView() {
  const a = lpPaths();
  if (!a.length || LP.make) return lpChooser();
  const p = lpCur();
  const head = `<div class="sg-page-head lp-head"><div><h1 class="sg-h1">Learning Path</h1><p class="sg-sub">Plan what to learn, in order. Tap the circle to change a step's status, or open a step for details.</p></div>
    <div class="lp-actions">
      <div class="sg-select sm"><select data-lp="cur" aria-label="Choose a learning path">${lpOpts(
        a.map(x => [x.id, x.name]),
        p.id
      )}</select></div>
      <button type="button" class="sg-btn" data-a="lp-new"><i class="fa-solid fa-plus" aria-hidden="true"></i> New path</button>
      <button type="button" class="sg-btn${LP.edit ? ' primary' : ''}" data-a="lp-edit" aria-pressed="${LP.edit}"><i class="fa-solid fa-${LP.edit ? 'check' : 'pen-to-square'}" aria-hidden="true"></i> ${LP.edit ? 'Done editing' : 'Edit roadmap'}</button></div></div>`;
  return `${head}${lpHero(p)}<div class="sg-grid main-side lp-grid"><div class="sg-stack lp-main">${lpCanvas(p)}</div><div class="sg-stack">${lpSide(p)}</div></div>`;
}

/* dashboard card (script.js calls this) */
window.lpDashCard = function () {
  const p = lpCur();
  if (!p)
    return `<section class="sg-card lp-dash" aria-labelledby="lpd-h"><div class="lp-dash-top"><span class="sg-icon-chip"><i class="fa-solid fa-route" aria-hidden="true"></i></span><div><span class="sg-cap">Learning path</span><div class="sg-h3" id="lpd-h">Build your roadmap</div></div></div><p class="sg-small">Plan what to learn, in order, and see your progress.</p><button type="button" class="sg-btn sm" data-a="nav" data-i="path">Start a path</button></section>`;
  const st = lpStats(p),
    nx = lpNext(p, 1)[0];
  return `<section class="sg-card lp-dash" aria-labelledby="lpd-h"><div class="lp-dash-top"><span class="sg-icon-chip"><i class="fa-solid fa-route" aria-hidden="true"></i></span><div><span class="sg-cap">Learning path</span><div class="sg-h3" id="lpd-h">${esc(p.name)}</div></div><span class="sg-badge ${st.pct === 100 ? 'ok' : 'plain'}">${st.pct}%</span></div>${bar(st.pct, st.pct === 100 ? 'ok' : '')}
    <p class="sg-small">${nx ? 'Up next: <strong>' + esc(nx.i.t) + '</strong>' : st.n ? 'Every step is done.' : 'No steps yet.'}</p><button type="button" class="sg-btn ghost sm" data-a="nav" data-i="path">Open roadmap</button></section>`;
};

window.lpClean = lpClean;
VIEWS.path = lpView;
TITLES.path = 'Learning Path';

/* ---- re-draw while keeping scroll position and keyboard focus ---- */
function lpRe() {
  const sc = document.querySelector('.lp-scroll'),
    x = sc ? sc.scrollLeft : 0,
    ae = document.activeElement;
  const fk =
    ae && ae.dataset && ae.dataset.a && ae.dataset.a.indexOf('lp-') === 0 && ae.dataset.i
      ? [ae.dataset.a, ae.dataset.i, ae.dataset.v || '']
      : null;
  render();
  const sc2 = document.querySelector('.lp-scroll');
  if (sc2) sc2.scrollLeft = x;
  if (LP.focus) {
    const el = document.getElementById(LP.focus);
    LP.focus = null;
    if (el) {
      el.focus({ preventScroll: true });
      if (el.select) el.select();
    }
  } else if (fk) {
    const el = [...document.querySelectorAll('[data-a]')].find(
      n => n.dataset.a === fk[0] && n.dataset.i === fk[1] && (n.dataset.v || '') === fk[2] && !n.disabled
    );
    if (el) el.focus({ preventScroll: true });
  }
}
function lpReveal() {
  const el = document.getElementById('lp-edit') || document.getElementById('lp-det');
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const lpNote = (type, title, msg, extra) => say(type, title, msg, Object.assign({ key: 'lp' }, extra || {}));

/* ---- actions ---- */
function lpSetStatus(p, it, st) {
  it.st = st;
  save();
  lpRe();
  if (st !== 'done') return lpNote('info', st === 'doing' ? 'Step started' : 'Step reopened', it.t);
  const x = lpFind(p, it.id),
    s = lpStats(p);
  if (s.n && s.d === s.n) lpNote('ok', 'Path complete', 'You finished every step in "' + p.name + '".');
  else if (x.h.items.every(i => i.st === 'done')) lpNote('ok', 'Phase complete', x.h.name);
  else lpNote('ok', 'Step done', it.t);
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a^="lp-"]');
  if (!b || !S || b.disabled) return;
  const a = b.dataset.a,
    i = b.dataset.i,
    p = lpCur(),
    snap = JSON.stringify(S);

  if (a === 'lp-new') {
    LP.make = true;
    lpRe();
    window.scrollTo(0, 0);
    return;
  }
  if (a === 'lp-cancelnew') {
    LP.make = false;
    lpRe();
    return;
  }
  if (a === 'lp-usetpl') {
    if (lpPaths().length >= LP_MAX.paths)
      return lpNote(
        'warn',
        'Path limit reached',
        'You can keep up to ' + LP_MAX.paths + ' paths. Delete one first.'
      );
    let np;
    if (i === 'blank')
      np = {
        id: lpId(),
        name: 'My learning path',
        desc: '',
        target: '',
        phases: [{ id: lpId(), name: 'Phase 1', items: [] }]
      };
    else {
      const t = LP_TPL.find(x => x.id === i);
      if (!t) return;
      np = lpFromTpl(t);
    }
    lpPaths().push(np);
    S.pathCur = np.id;
    LP.make = false;
    LP.sel = null;
    LP.view = 'phase';
    LP.ph = null;
    LP.fil = 'all';
    LP.edit = i === 'blank';
    if (LP.edit) {
      LP.sel = { k: 'phase', id: np.phases[0].id };
      LP.ph = np.phases[0].id;
      LP.focus = 'lpf-pn';
    }
    save();
    lpRe();
    window.scrollTo(0, 0);
    return lpNote(
      'ok',
      'Path created',
      i === 'blank'
        ? 'Name your first phase, then add steps.'
        : np.name + '. Press Edit roadmap to change anything.',
      { action: undoOf(snap) }
    );
  }
  if (!p) return;

  if (a === 'lp-edit') {
    LP.edit = !LP.edit;
    if (!LP.edit && LP.sel && LP.sel.k !== 'item') LP.sel = null;
    lpRe();
    return;
  }
  if (a === 'lp-fil') {
    LP.fil = i;
    lpRe();
    return;
  }
  if (a === 'lp-view') {
    LP.view = i;
    lpRe();
    return;
  }
  if (a === 'lp-desel') {
    LP.sel = null;
    lpRe();
    return;
  }
  if (a === 'lp-ph') {
    LP.ph = i;
    LP.sel = null;
    lpRe();
    return;
  }
  if (a === 'lp-selit') {
    LP.sel = { k: 'item', id: i };
    const fx = lpFind(p, i);
    if (fx) LP.ph = fx.h.id;
    LP.focus = LP.edit ? 'lpf-t' : null;
    lpRe();
    lpReveal();
    return;
  }
  if (a === 'lp-selph') {
    LP.sel = { k: 'phase', id: i };
    LP.ph = i;
    LP.focus = 'lpf-pn';
    lpRe();
    lpReveal();
    return;
  }
  if (a === 'lp-editit') {
    LP.edit = true;
    LP.focus = 'lpf-t';
    lpRe();
    lpReveal();
    return;
  }

  if (a === 'lp-cycle') {
    const x = lpFind(p, i);
    if (!x) return;
    return lpSetStatus(p, x.it, { todo: 'doing', doing: 'done', done: 'todo' }[x.it.st]);
  }
  if (a === 'lp-setst') {
    const x = lpFind(p, i);
    if (!x || !lpHas(LP_ST, b.dataset.v)) return;
    return lpSetStatus(p, x.it, b.dataset.v);
  }

  if (a === 'lp-additem') {
    const h = p.phases.find(y => y.id === i);
    if (!h) return;
    if (h.items.length >= LP_MAX.items)
      return lpNote('warn', 'Phase is full', 'A phase can hold up to ' + LP_MAX.items + ' steps.');
    const it = { id: lpId(), t: 'New step', kind: 'topic', st: 'todo', h: 0, url: '', note: '' };
    h.items.push(it);
    LP.edit = true;
    LP.ph = h.id;
    LP.sel = { k: 'item', id: it.id };
    LP.focus = 'lpf-t';
    save();
    lpRe();
    lpReveal();
    return lpNote('ok', 'Step added', 'Give it a title and save.');
  }
  if (a === 'lp-addphase') {
    if (p.phases.length >= LP_MAX.phases)
      return lpNote('warn', 'Path is full', 'A path can hold up to ' + LP_MAX.phases + ' phases.');
    const h = { id: lpId(), name: 'New phase', items: [] };
    p.phases.push(h);
    LP.edit = true;
    LP.sel = { k: 'phase', id: h.id };
    LP.ph = h.id;
    LP.focus = 'lpf-pn';
    save();
    lpRe();
    lpReveal();
    return lpNote('ok', 'Phase added', 'Give it a name and save.');
  }
  if (a === 'lp-mvit') {
    const x = lpFind(p, i),
      d = +b.dataset.d;
    if (!x) return;
    const ph = p.phases,
      hi = ph.indexOf(x.h),
      j = x.i + d;
    x.h.items.splice(x.i, 1);
    if (j >= 0 && j <= x.h.items.length) x.h.items.splice(j, 0, x.it);
    else if (j < 0 && hi > 0) ph[hi - 1].items.push(x.it);
    else if (j > x.h.items.length && hi < ph.length - 1) ph[hi + 1].items.unshift(x.it);
    else x.h.items.splice(x.i, 0, x.it);
    save();
    lpRe();
    return;
  }
  if (a === 'lp-mvph') {
    const n = p.phases.findIndex(y => y.id === i),
      j = n + +b.dataset.d;
    if (n < 0 || j < 0 || j >= p.phases.length) return;
    const [h] = p.phases.splice(n, 1);
    p.phases.splice(j, 0, h);
    save();
    lpRe();
    return;
  }
  if (a === 'lp-delit') {
    const x = lpFind(p, i);
    if (!x) return;
    x.h.items.splice(x.i, 1);
    LP.sel = null;
    save();
    lpRe();
    return lpNote('info', 'Step deleted', x.it.t, { action: undoOf(snap) });
  }
  if (a === 'lp-delph') {
    const h = p.phases.find(y => y.id === i);
    if (!h) return;
    if (
      !(await ask({
        title: 'Delete "' + h.name + '"?',
        message:
          'This phase and its ' +
          h.items.length +
          (h.items.length === 1 ? ' step' : ' steps') +
          ' will be removed.',
        tone: 'danger',
        confirmText: 'Delete phase'
      }))
    )
      return;
    p.phases.splice(p.phases.indexOf(h), 1);
    LP.sel = null;
    save();
    lpRe();
    return lpNote('info', 'Phase deleted', h.name, { action: undoOf(snap) });
  }
  if (a === 'lp-dup') {
    if (lpPaths().length >= LP_MAX.paths)
      return lpNote(
        'warn',
        'Path limit reached',
        'You can keep up to ' + LP_MAX.paths + ' paths. Delete one first.'
      );
    const c = lpClean([JSON.parse(JSON.stringify(p))])[0];
    c.id = lpId();
    c.name = (p.name + ' (copy)').slice(0, 60);
    c.phases.forEach(h => {
      h.id = lpId();
      h.items.forEach(it => {
        it.id = lpId();
        it.st = 'todo';
      });
    });
    lpPaths().push(c);
    S.pathCur = c.id;
    LP.sel = null;
    save();
    lpRe();
    return lpNote('ok', 'Path duplicated', 'All steps in the copy start as "To do".', {
      action: undoOf(snap)
    });
  }
  if (a === 'lp-delpath') {
    if (
      !(await ask({
        title: 'Delete "' + p.name + '"?',
        message: 'The whole path, with all its phases and steps, will be removed.',
        tone: 'danger',
        confirmText: 'Delete path',
        details: ['You can undo this right after.', 'Download a backup first if you may need it.']
      }))
    )
      return;
    const arr = lpPaths();
    arr.splice(arr.indexOf(p), 1);
    S.pathCur = arr[0] ? arr[0].id : '';
    LP.sel = null;
    LP.edit = false;
    save();
    lpRe();
    return lpNote('info', 'Path deleted', p.name, { action: undoOf(snap) });
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (!S || !t.dataset || t.dataset.lp !== 'cur') return;
  if (!lpPaths().some(x => x.id === t.value)) return;
  S.pathCur = t.value;
  LP.sel = null;
  LP.ph = null;
  LP.fil = 'all';
  save();
  lpRe();
});

document.addEventListener('submit', e => {
  const f = e.target;
  if (!S || !f.dataset || !f.dataset.lpf) return;
  e.preventDefault();
  const p = lpCur();
  if (!p) return;
  const v = Object.fromEntries(new FormData(f)),
    k = f.dataset.lpf;

  if (k === 'item') {
    const x = lpFind(p, f.dataset.i);
    if (!x) return;
    const t = lpStr(v.t, 120).trim();
    if (!t) return lpNote('warn', 'Title is required', 'Write what you will learn or do in this step.');
    const raw = lpStr(v.url, 300).trim(),
      url = lpUrl(raw);
    if (raw && !url)
      return lpNote('warn', 'Check the link', 'Use a web address that starts with http or https.');
    const it = x.it;
    it.t = t;
    it.kind = lpHas(LP_KIND, v.kind) ? v.kind : it.kind;
    it.st = lpHas(LP_ST, v.st) ? v.st : it.st;
    it.h = Math.max(0, Math.min(999, Math.round((+v.h || 0) * 10) / 10));
    it.url = url;
    it.note = lpStr(v.note, 500);
    const to = p.phases.find(y => y.id === v.phase);
    if (to && to !== x.h) {
      if (to.items.length >= LP_MAX.items)
        return lpNote('warn', 'Phase is full', 'Pick another phase, or delete a step first.');
      x.h.items.splice(x.i, 1);
      to.items.push(it);
    }
    save();
    lpRe();
    return lpNote('ok', 'Step saved', it.t);
  }
  if (k === 'phase') {
    const h = p.phases.find(y => y.id === f.dataset.i);
    if (!h) return;
    const n = lpStr(v.name, 60).trim();
    if (!n) return lpNote('warn', 'Name is required', 'Give this phase a short name.');
    h.name = n;
    save();
    lpRe();
    return lpNote('ok', 'Phase saved', h.name);
  }
  if (k === 'path') {
    const n = lpStr(v.name, 60).trim();
    if (!n) return lpNote('warn', 'Name is required', 'Give your path a name.');
    p.name = n;
    p.desc = lpStr(v.desc, 240).trim();
    p.target = /^\d{4}-\d{2}-\d{2}$/.test(v.target || '') ? v.target : '';
    save();
    lpRe();
    return lpNote('ok', 'Path saved', p.name);
  }
});
