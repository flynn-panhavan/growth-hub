/* Growth Hub — customizable Learning Path & Roadmap Builder (Soft Glass v1.6). */
(function (global) {
  'use strict';

  const GH = global.GH;
  const { $, esc, day, hrs, bar, empty, panel, say, ask, downloadFile, SOURCES, SRC_ICON } = GH;

  const STATUS_META = {
    todo: { label: 'To do', badge: 'plain', icon: 'circle', next: 'doing' },
    doing: { label: 'In progress', badge: 'accent', icon: 'spinner', next: 'done' },
    done: { label: 'Done', badge: 'ok', icon: 'circle-check', next: 'todo' },
  };

  let ui = {
    view: 'path', // 'path' | 'board'
    editMode: false,
    filter: 'all', // 'all' | 'todo' | 'doing' | 'done'
    query: '',
    collapsed: {}, // phaseId -> true
    addingPhase: false,
    editingRoadmap: false,
    editingPhaseId: null,
    addingStepPhaseId: null,
    editingStep: null, // { phaseId, stepId }
    showTemplates: false,
  };

  const uid = (prefix) => prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const safeUrl = (raw) => {
    const text = String(raw || '').trim();
    if (!text) return '';
    try {
      const parsed = new URL(text);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch (_) {
      return '';
    }
  };

  const TEMPLATES = [
    {
      id: 'soc-t1',
      icon: 'shield-halved',
      title: 'SOC Analyst (Tier 1)',
      targetRole: 'SOC Analyst (Tier 1)',
      description: 'Structured path from networking basics to alert triage, SIEM analysis, and interview readiness.',
      phases: [
        {
          title: 'Foundations & Networking',
          goal: 'Understand TCP/IP, Linux CLI, Windows fundamentals, and core security concepts.',
          target: 'Weeks 1–3',
          steps: [
            { title: 'Pre Security Learning Path', src: 'TryHackMe', hours: 8, status: 'todo', url: 'https://tryhackme.com/path/outline/presecurity', note: 'Complete network fundamentals, DNS, and HTTP rooms.' },
            { title: 'Networking Basics Course', src: 'Cisco NetAcad', hours: 6, status: 'todo', url: 'https://www.netacad.com/', note: 'Focus on subnetting, ports, and packet flow.' },
            { title: 'Linux Fundamentals (Part 1–3)', src: 'TryHackMe', hours: 4, status: 'todo', url: '', note: 'Practice grep, permissions, logs, and SSH.' },
          ],
        },
        {
          title: 'Core SOC Tools & SIEM',
          goal: 'Practice log investigation, phishing analysis, and alert triage workflows.',
          target: 'Weeks 4–7',
          steps: [
            { title: 'SOC Level 1 Path — Cyber Defense Frameworks', src: 'TryHackMe', hours: 10, status: 'todo', url: 'https://tryhackme.com/path/outline/soclevel1', note: 'MITRE ATT&CK, Kill Chain, and Pyramid of Pain.' },
            { title: 'Alert Monitoring & Triage Practice', src: 'LetsDefend', hours: 8, status: 'todo', url: 'https://app.letsdefend.io/', note: 'Work through 10+ Tier 1 alerts and write short triage notes.' },
            { title: 'Wireshark & Packet Analysis Labs', src: 'YouTube', hours: 5, status: 'todo', url: '', note: 'Filter HTTP, DNS, and suspicious TCP handshakes.' },
          ],
        },
        {
          title: 'Incident Response & Threat Intel',
          goal: 'Learn endpoint forensics, IOC enrichment, and structured incident reporting.',
          target: 'Weeks 8–10',
          steps: [
            { title: 'Endpoint Security Monitoring (Sysmon / Event Logs)', src: 'TryHackMe', hours: 6, status: 'todo', url: '', note: 'Key Windows Event IDs: 4624, 4625, 4688, 4720.' },
            { title: 'Phishing & Malware Triage Basics', src: 'LetsDefend', hours: 6, status: 'todo', url: '', note: 'Practice safe header inspection and VirusTotal/urlscan workflows.' },
          ],
        },
        {
          title: 'Portfolio, English & Readiness',
          goal: 'Document write-ups clearly and prepare for technical interviews.',
          target: 'Weeks 11–12',
          steps: [
            { title: 'Publish 3 Lab Write-ups', src: 'Other', hours: 5, status: 'todo', url: '', note: 'Clear summary, IOCs, timeline, and remediation steps.' },
            { title: 'SOC Interview Vocabulary & Speaking Practice', src: 'English practice', hours: 4, status: 'todo', url: '', note: 'Practice explaining alerts out loud in 60 seconds.' },
          ],
        },
      ],
    },
    {
      id: 'net-eng',
      icon: 'network-wired',
      title: 'Network Engineer',
      targetRole: 'Network Engineer',
      description: 'Core routing, switching, subnetting, firewall basics, and troubleshooting labs.',
      phases: [
        {
          title: 'Core Networking',
          goal: 'Master OSI model, IPv4/IPv6 addressing, and subnetting speed.',
          target: 'Weeks 1–3',
          steps: [
            { title: 'CCNA Introduction to Networks', src: 'Cisco NetAcad', hours: 12, status: 'todo', url: 'https://www.netacad.com/', note: '' },
            { title: 'Subnetting Daily Drills', src: 'YouTube', hours: 4, status: 'todo', url: '', note: 'Aim for CIDR lookups under 30 seconds.' },
          ],
        },
        {
          title: 'Routing, Switching & VLANs',
          goal: 'Configure VLANs, trunks, OSPF, NAT, and ACLs confidently.',
          target: 'Weeks 4–8',
          steps: [
            { title: 'Packet Tracer VLAN & Inter-VLAN Lab', src: 'Cisco NetAcad', hours: 8, status: 'todo', url: '', note: '' },
            { title: 'OSPF & Static Routing Troubleshooting', src: 'Cisco NetAcad', hours: 8, status: 'todo', url: '', note: '' },
          ],
        },
      ],
    },
    {
      id: 'english',
      icon: 'language',
      title: 'English Fluency',
      targetRole: 'Other',
      description: 'Daily listening, speaking, and professional writing habit for tech learners.',
      phases: [
        {
          title: 'Listening & Vocabulary',
          goal: 'Build daily comprehension with real tech and everyday English.',
          target: 'Ongoing',
          steps: [
            { title: '15-min Daily Shadowing Session', src: 'English practice', hours: 4, status: 'todo', url: '', note: 'Repeat short clips focusing on rhythm and stress.' },
            { title: 'Tech Terms & Incident Notes Glossary', src: 'English practice', hours: 3, status: 'todo', url: '', note: 'Collect 20 useful phrases per week.' },
          ],
        },
        {
          title: 'Speaking & Writing',
          goal: 'Speak clearly in standups/interviews and write concise summaries.',
          target: 'Ongoing',
          steps: [
            { title: 'Record 2-min Weekly Summary Audio', src: 'English practice', hours: 2, status: 'todo', url: '', note: 'Summarize what you studied this week.' },
            { title: 'Write 1 Clear Lab Report per Week', src: 'English practice', hours: 3, status: 'todo', url: '', note: 'Short sentences, active voice.' },
          ],
        },
      ],
    },
    {
      id: 'blank',
      icon: 'plus',
      title: 'Blank Roadmap',
      targetRole: 'Other',
      description: 'Start fresh and design your own custom learning phases and milestones.',
      phases: [
        {
          title: 'Phase 1 — Getting Started',
          goal: 'Add your first study steps and milestones here.',
          target: '',
          steps: [],
        },
      ],
    },
  ];

  function instantiateTemplate(tpl) {
    return {
      id: uid('rm'),
      title: tpl.id === 'blank' ? 'My Learning Path' : tpl.title,
      targetRole: tpl.targetRole || '',
      targetDate: '',
      description: tpl.description || '',
      updatedAt: day(),
      phases: tpl.phases.map((phase) => ({
        id: uid('ph'),
        title: phase.title,
        goal: phase.goal || '',
        target: phase.target || '',
        steps: (phase.steps || []).map((step) => ({
          id: uid('st'),
          title: step.title,
          src: SOURCES.includes(step.src) ? step.src : 'Other',
          hours: Math.max(0, Math.min(200, +step.hours || 0)),
          status: STATUS_META[step.status] ? step.status : 'todo',
          url: safeUrl(step.url),
          note: String(step.note || '').slice(0, 600),
        })),
      })),
    };
  }

  function cleanRoadmap(raw) {
    if (!raw || typeof raw !== 'object' || !raw.title) return null;
    const phases = (Array.isArray(raw.phases) ? raw.phases : [])
      .slice(0, 30)
      .filter((p) => p && p.title)
      .map((p) => ({
        id: String(p.id || uid('ph')).slice(0, 60),
        title: String(p.title).trim().slice(0, 100),
        goal: String(p.goal || '').trim().slice(0, 260),
        target: String(p.target || '').trim().slice(0, 40),
        steps: (Array.isArray(p.steps) ? p.steps : [])
          .slice(0, 100)
          .filter((s) => s && s.title)
          .map((s) => ({
            id: String(s.id || uid('st')).slice(0, 60),
            title: String(s.title).trim().slice(0, 120),
            src: SOURCES.includes(s.src) ? s.src : 'Other',
            hours: Math.max(0, Math.min(200, +s.hours || 0)),
            status: STATUS_META[s.status] ? s.status : 'todo',
            url: safeUrl(s.url),
            note: String(s.note || '').slice(0, 600),
          })),
      }));
    return {
      id: String(raw.id || uid('rm')).slice(0, 60),
      title: String(raw.title).trim().slice(0, 100),
      targetRole: String(raw.targetRole || '').trim().slice(0, 60),
      targetDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate || '') ? raw.targetDate : '',
      description: String(raw.description || '').trim().slice(0, 280),
      updatedAt: /^\d{4}-\d{2}-\d{2}$/.test(raw.updatedAt || '') ? raw.updatedAt : day(),
      phases,
    };
  }

  function ensureRoadmaps() {
    if (!GH.state) return [];
    if (!Array.isArray(GH.state.roadmaps)) GH.state.roadmaps = [];
    if (!GH.state.roadmaps.length) {
      return GH.state.roadmaps;
    }
    if (!GH.state.roadmaps.some((r) => r.id === GH.state.activeRoadmapId)) {
      GH.state.activeRoadmapId = GH.state.roadmaps[0].id;
    }
    return GH.state.roadmaps;
  }

  function activeRoadmap() {
    const list = ensureRoadmaps();
    if (!list.length) return null;
    return list.find((r) => r.id === GH.state.activeRoadmapId) || list[0];
  }

  function roadmapStats(rm) {
    let total = 0;
    let done = 0;
    let doing = 0;
    let todo = 0;
    let estTotal = 0;
    let estDone = 0;
    let nextStep = null;

    (rm.phases || []).forEach((phase) => {
      (phase.steps || []).forEach((step) => {
        total++;
        const h = +step.hours || 0;
        estTotal += h;
        if (step.status === 'done') {
          done++;
          estDone += h;
        } else if (step.status === 'doing') {
          doing++;
          if (!nextStep || nextStep.status !== 'doing') {
            nextStep = { ...step, phaseTitle: phase.title, phaseId: phase.id };
          }
        } else {
          todo++;
          if (!nextStep) {
            nextStep = { ...step, phaseTitle: phase.title, phaseId: phase.id };
          }
        }
      });
    });

    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, doing, todo, estTotal, estDone, estLeft: Math.max(0, estTotal - estDone), pct, nextStep };
  }

  function exportRoadmapMarkdown(rm) {
    const stats = roadmapStats(rm);
    const lines = [
      `# ${rm.title}`,
      '',
      rm.description ? `${rm.description}\n` : '',
      `- **Progress:** ${stats.done}/${stats.total} steps (${stats.pct}%)`,
      rm.targetDate ? `- **Target date:** ${rm.targetDate}` : '',
      stats.estTotal ? `- **Estimated effort:** ${stats.estTotal.toFixed(1)} h total (${stats.estLeft.toFixed(1)} h left)` : '',
      '',
    ].filter((l) => l !== null);

    rm.phases.forEach((phase, idx) => {
      lines.push(`## ${idx + 1}. ${phase.title}${phase.target ? ` (${phase.target})` : ''}`);
      if (phase.goal) lines.push(phase.goal);
      lines.push('');
      if (!phase.steps.length) {
        lines.push('- _No steps yet._');
      } else {
        phase.steps.forEach((step) => {
          const box = step.status === 'done' ? '[x]' : step.status === 'doing' ? '[/]' : '[ ]';
          const meta = [step.src, step.hours ? `${step.hours} h` : ''].filter(Boolean).join(' · ');
          const titleText = step.url ? `[${step.title}](${step.url})` : step.title;
          lines.push(`- ${box} **${titleText}**${meta ? ` — ${meta}` : ''}`);
          if (step.note) lines.push(`  - ${step.note.replace(/\n+/g, ' ')}`);
        });
      }
      lines.push('');
    });

    const slug = rm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'roadmap';
    downloadFile(`growth-hub-roadmap-${slug}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
  }

  function exportRoadmapJson(rm) {
    const slug = rm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'roadmap';
    const payload = { app: 'growth-hub-roadmap', version: 1, exported: new Date().toISOString(), roadmap: rm };
    downloadFile(`growth-hub-roadmap-${slug}.json`, JSON.stringify(payload, null, 2), 'application/json');
  }

  function dashboardCard() {
    const rm = activeRoadmap();
    if (!rm) {
      return panel(
        'drm',
        'Learning roadmap',
        `<div class="sg-panel-body rm-dash-empty">
          <p class="sg-small" style="margin:0 0 10px">Build a step-by-step learning path or pick a SOC, Networking, or English template.</p>
          <button type="button" class="sg-btn sm" data-a="nav" data-i="roadmap"><i class="fa-solid fa-route" aria-hidden="true"></i> Create roadmap</button>
        </div>`
      );
    }
    const stats = roadmapStats(rm);
    const next = stats.nextStep;
    return panel(
      'drm',
      'Learning roadmap',
      `<div class="sg-panel-body rm-dash-body">
        <div class="rm-dash-top">
          <strong>${esc(rm.title)}</strong>
          <span class="sg-badge ${stats.pct === 100 && stats.total ? 'ok' : 'accent'} sg-mono">${stats.pct}%</span>
        </div>
        ${bar(stats.pct, stats.pct === 100 && stats.total ? 'ok' : '')}
        ${
          next
            ? `<div class="rm-dash-next">
                <span class="sg-small">Up next · ${esc(next.phaseTitle)}</span>
                <div class="rm-dash-step">
                  <span class="sg-icon-chip sm"><i class="fa-solid fa-${SRC_ICON[next.src] || 'ellipsis'}" aria-hidden="true"></i></span>
                  <span class="t"><strong>${esc(next.title)}</strong><small class="sg-row-sub">${esc(next.src)}${next.hours ? ' · ' + next.hours + ' h' : ''}</small></span>
                </div>
                <div class="rm-dash-actions">
                  <button type="button" class="sg-btn sm" data-rm="timer" data-src="${esc(next.src)}" data-note="${esc(next.title)}"><i class="fa-solid fa-play" aria-hidden="true"></i> Study</button>
                  <button type="button" class="sg-btn ghost sm" data-rm="stepdone" data-phase="${esc(next.phaseId)}" data-step="${esc(next.id)}"><i class="fa-solid fa-check" aria-hidden="true"></i> Done</button>
                </div>
              </div>`
            : `<p class="sg-small" style="margin:6px 0 0">${stats.total ? 'All steps in this roadmap are complete.' : 'Add your first milestone on the Roadmap page.'}</p>`
        }
      </div>`,
      '<button type="button" class="sg-btn ghost sm" data-a="nav" data-i="roadmap">Open</button>'
    );
  }

  function stepMatches(step, phase) {
    if (ui.filter !== 'all' && step.status !== ui.filter) return false;
    const q = ui.query.trim().toLowerCase();
    if (!q) return true;
    return (step.title + ' ' + step.src + ' ' + (step.note || '') + ' ' + phase.title).toLowerCase().includes(q);
  }

  function renderTemplatesPicker(hasExisting) {
    return `<section class="sg-panel" aria-labelledby="rm-tpl-title">
      <div class="sg-panel-head">
        <h2 id="rm-tpl-title">${hasExisting ? 'Add a new roadmap' : 'Choose a starting roadmap'}</h2>
        ${hasExisting ? '<button type="button" class="sg-btn ghost sm" data-rm="tplclose">Close</button>' : ''}
      </div>
      <div class="sg-panel-body">
        <p class="sg-small" style="margin:0 0 14px">Pick a ready-made path to customize, or start from a blank roadmap and build your own phases and milestones.</p>
        <div class="rm-tpl-grid">
          ${TEMPLATES.map(
            (tpl) => `<button type="button" class="sg-card is-hover rm-tpl-card" data-rm="tplpick" data-id="${tpl.id}">
              <span class="sg-icon-chip ${tpl.id === 'blank' ? '' : 'ok'}"><i class="fa-solid fa-${tpl.icon}" aria-hidden="true"></i></span>
              <strong>${esc(tpl.title)}</strong>
              <span class="sg-small">${esc(tpl.description)}</span>
              <span class="sg-badge plain">${tpl.id === 'blank' ? 'Custom' : tpl.phases.length + ' phases'}</span>
            </button>`
          ).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderStepForm(phaseId, step) {
    const isEdit = !!step;
    return `<form class="sg-form-grid rm-inline-form" data-rm-form="${isEdit ? 'editstep' : 'addstep'}" data-phase="${esc(phaseId)}" data-step="${isEdit ? esc(step.id) : ''}">
      <div class="sg-field sg-span-all">
        <label for="rm-st-title-${esc(phaseId)}">Step / milestone title</label>
        <input class="sg-input" id="rm-st-title-${esc(phaseId)}" name="title" maxlength="120" required placeholder="e.g. Complete Wireshark Traffic Analysis room" value="${isEdit ? esc(step.title) : ''}">
      </div>
      <div class="sg-field">
        <label for="rm-st-src-${esc(phaseId)}">Platform / source</label>
        <div class="sg-select sm">
          <select id="rm-st-src-${esc(phaseId)}" name="src">${SOURCES.map(
            (s) => `<option data-icon="${SRC_ICON[s] || 'ellipsis'}"${(isEdit ? step.src : 'TryHackMe') === s ? ' selected' : ''}>${s}</option>`
          ).join('')}</select>
        </div>
      </div>
      <div class="sg-field">
        <label for="rm-st-status-${esc(phaseId)}">Status</label>
        <div class="sg-select sm">
          <select id="rm-st-status-${esc(phaseId)}" name="status">
            <option value="todo"${(isEdit ? step.status : 'todo') === 'todo' ? ' selected' : ''}>To do</option>
            <option value="doing"${isEdit && step.status === 'doing' ? ' selected' : ''}>In progress</option>
            <option value="done"${isEdit && step.status === 'done' ? ' selected' : ''}>Done</option>
          </select>
        </div>
      </div>
      <div class="sg-field">
        <label for="rm-st-hrs-${esc(phaseId)}">Est. hours <span class="sg-optional">(optional)</span></label>
        <input class="sg-input" id="rm-st-hrs-${esc(phaseId)}" name="hours" type="number" min="0" max="200" step="0.5" placeholder="e.g. 2" value="${isEdit && step.hours ? step.hours : ''}">
      </div>
      <div class="sg-field sg-span-all">
        <label for="rm-st-url-${esc(phaseId)}">Resource link <span class="sg-optional">(optional, https://)</span></label>
        <input class="sg-input" id="rm-st-url-${esc(phaseId)}" name="url" type="url" maxlength="400" placeholder="https://tryhackme.com/..." value="${isEdit ? esc(step.url || '') : ''}">
      </div>
      <div class="sg-field sg-span-all">
        <label for="rm-st-note-${esc(phaseId)}">Notes / key goals <span class="sg-optional">(optional)</span></label>
        <textarea class="sg-input" id="rm-st-note-${esc(phaseId)}" name="note" rows="2" maxlength="600" placeholder="What to focus on, commands, or takeaways...">${isEdit ? esc(step.note || '') : ''}</textarea>
      </div>
      <div class="sg-form-actions">
        <button type="button" class="sg-btn ghost sm" data-rm="cancel">Cancel</button>
        <button type="submit" class="sg-btn primary sm"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> ${isEdit ? 'Save step' : 'Add step'}</button>
      </div>
    </form>`;
  }

  function renderPhaseForm(phase) {
    const isEdit = !!phase;
    return `<form class="sg-form-grid rm-inline-form" data-rm-form="${isEdit ? 'editphase' : 'addphase'}" data-phase="${isEdit ? esc(phase.id) : ''}">
      <div class="sg-field">
        <label for="rm-ph-title">Phase title</label>
        <input class="sg-input" id="rm-ph-title" name="title" maxlength="100" required placeholder="e.g. Phase 1 — Networking Basics" value="${isEdit ? esc(phase.title) : ''}">
      </div>
      <div class="sg-field">
        <label for="rm-ph-target">Timeline label <span class="sg-optional">(optional)</span></label>
        <input class="sg-input" id="rm-ph-target" name="target" maxlength="40" placeholder="e.g. Weeks 1–3" value="${isEdit ? esc(phase.target || '') : ''}">
      </div>
      <div class="sg-field sg-span-all">
        <label for="rm-ph-goal">Phase goal <span class="sg-optional">(optional)</span></label>
        <input class="sg-input" id="rm-ph-goal" name="goal" maxlength="260" placeholder="Short outcome for this stage." value="${isEdit ? esc(phase.goal || '') : ''}">
      </div>
      <div class="sg-form-actions">
        <button type="button" class="sg-btn ghost sm" data-rm="cancel">Cancel</button>
        <button type="submit" class="sg-btn primary sm"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> ${isEdit ? 'Save phase' : 'Add phase'}</button>
      </div>
    </form>`;
  }

  function renderRoadmapMetaForm(rm) {
    return `<section class="sg-panel" aria-labelledby="rm-meta-title">
      <div class="sg-panel-head"><h2 id="rm-meta-title">Edit roadmap details</h2></div>
      <div class="sg-panel-body">
        <form class="sg-form-grid cols-2" data-rm-form="editrm">
          <div class="sg-field">
            <label for="rm-m-title">Roadmap title</label>
            <input class="sg-input" id="rm-m-title" name="title" maxlength="100" required value="${esc(rm.title)}">
          </div>
          <div class="sg-field">
            <label for="rm-m-date">Target date <span class="sg-optional">(optional)</span></label>
            <input class="sg-input" id="rm-m-date" name="targetDate" type="date" value="${esc(rm.targetDate || '')}">
          </div>
          <div class="sg-field sg-span-all">
            <label for="rm-m-desc">Description <span class="sg-optional">(optional)</span></label>
            <textarea class="sg-input" id="rm-m-desc" name="description" rows="2" maxlength="280">${esc(rm.description || '')}</textarea>
          </div>
          <div class="sg-form-actions">
            <button type="button" class="sg-btn danger-outline sm" data-rm="delrm"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Delete roadmap</button>
            <button type="button" class="sg-btn ghost sm" data-rm="cancel">Cancel</button>
            <button type="submit" class="sg-btn primary sm"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save details</button>
          </div>
        </form>
      </div>
    </section>`;
  }

  function renderStepRow(phase, step, sIdx, totalSteps) {
    const meta = STATUS_META[step.status] || STATUS_META.todo;
    const isEditing = ui.editingStep && ui.editingStep.phaseId === phase.id && ui.editingStep.stepId === step.id;
    if (isEditing) {
      return `<div class="rm-step is-editing">${renderStepForm(phase.id, step)}</div>`;
    }

    return `<div class="rm-step is-${step.status}">
      <button type="button" class="rm-status-btn" data-rm="cycle" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" aria-label="Status: ${meta.label}. Click to change for ${esc(step.title)}" title="Click to mark as ${STATUS_META[meta.next].label}">
        <i class="fa-solid fa-${step.status === 'done' ? 'check' : step.status === 'doing' ? 'circle-dot' : 'circle'}" aria-hidden="true"></i>
      </button>
      <div class="rm-step-body">
        <div class="rm-step-head">
          <strong class="rm-step-title">${esc(step.title)}</strong>
          <span class="sg-badge ${meta.badge}">${meta.label}</span>
        </div>
        <div class="rm-step-meta">
          <span><i class="fa-solid fa-${SRC_ICON[step.src] || 'ellipsis'}" aria-hidden="true"></i> ${esc(step.src)}</span>
          ${step.hours ? `<span class="sg-mono"><i class="fa-solid fa-clock" aria-hidden="true"></i> ${step.hours} h</span>` : ''}
          ${step.url ? `<a class="sg-link rm-ext-link" href="${esc(step.url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Open link</a>` : ''}
        </div>
        ${step.note ? `<p class="rm-step-note">${esc(step.note)}</p>` : ''}
      </div>
      <div class="rm-step-actions">
        ${
          !ui.editMode
            ? `<button type="button" class="sg-btn ghost sm" data-rm="timer" data-src="${esc(step.src)}" data-note="${esc(step.title)}" aria-label="Start study timer for ${esc(step.title)}"><i class="fa-solid fa-play" aria-hidden="true"></i> Study</button>`
            : `<button type="button" class="sg-icon-btn" data-rm="stepup" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" ${sIdx === 0 ? 'disabled' : ''} aria-label="Move step up"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
               <button type="button" class="sg-icon-btn" data-rm="stepdown" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" ${sIdx === totalSteps - 1 ? 'disabled' : ''} aria-label="Move step down"><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></button>`
        }
        <button type="button" class="sg-icon-btn" data-rm="editstep" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" aria-label="Edit step ${esc(step.title)}"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
        ${
          ui.editMode
            ? `<button type="button" class="sg-icon-btn" data-rm="delstep" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" aria-label="Delete step ${esc(step.title)}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>`
            : ''
        }
      </div>
    </div>`;
  }

  function renderPathView(rm) {
    if (!rm.phases.length && !ui.addingPhase) {
      return empty('fa-route', 'No phases yet. Add your first phase to start building your roadmap.');
    }

    const phaseHtml = rm.phases
      .map((phase, pIdx) => {
        const total = phase.steps.length;
        const done = phase.steps.filter((s) => s.status === 'done').length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const stateCls = total && done === total ? 'is-done' : phase.steps.some((s) => s.status === 'doing') ? 'is-doing' : '';
        const collapsed = !!ui.collapsed[phase.id];
        const visibleSteps = phase.steps.filter((s) => stepMatches(s, phase));

        if ((ui.filter !== 'all' || ui.query.trim()) && !visibleSteps.length && ui.addingStepPhaseId !== phase.id) {
          return '';
        }

        const isEditingPhase = ui.editingPhaseId === phase.id;
        return `<article class="rm-phase ${stateCls}">
          <div class="rm-spine" aria-hidden="true">
            <span class="rm-node">${stateCls === 'is-done' ? '<i class="fa-solid fa-check" aria-hidden="true"></i>' : pIdx + 1}</span>
            <span class="rm-line"></span>
          </div>
          <section class="sg-panel rm-phase-card" aria-label="${esc(phase.title)}">
            ${
              isEditingPhase
                ? `<div class="sg-panel-body">${renderPhaseForm(phase)}</div>`
                : `<div class="sg-panel-head rm-phase-head">
                    <button type="button" class="rm-phase-toggle" data-rm="collapse" data-phase="${esc(phase.id)}" aria-expanded="${!collapsed}">
                      <i class="fa-solid fa-chevron-${collapsed ? 'right' : 'down'}" aria-hidden="true"></i>
                      <span class="rm-phase-title-wrap">
                        <strong>${esc(phase.title)}</strong>
                        ${phase.target ? `<span class="sg-badge plain">${esc(phase.target)}</span>` : ''}
                      </span>
                    </button>
                    <div class="rm-phase-right">
                      <span class="sg-small sg-mono">${done}/${total}</span>
                      ${
                        ui.editMode
                          ? `<button type="button" class="sg-icon-btn" data-rm="phaseup" data-phase="${esc(phase.id)}" ${pIdx === 0 ? 'disabled' : ''} aria-label="Move phase up"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
                             <button type="button" class="sg-icon-btn" data-rm="phasedown" data-phase="${esc(phase.id)}" ${pIdx === rm.phases.length - 1 ? 'disabled' : ''} aria-label="Move phase down"><i class="fa-solid fa-arrow-down" aria-hidden="true"></i></button>
                             <button type="button" class="sg-icon-btn" data-rm="editphase" data-phase="${esc(phase.id)}" aria-label="Edit phase ${esc(phase.title)}"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
                             <button type="button" class="sg-icon-btn" data-rm="delphase" data-phase="${esc(phase.id)}" aria-label="Delete phase ${esc(phase.title)}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>`
                          : ''
                      }
                    </div>
                  </div>
                  ${
                    collapsed
                      ? ''
                      : `<div class="rm-phase-sub">
                          ${phase.goal ? `<p class="sg-small" style="margin:0 0 8px">${esc(phase.goal)}</p>` : ''}
                          ${bar(pct, pct === 100 && total ? 'ok' : '')}
                        </div>
                        <div class="rm-steps">
                          ${
                            visibleSteps.length
                              ? visibleSteps
                                  .map((step) => renderStepRow(phase, step, phase.steps.indexOf(step), phase.steps.length))
                                  .join('')
                              : `<div class="rm-step-empty sg-small">${
                                  phase.steps.length ? 'No steps match the current filter.' : 'No steps yet in this phase.'
                                }</div>`
                          }
                          ${
                            ui.addingStepPhaseId === phase.id
                              ? `<div class="rm-step is-editing">${renderStepForm(phase.id, null)}</div>`
                              : `<div class="rm-add-step-row"><button type="button" class="sg-btn ghost sm" data-rm="addstep" data-phase="${esc(phase.id)}"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add step</button></div>`
                          }
                        </div>`
                  }`
            }
          </section>
        </article>`;
      })
      .filter(Boolean)
      .join('');

    const addPhaseBox = ui.addingPhase
      ? `<section class="sg-panel"><div class="sg-panel-body">${renderPhaseForm(null)}</div></section>`
      : `<div class="rm-add-phase-row"><button type="button" class="sg-btn sm" data-rm="addphase"><i class="fa-solid fa-plus" aria-hidden="true"></i> Add phase</button></div>`;

    return `<div class="rm-timeline">${phaseHtml || empty('fa-magnifying-glass', 'No roadmap steps match your filter.')}</div>${addPhaseBox}`;
  }

  function renderBoardView(rm) {
    const columns = [
      { key: 'todo', label: 'To do', icon: 'circle', nextLabel: 'Start', next: 'doing' },
      { key: 'doing', label: 'In progress', icon: 'spinner', nextLabel: 'Done', next: 'done' },
      { key: 'done', label: 'Completed', icon: 'circle-check', nextLabel: 'Reopen', next: 'todo' },
    ];

    return `<div class="rm-board">${columns
      .map((col) => {
        const items = [];
        rm.phases.forEach((phase) => {
          phase.steps.forEach((step) => {
            if (step.status === col.key && stepMatches(step, phase)) {
              items.push({ phase, step });
            }
          });
        });

        return `<section class="sg-panel rm-col" aria-label="${col.label}">
          <div class="sg-panel-head">
            <h2><i class="fa-solid fa-${col.icon}" aria-hidden="true"></i> ${col.label}</h2>
            <span class="sg-badge plain sg-mono">${items.length}</span>
          </div>
          <div class="sg-panel-body rm-col-body">
            ${
              items.length
                ? items
                    .map(
                      ({ phase, step }) => `<article class="sg-card is-hover rm-bcard">
                        <span class="sg-small rm-bcard-phase">${esc(phase.title)}</span>
                        <strong>${esc(step.title)}</strong>
                        <div class="rm-step-meta">
                          <span><i class="fa-solid fa-${SRC_ICON[step.src] || 'ellipsis'}" aria-hidden="true"></i> ${esc(step.src)}</span>
                          ${step.hours ? `<span class="sg-mono">${step.hours} h</span>` : ''}
                        </div>
                        <div class="rm-bcard-actions">
                          <button type="button" class="sg-btn ghost sm" data-rm="setstatus" data-phase="${esc(phase.id)}" data-step="${esc(step.id)}" data-status="${col.next}">${col.nextLabel}</button>
                          <button type="button" class="sg-btn ghost sm" data-rm="timer" data-src="${esc(step.src)}" data-note="${esc(step.title)}"><i class="fa-solid fa-play" aria-hidden="true"></i></button>
                        </div>
                      </article>`
                    )
                    .join('')
                : `<p class="sg-small" style="margin:0;color:var(--muted)">Nothing here yet.</p>`
            }
          </div>
        </section>`;
      })
      .join('')}</div>`;
  }

  function roadmapView() {
    const list = ensureRoadmaps();
    const rm = activeRoadmap();

    const header = `<div class="sg-page-head rm-head">
      <div>
        <h1 class="sg-h1">Roadmap</h1>
        <p class="sg-sub">Build, customize, and track your learning path phase by phase.</p>
      </div>
      <div class="rm-head-actions">
        ${
          rm
            ? `<button type="button" class="sg-btn ${ui.editMode ? 'primary' : ''} sm" data-rm="editmode" aria-pressed="${ui.editMode}">
                <i class="fa-solid fa-${ui.editMode ? 'check' : 'sliders'}" aria-hidden="true"></i> ${ui.editMode ? 'Done building' : 'Build / edit'}
              </button>`
            : ''
        }
        <label class="sg-btn sm sg-upload-btn">
          <input class="sg-upload-input" id="rm-import" type="file" accept="application/json,.json">
          <i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i> Import
        </label>
        <button type="button" class="sg-btn ${rm ? 'sm' : 'primary sm'}" data-rm="tplopen">
          <i class="fa-solid fa-plus" aria-hidden="true"></i> New path
        </button>
      </div>
    </div>`;

    if (!rm || ui.showTemplates) {
      return header + renderTemplatesPicker(!!rm);
    }

    const stats = roadmapStats(rm);
    const targetFmt = rm.targetDate
      ? new Date(rm.targetDate + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
      : '';
    const dashArray = `${stats.pct} 100`;

    const selectorRow =
      list.length > 1
        ? `<div class="rm-switcher">
            <div class="sg-select sm">
              <select id="rm-select" aria-label="Choose roadmap">${list
                .map((item) => `<option value="${esc(item.id)}" data-icon="route"${item.id === rm.id ? ' selected' : ''}>${esc(item.title)}</option>`)
                .join('')}</select>
            </div>
          </div>`
        : '';

    const hero = `<section class="sg-card sg-hero rm-hero" aria-label="Roadmap summary">
      <div class="sg-ring rm-ring">
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle class="t" cx="18" cy="18" r="15.915"></circle>
          <circle class="v" cx="18" cy="18" r="15.915" stroke-dasharray="${dashArray}"></circle>
        </svg>
        <b class="sg-mono">${stats.pct}%</b>
      </div>
      <div class="rm-hero-body">
        ${selectorRow}
        <h2 class="rm-hero-title">${esc(rm.title)}</h2>
        ${rm.description ? `<p class="rm-hero-desc">${esc(rm.description)}</p>` : ''}
        <div class="rm-hero-meta">
          <span class="sg-mono"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> ${stats.done}/${stats.total} steps</span>
          <span class="sg-mono"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> ${stats.estLeft.toFixed(1)} h left</span>
          ${targetFmt ? `<span><i class="fa-solid fa-flag" aria-hidden="true"></i> Target: ${targetFmt}</span>` : ''}
        </div>
      </div>
      <div class="rm-hero-actions">
        <button type="button" class="sg-btn ghost sm" data-rm="editrm"><i class="fa-solid fa-pen" aria-hidden="true"></i> Edit</button>
        <button type="button" class="sg-btn ghost sm" data-rm="exportmd"><i class="fa-solid fa-file-lines" aria-hidden="true"></i> Export .md</button>
        <button type="button" class="sg-btn ghost sm" data-rm="exportjson"><i class="fa-solid fa-download" aria-hidden="true"></i> JSON</button>
      </div>
    </section>`;

    const toolbar = `<div class="rm-toolbar">
      <div class="sg-icon-field rm-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input class="sg-input" id="rm-q" type="search" placeholder="Search steps, platforms, or notes" aria-label="Search roadmap steps" value="${esc(ui.query)}">
      </div>
      <div class="sg-chips" role="group" aria-label="Filter by status">
        <button type="button" class="sg-chip" data-rm="filter" data-val="all" aria-pressed="${ui.filter === 'all'}">All <span class="sg-chip-n">${stats.total}</span></button>
        <button type="button" class="sg-chip" data-rm="filter" data-val="todo" aria-pressed="${ui.filter === 'todo'}">To do <span class="sg-chip-n">${stats.todo}</span></button>
        <button type="button" class="sg-chip" data-rm="filter" data-val="doing" aria-pressed="${ui.filter === 'doing'}">In progress <span class="sg-chip-n">${stats.doing}</span></button>
        <button type="button" class="sg-chip" data-rm="filter" data-val="done" aria-pressed="${ui.filter === 'done'}">Done <span class="sg-chip-n">${stats.done}</span></button>
      </div>
      <div class="sg-seg sm" role="group" aria-label="Roadmap view">
        <button type="button" data-rm="view" data-val="path" aria-pressed="${ui.view === 'path'}"><i class="fa-solid fa-route" aria-hidden="true"></i> Path</button>
        <button type="button" data-rm="view" data-val="board" aria-pressed="${ui.view === 'board'}"><i class="fa-solid fa-table-columns" aria-hidden="true"></i> Board</button>
      </div>
    </div>`;

    return (
      header +
      (ui.editingRoadmap ? renderRoadmapMetaForm(rm) : hero) +
      toolbar +
      (ui.view === 'board' ? renderBoardView(rm) : renderPathView(rm))
    );
  }

  function moveItem(arr, index, delta) {
    const next = index + delta;
    if (index < 0 || next < 0 || next >= arr.length) return false;
    const tmp = arr[index];
    arr[index] = arr[next];
    arr[next] = tmp;
    return true;
  }

  function resetForms() {
    ui.addingPhase = false;
    ui.editingRoadmap = false;
    ui.editingPhaseId = null;
    ui.addingStepPhaseId = null;
    ui.editingStep = null;
  }

  function touchAndSave(rm, toastTitle, toastMsg, extra) {
    if (rm) rm.updatedAt = day();
    GH.save();
    GH.render();
    if (toastTitle) say((extra && extra.type) || 'ok', toastTitle, toastMsg, extra);
  }

  /* ---------- event listeners ---------- */
  document.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-rm]');
    if (!btn || !GH.state) return;

    const action = btn.dataset.rm;
    const rm = activeRoadmap();

    if (action === 'tplopen') {
      resetForms();
      ui.showTemplates = true;
      return GH.render();
    }
    if (action === 'tplclose') {
      ui.showTemplates = false;
      return GH.render();
    }
    if (action === 'tplpick') {
      const tpl = TEMPLATES.find((t) => t.id === btn.dataset.id);
      if (!tpl) return;
      const created = instantiateTemplate(tpl);
      ensureRoadmaps().push(created);
      GH.state.activeRoadmapId = created.id;
      ui.showTemplates = false;
      ui.editMode = tpl.id === 'blank';
      ui.addingPhase = false;
      return touchAndSave(created, 'Roadmap created', created.title);
    }
    if (action === 'cancel') {
      resetForms();
      return GH.render();
    }
    if (action === 'view') {
      ui.view = btn.dataset.val === 'board' ? 'board' : 'path';
      return GH.render();
    }
    if (action === 'filter') {
      ui.filter = btn.dataset.val;
      return GH.render();
    }
    if (action === 'editmode') {
      ui.editMode = !ui.editMode;
      if (!ui.editMode) resetForms();
      return GH.render();
    }
    if (!rm) return;

    if (action === 'editrm') {
      resetForms();
      ui.editingRoadmap = true;
      return GH.render();
    }
    if (action === 'exportmd') {
      exportRoadmapMarkdown(rm);
      return say('ok', 'Roadmap exported', 'Saved as a Markdown checklist.');
    }
    if (action === 'exportjson') {
      exportRoadmapJson(rm);
      return say('ok', 'Roadmap exported', 'Saved as JSON.');
    }
    if (action === 'delrm') {
      const confirmed = await ask({
        title: 'Delete "' + rm.title + '"?',
        message: 'This removes the roadmap and all its phases and steps.',
        tone: 'danger',
        confirmText: 'Delete roadmap',
        details: ['Your study session history and logs stay safe.'],
      });
      if (!confirmed) return;
      const snap = JSON.stringify(GH.state);
      GH.state.roadmaps = GH.state.roadmaps.filter((item) => item.id !== rm.id);
      GH.state.activeRoadmapId = GH.state.roadmaps[0] ? GH.state.roadmaps[0].id : '';
      resetForms();
      return touchAndSave(null, 'Roadmap deleted', rm.title, { action: GH.undoOf(snap), type: 'info' });
    }
    if (action === 'collapse') {
      const pid = btn.dataset.phase;
      ui.collapsed[pid] = !ui.collapsed[pid];
      return GH.render();
    }
    if (action === 'addphase') {
      resetForms();
      ui.addingPhase = true;
      return GH.render();
    }
    if (action === 'editphase') {
      resetForms();
      ui.editingPhaseId = btn.dataset.phase;
      return GH.render();
    }
    if (action === 'phaseup' || action === 'phasedown') {
      const idx = rm.phases.findIndex((p) => p.id === btn.dataset.phase);
      if (moveItem(rm.phases, idx, action === 'phaseup' ? -1 : 1)) {
        touchAndSave(rm, 'Order updated', 'Phase moved.');
      }
      return;
    }
    if (action === 'delphase') {
      const phase = rm.phases.find((p) => p.id === btn.dataset.phase);
      if (!phase) return;
      const confirmed = await ask({
        title: 'Delete phase "' + phase.title + '"?',
        message: phase.steps.length + (phase.steps.length === 1 ? ' step' : ' steps') + ' inside this phase will also be removed.',
        tone: 'danger',
        confirmText: 'Delete phase',
      });
      if (!confirmed) return;
      const snap = JSON.stringify(GH.state);
      rm.phases = rm.phases.filter((p) => p.id !== phase.id);
      return touchAndSave(rm, 'Phase deleted', phase.title, { action: GH.undoOf(snap), type: 'info' });
    }
    if (action === 'addstep') {
      resetForms();
      ui.collapsed[btn.dataset.phase] = false;
      ui.addingStepPhaseId = btn.dataset.phase;
      return GH.render();
    }
    if (action === 'editstep') {
      resetForms();
      ui.editingStep = { phaseId: btn.dataset.phase, stepId: btn.dataset.step };
      return GH.render();
    }
    if (action === 'cycle' || action === 'stepdone' || action === 'setstatus') {
      const phase = rm.phases.find((p) => p.id === btn.dataset.phase);
      const step = phase && phase.steps.find((s) => s.id === btn.dataset.step);
      if (!step) return;
      const next =
        action === 'stepdone'
          ? 'done'
          : action === 'setstatus'
          ? btn.dataset.status
          : (STATUS_META[step.status] || STATUS_META.todo).next;
      step.status = STATUS_META[next] ? next : 'todo';
      return touchAndSave(
        rm,
        step.status === 'done' ? 'Step completed' : 'Status updated',
        step.title + ' · ' + STATUS_META[step.status].label,
        { key: 'rmstep', type: step.status === 'done' ? 'ok' : 'info' }
      );
    }
    if (action === 'stepup' || action === 'stepdown') {
      const phase = rm.phases.find((p) => p.id === btn.dataset.phase);
      if (!phase) return;
      const idx = phase.steps.findIndex((s) => s.id === btn.dataset.step);
      if (moveItem(phase.steps, idx, action === 'stepup' ? -1 : 1)) {
        touchAndSave(rm, 'Order updated', 'Step moved.');
      }
      return;
    }
    if (action === 'delstep') {
      const phase = rm.phases.find((p) => p.id === btn.dataset.phase);
      const step = phase && phase.steps.find((s) => s.id === btn.dataset.step);
      if (!step) return;
      const snap = JSON.stringify(GH.state);
      phase.steps = phase.steps.filter((s) => s.id !== step.id);
      return touchAndSave(rm, 'Step removed', step.title, { action: GH.undoOf(snap), type: 'info' });
    }
    if (action === 'timer') {
      const src = SOURCES.includes(btn.dataset.src) ? btn.dataset.src : SOURCES[0];
      const note = String(btn.dataset.note || '').slice(0, 200);
      if (!GH.timer.get()) {
        const now = Date.now();
        GH.timer.set({ src, note, startedAt: now, acc: 0, since: now });
        say('ok', 'Timer started', note || src, { key: 'timer' });
      } else {
        say('info', 'Timer already running', 'Switched to your active study timer.', { key: 'timer' });
      }
      GH.page = 'study';
      history.replaceState(null, '', location.pathname + location.search + '#study');
      GH.render();
      global.scrollTo(0, 0);
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.dataset || !form.dataset.rmForm || !GH.state) return;
    event.preventDefault();

    const kind = form.dataset.rmForm;
    const values = Object.fromEntries(new FormData(form));
    const rm = activeRoadmap();
    if (!rm) return;

    if (kind === 'editrm') {
      rm.title = String(values.title || '').trim().slice(0, 100) || rm.title;
      rm.targetDate = /^\d{4}-\d{2}-\d{2}$/.test(values.targetDate || '') ? values.targetDate : '';
      rm.description = String(values.description || '').trim().slice(0, 280);
      resetForms();
      return touchAndSave(rm, 'Roadmap updated', rm.title);
    }
    if (kind === 'addphase') {
      const title = String(values.title || '').trim().slice(0, 100);
      if (!title) return;
      rm.phases.push({
        id: uid('ph'),
        title,
        target: String(values.target || '').trim().slice(0, 40),
        goal: String(values.goal || '').trim().slice(0, 260),
        steps: [],
      });
      resetForms();
      return touchAndSave(rm, 'Phase added', title);
    }
    if (kind === 'editphase') {
      const phase = rm.phases.find((p) => p.id === form.dataset.phase);
      if (!phase) return;
      phase.title = String(values.title || '').trim().slice(0, 100) || phase.title;
      phase.target = String(values.target || '').trim().slice(0, 40);
      phase.goal = String(values.goal || '').trim().slice(0, 260);
      resetForms();
      return touchAndSave(rm, 'Phase updated', phase.title);
    }
    if (kind === 'addstep' || kind === 'editstep') {
      const phase = rm.phases.find((p) => p.id === form.dataset.phase);
      if (!phase) return;
      const cleanStep = {
        title: String(values.title || '').trim().slice(0, 120),
        src: SOURCES.includes(values.src) ? values.src : 'Other',
        status: STATUS_META[values.status] ? values.status : 'todo',
        hours: Math.max(0, Math.min(200, +values.hours || 0)),
        url: safeUrl(values.url),
        note: String(values.note || '').trim().slice(0, 600),
      };
      if (!cleanStep.title) return;
      if (kind === 'addstep') {
        phase.steps.push({ id: uid('st'), ...cleanStep });
        resetForms();
        return touchAndSave(rm, 'Step added', cleanStep.title);
      }
      const existing = phase.steps.find((s) => s.id === form.dataset.step);
      if (!existing) return;
      Object.assign(existing, cleanStep);
      resetForms();
      return touchAndSave(rm, 'Step updated', cleanStep.title);
    }
  });

  document.addEventListener('change', async (event) => {
    const target = event.target;
    if (!GH.state) return;

    if (target.id === 'rm-select') {
      GH.state.activeRoadmapId = target.value;
      resetForms();
      return touchAndSave(null, 'Roadmap switched', activeRoadmap() ? activeRoadmap().title : '', { key: 'rmsw', type: 'info' });
    }

    if (target.id === 'rm-import') {
      const file = target.files && target.files[0];
      target.value = '';
      if (!file) return;
      if (file.size > 1e6) {
        return say('danger', 'File is too large', 'Choose a roadmap JSON under 1 MB.');
      }
      try {
        const parsed = JSON.parse(await file.text());
        const candidate = cleanRoadmap(parsed.roadmap || parsed);
        if (!candidate) throw new Error('invalid');
        candidate.id = uid('rm');
        ensureRoadmaps().push(candidate);
        GH.state.activeRoadmapId = candidate.id;
        ui.showTemplates = false;
        touchAndSave(candidate, 'Roadmap imported', candidate.title);
      } catch (_) {
        say('danger', 'Could not import roadmap', 'Choose a JSON file exported from Growth Hub.');
      }
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'rm-q') {
      ui.query = event.target.value;
      const caret = event.target.selectionStart;
      GH.render();
      const el = document.getElementById('rm-q');
      if (el) {
        el.focus();
        try { el.setSelectionRange(caret, caret); } catch (_) {}
      }
    }
  });

  GH.roadmap = {
    view: roadmapView,
    dashboardCard,
    cleanRoadmap,
    templates: TEMPLATES,
  };
})(window);
