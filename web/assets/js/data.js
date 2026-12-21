/* Data cleaning: makes profile data and backup files safe and the right shape before the app uses them. */

const num = (v, lo, hi, d) => {
  v = +v;
  return v >= lo && v <= hi ? v : d;
};
/* "last changed" time of each section, used by sync */
const cleanMt = m => {
  const o = {};
  if (m && typeof m === 'object')
    SECTIONS.forEach(k => {
      const t = +m[k];
      if (Number.isFinite(t) && t > 0) o[k] = Math.round(t);
    });
  return o;
};
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
function cleanProfile(p) {
  const o = PROF();
  if (!p || typeof p !== 'object') return o;
  o.name = str(p.name, 60).trim();
  o.headline = str(p.headline, 80).trim();
  o.role = ROLES.includes(p.role) ? p.role : '';
  o.location = str(p.location, 80).trim();
  o.bio = str(p.bio, 280).trim();
  o.target = /^\d{4}-\d{2}-\d{2}$/.test(p.target) ? p.target : '';
  o.photo =
    typeof p.photo === 'string' &&
    p.photo.length < 60000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)
      ? p.photo
      : '';
  return o;
}
function cleanBackup(raw) {
  const d = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const arr = x => (Array.isArray(x) ? x.slice(0, 5000) : []),
    dt = /^\d{4}-\d{2}-\d{2}$/;
  if (!['logs', 'tasks', 'goal', 'one', 'paths'].some(k => k in d)) return null;
  const o = blank();
  o.goal = num(d.goal, 1, 100, 10);
  o.quote = str(d.quote, 140);
  o.profile = cleanProfile(d.profile || (S && S.profile));
  o.logs = arr(d.logs)
    .filter(l => l && dt.test(l.date) && num(l.min, 1, 1440, 0))
    .map(l => {
      const r = {
        date: l.date,
        src: str(l.src, 40) || 'Other',
        min: Math.round(+l.min),
        note: str(l.note, 200)
      };
      if (l.id) {
        r.id = str(l.id, 100);
        r.auto = 1;
      }
      if (l.h != null && l.h !== '' && num(l.h, 0, 23, -1) >= 0) r.h = Math.floor(+l.h);
      return r;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  o.tasks = arr(d.tasks)
    .filter(t => t && t.t)
    .map(t => ({ t: str(t.t, 200), done: !!t.done }));
  o.one = {};
  if (d.one && typeof d.one === 'object')
    Object.keys(d.one)
      .slice(0, 400)
      .forEach(k => {
        const v = d.one[k];
        if (dt.test(k) && v && v.t) o.one[k] = { t: str(v.t, 200), done: !!v.done };
      });
  o.paths = window.lpClean ? lpClean(d.paths) : [];
  o.pathCur = str(d.pathCur, 24);
  o.skip = arr(d.skip).map(x => str(x, 100));
  return o;
}
