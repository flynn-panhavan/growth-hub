/* Export to a spreadsheet: study sessions and learning paths as CSV files (opens in Excel, Sheets, Numbers). */

/* One CSV cell. Text that starts with = + - @ could run as a formula when opened in a spreadsheet, so a ' is put in front. */
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const toCsv = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

function csvSessions() {
  return toCsv(
    [['Date', 'Source', 'Minutes', 'Hours', 'Note']].concat(
      S.logs.map(l => [l.date, l.src, l.min, (l.min / 60).toFixed(2), l.note || ''])
    )
  );
}
function csvPaths() {
  const rows = [['Path', 'Phase no.', 'Phase', 'Step', 'Type', 'Status', 'Estimated hours', 'Link', 'Notes']];
  S.paths.forEach(p =>
    p.phases.forEach((h, n) =>
      h.items.forEach(i =>
        rows.push([p.name, n + 1, h.name, i.t, LP_KIND[i.kind][0], LP_ST[i.st], i.h || '', i.url, i.note])
      )
    )
  );
  return toCsv(rows);
}

function downloadText(name, text, type) {
  /* the BOM makes Excel read Khmer, accents and other non-English letters correctly */
  const u = URL.createObjectURL(new Blob(['\ufeff', text], { type })),
    l = document.createElement('a');
  l.href = u;
  l.download = name;
  document.body.appendChild(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a="csvlogs"],[data-a="csvpaths"]');
  if (!b || !S) return;
  const logs = b.dataset.a === 'csvlogs';
  if (logs ? !S.logs.length : !S.paths.some(p => p.phases.some(h => h.items.length))) {
    say(
      'warn',
      'Nothing to export yet',
      logs ? 'Log a study session first.' : 'Add steps to a learning path first.'
    );
    return;
  }
  downloadText(
    'growth-hub-' + (logs ? 'sessions-' : 'learning-paths-') + day() + '.csv',
    logs ? csvSessions() : csvPaths(),
    'text/csv;charset=utf-8'
  );
  say('ok', 'Spreadsheet downloaded', logs ? S.logs.length + ' study sessions' : 'Your learning paths', {
    key: 'csv'
  });
});
