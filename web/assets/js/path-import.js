/* Learning Path import: turn a Markdown or JSON file (or pasted text) into a new path.
   Loaded after path.js. The result always goes through lpClean, like every other saved path. */

const LPI_MAX_SIZE = 512 * 1024;
const LPI_STATUS = {
  todo: 'todo',
  'to do': 'todo',
  doing: 'doing',
  'in progress': 'doing',
  done: 'done'
};
const lpiList = v => (Array.isArray(v) ? v : []);
const lpiText = v => String(v == null ? '' : v).trim();
const lpiStatus = v => LPI_STATUS[lpiText(v).toLowerCase()] || 'todo';
const lpiKind = v => {
  const k = lpiText(v).toLowerCase();
  return lpHas(LP_KIND, k) ? k : 'topic';
};

/* "- [ ] Title | lab | 4h | https://..." : the parts after the title can be in any order */
function lpiStep(line) {
  const box = line.match(/^\[([ xX~/-]?)\](?:\s+|$)/);
  const mark = box ? box[1].toLowerCase() : '';
  const [first, ...parts] = (box ? line.slice(box[0].length) : line).split(/\s+\|(?:\s+|$)/);
  const step = { t: first.trim(), st: mark === 'x' ? 'done' : mark && mark !== ' ' ? 'doing' : 'todo' };
  const link = step.t.match(/\[([^\]]+)\]\(([^\s)]+)\)/);
  if (link && lpUrl(link[2])) {
    step.t = step.t.replace(link[0], link[1]);
    step.url = link[2];
  }
  const extra = [];
  parts.forEach(raw => {
    const v = raw.trim(),
      hours = v.match(/^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)?$/i);
    if (!v) return;
    if (lpHas(LP_KIND, v.toLowerCase())) step.kind = v.toLowerCase();
    else if (hours) step.h = +hours[1];
    else if (/^(https?:\/\/|www\.)\S+$/i.test(v)) step.url = v;
    else extra.push(v);
  });
  if (extra.length) step.t = [step.t, ...extra].join(' | ');
  return step;
}

/* # Path name / Goal: / Target: / ## Phase / - step / indented lines = notes */
function lpiFromMarkdown(text) {
  const path = { name: '', desc: '', target: '', phases: [] };
  let phase = null,
    step = null;
  text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\r?\n/)
    .forEach(raw => {
      const line = raw.trim();
      if (!line || /^(```|~~~|---+$)/.test(line)) return;
      let m;
      if (step && /^(\s{2,}|\t)/.test(raw)) {
        const note = line.replace(/^>\s?/, '');
        step.note = step.note ? step.note + '\n' + note : note;
      } else if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
        step = null;
        if (m[1].length === 1 && !path.name && !phase) path.name = m[2];
        else {
          phase = { name: m[2].replace(/^phase\s*\d+\s*[:.)-]\s*/i, ''), items: [] };
          path.phases.push(phase);
        }
      } else if ((m = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/))) {
        if (!phase) {
          phase = { name: 'Phase 1', items: [] };
          path.phases.push(phase);
        }
        step = lpiStep(m[1]);
        phase.items.push(step);
      } else if (!phase && (m = line.match(/^(goal|description|target)\s*:\s*(.*)$/i))) {
        if (m[1].toLowerCase() === 'target') path.target = m[2].trim();
        else path.desc = m[2].trim();
      }
    });
  return [path];
}

/* accepts the template's words (steps, title, type...) and the backup file's short ones (items, t, kind...) */
function lpiFromJson(text) {
  let data;
  try {
    data = JSON.parse(text.replace(/^```\w*\s*|\s*```$/g, ''));
  } catch (e) {
    throw new Error(
      'This JSON has a mistake, often a missing or extra comma. Compare it with the template.',
      { cause: e }
    );
  }
  const list = Array.isArray(data) ? data : data && data.paths ? lpArr(data.paths) : [data];
  return list
    .filter(p => p && typeof p === 'object')
    .map(p => ({
      name: lpiText(p.name || p.title),
      desc: lpiText(p.desc || p.goal || p.description),
      target: lpiText(p.target),
      phases: lpiList(p.phases).map((h, n) => ({
        name: lpiText(h && (h.name || h.title)) || 'Phase ' + (n + 1),
        items: lpiList(h && (h.steps || h.items)).map(s => {
          const i = typeof s === 'string' ? { title: s } : s || {};
          return {
            t: lpiText(i.title || i.t),
            kind: lpiKind(i.type || i.kind),
            st: lpiStatus(i.status || i.st),
            h: i.hours || i.h,
            url: lpiText(i.link || i.url),
            note: lpiText(i.note || i.notes)
          };
        })
      }))
    }));
}

/* Reads either format. Returns { paths, cut }, where cut is true if a size limit dropped something. */
function lpiParse(text) {
  const src = String(text || '')
    .replace(/^\ufeff/, '')
    .trim();
  if (!src) throw new Error('There is nothing to import yet.');
  const json = /^(```\w*\s*)?[{[]\s*["{[\]}]/.test(src);
  const raw = (json ? lpiFromJson(src) : lpiFromMarkdown(src)).filter(p =>
    p.phases.some(h => h.items.length)
  );
  if (!raw.length)
    throw new Error('No steps were found. Use "## Phase name" and then "- Step name", as in the template.');
  const paths = lpClean(raw);
  const count = list => list.reduce((s, p) => s + p.phases.reduce((n, h) => n + h.items.length, 0), 0);
  return { paths, cut: paths.length < raw.length || count(paths) < count(raw) };
}

function lpiImport(text) {
  let result;
  try {
    result = lpiParse(text);
  } catch (e) {
    return lpNote('warn', 'Could not import', e.message);
  }
  const room = LP_MAX.paths - lpPaths().length;
  if (result.paths.length > room)
    return lpNote(
      'warn',
      'Path limit reached',
      'You can keep up to ' + LP_MAX.paths + ' paths. Delete one first.'
    );
  const snap = JSON.stringify(S);
  lpPaths().push(...result.paths);
  const first = result.paths[0];
  S.pathCur = first.id;
  Object.assign(LP, { make: false, sel: null, edit: false, view: 'phase', ph: null, fil: 'all' });
  save();
  lpRe();
  window.scrollTo(0, 0);
  const steps = result.paths.reduce((s, p) => s + lpStats(p).n, 0);
  const what = result.paths.length > 1 ? result.paths.length + ' paths' : first.name;
  lpNote(
    result.cut ? 'warn' : 'ok',
    result.cut ? 'Imported, with some parts left out' : 'Path imported',
    what +
      ': ' +
      steps +
      (steps === 1 ? ' step.' : ' steps.') +
      (result.cut ? ' The limit is 12 phases per path and 60 steps per phase.' : ''),
    { action: undoOf(snap) }
  );
}

function lpiCard() {
  const tpl = ext =>
    `<a class="sg-btn sm" href="assets/templates/learning-path-template.${ext}" download><i class="fa-solid fa-download" aria-hidden="true"></i> ${ext.toUpperCase()} template</a>`;
  return `<article class="sg-card lp-tpl lp-imp"><span class="sg-icon-chip lg"><i class="fa-solid fa-file-import" aria-hidden="true"></i></span>
    <h2 class="sg-h3">Import a path</h2><p class="sg-sub">Bring your own roadmap from a Markdown or JSON file. Download a template, fill it in, then import it.</p>
    <div class="lp-imp-row">${tpl('md')}${tpl('json')}</div>
    <details class="lp-imp-paste"><summary>Or paste the text</summary>
      <textarea class="sg-input" id="lp-imp-text" rows="6" aria-label="Markdown or JSON text" placeholder="# My path&#10;## Phase name&#10;- First step | lab | 4h"></textarea>
      <button type="button" class="sg-btn sm" data-a="lp-imppaste">Import text</button></details>
    <button type="button" class="sg-btn primary" data-a="lp-impfile">Choose a file</button>
    <input type="file" id="lp-imp-file" accept=".md,.markdown,.json,.txt" hidden aria-label="Learning path file"></article>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a="lp-impfile"],[data-a="lp-imppaste"]');
  if (!b || !S) return;
  if (b.dataset.a === 'lp-impfile') document.getElementById('lp-imp-file').click();
  else lpiImport(document.getElementById('lp-imp-text').value);
});

document.addEventListener('change', async e => {
  const input = e.target;
  if (input.id !== 'lp-imp-file' || !S) return;
  const file = input.files[0];
  input.value = ''; /* so the same file can be picked again after a fix */
  if (!file) return;
  if (file.size > LPI_MAX_SIZE)
    return lpNote('warn', 'File is too large', 'Choose a file smaller than 512 KB.');
  let text;
  try {
    text = await file.text();
  } catch (err) {
    return lpNote('warn', 'Could not read the file', 'Try choosing it again.');
  }
  lpiImport(text);
});
