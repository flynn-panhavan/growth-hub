/* Profile page: details form, photo upload and reset. */

/* ---- profile page ---- */
let draft = null;
const profDraft = () => {
  const f = $('#profform');
  return f ? Object.fromEntries(new FormData(f)) : null;
};
const profFields = () => {
  const p = S.profile;
  return [
    ['Full name', uname()],
    ['Professional headline', p.headline],
    ['Target role', p.role],
    ['Location', p.location],
    ['About you', p.bio],
    ['Photo', p.photo]
  ];
};
function resizePhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image(),
      u = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const n = 192,
          c = document.createElement('canvas');
        c.width = c.height = n;
        const x = c.getContext('2d'),
          m = Math.min(img.width, img.height);
        x.fillStyle = '#fff';
        x.fillRect(0, 0, n, n);
        x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
        URL.revokeObjectURL(u);
        res(c.toDataURL('image/jpeg', 0.82));
      } catch (e) {
        rej(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      rej(new Error('image'));
    };
    img.src = u;
  });
}
function profile() {
  const p = S.profile,
    d = draft || {},
    val = (k, x) => esc(d[k] !== undefined ? d[k] : x),
    role = d.role !== undefined ? d.role : p.role;
  const pf = profFields(),
    done = pf.filter(x => x[1]).length,
    pct = Math.round((done / pf.length) * 100),
    missing = pf.filter(x => !x[1]).map(x => x[0].toLowerCase());
  const allMin = S.logs.reduce((a, l) => a + l.min, 0);
  const since = HUB && HUB.created ? new Date(HUB.created) : null,
    tgt = p.target ? new Date(p.target + 'T00:00:00') : null;
  const mo = x => x.toLocaleDateString('en', { month: 'long', year: 'numeric' });
  const meta = [
    p.role ? ['bullseye', esc(p.role)] : null,
    p.location ? ['location-dot', esc(p.location)] : null,
    tgt && !isNaN(tgt) ? ['flag', 'Job-ready target: ' + mo(tgt)] : null,
    since && !isNaN(since) ? ['calendar-check', 'Member since ' + mo(since)] : null
  ].filter(Boolean);
  const hero = `<section class="sg-card sg-hero prof-hero" aria-label="Profile summary">${avatar('xl')}
  <div class="prof-id"><h2 class="prof-name">${esc(uname() || 'Your name')}</h2>
   <p class="prof-headline${p.headline ? '' : ' empty'}">${esc(p.headline || 'Add a professional headline')}</p>
   ${meta.length ? `<div class="prof-meta">${meta.map(m => `<span><i class="fa-solid fa-${m[0]}" aria-hidden="true"></i>${m[1]}</span>`).join('')}</div>` : ''}
   ${p.bio ? `<p class="prof-bio">${esc(p.bio)}</p>` : ''}</div>
  <div class="prof-complete"><div class="prof-complete-h"><span>Profile completeness</span><b>${pct}%</b></div>${bar(pct, pct === 100 ? 'ok' : '')}
   <small class="sg-small">${missing.length ? 'Still to add: ' + missing.join(', ') + '.' : 'Your profile is complete.'}</small></div></section>`;
  const form = panel(
    'pinfo',
    'Personal information',
    `<div class="sg-panel-body"><form class="prof-form" id="profform" data-f="profile">
  <div class="prof-photo-row">${avatar('lg')}<div><strong>Profile photo</strong><div class="sg-small">JPG, PNG or WebP. It is cropped to a square and saved with your account.</div>
   <div class="prof-photo-actions"><button type="button" class="sg-btn sm" data-a="photopick"><i class="fa-solid fa-camera" aria-hidden="true"></i> ${p.photo ? 'Change photo' : 'Upload photo'}</button>${p.photo ? '<button type="button" class="sg-btn ghost sm" data-a="photodel">Remove</button>' : ''}<input type="file" id="prof-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden aria-label="Profile photo"></div></div></div>
  <div class="sg-form-grid prof-grid">
   <div class="sg-field"><label for="pf-name">Full name</label><input class="sg-input" id="pf-name" name="name" maxlength="60" autocomplete="name" value="${val('name', uname())}" required></div>
   <div class="sg-field"><label for="pf-headline">Professional headline <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-headline" name="headline" maxlength="80" placeholder="e.g. Aspiring SOC Analyst" value="${val('headline', p.headline)}"></div>
   <div class="sg-field"><label for="pf-role">Target role</label><div class="sg-select"><select id="pf-role" name="role"><option value="" data-icon="bullseye"${role ? '' : ' selected'}>Not set</option>${ROLES.map(r => `<option data-icon="bullseye"${role === r ? ' selected' : ''}>${r}</option>`).join('')}</select></div></div>
   <div class="sg-field"><label for="pf-target">Job-ready target date <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-target" type="date" name="target" value="${val('target', p.target)}"></div>
   <div class="sg-field sg-span-all"><label for="pf-location">Location <span class="sg-optional">(optional)</span></label><input class="sg-input" id="pf-location" name="location" maxlength="80" autocomplete="address-level2" placeholder="City, Country" value="${val('location', p.location)}"></div>
   <div class="sg-field sg-span-all"><label for="pf-bio">About you <span class="sg-optional">(optional)</span></label><textarea class="sg-input" id="pf-bio" name="bio" rows="4" maxlength="280" placeholder="A short summary of your background and what you are working towards.">${val('bio', p.bio)}</textarea><div class="prof-count"><span class="sg-small" id="pf-bio-n" aria-live="polite">${(d.bio !== undefined ? d.bio : p.bio).length} / 280</span></div></div>
  </div>
  <div class="sg-form-actions"><button type="button" class="sg-btn ghost" data-a="profreset">Discard changes</button> <button class="sg-btn primary"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Save changes</button></div></form></div>`
  );
  const row = (ic, label, v) =>
    `<div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-${ic}" aria-hidden="true"></i></span><span class="t">${label}</span><span class="sg-mono sg-row-val">${v}</span></div>`;
  const snap = panel(
    'psnap',
    'Progress snapshot',
    `<div class="sg-rows">${row('clock', 'Study time logged', hrs(allMin) + ' h')}${row('fire', 'Current streak', streak() + (streak() === 1 ? ' day' : ' days'))}${row('trophy', 'Best streak', bestStreak() + (bestStreak() === 1 ? ' day' : ' days'))}</div>`
  );
  const acct = panel(
    'pacct',
    'Account',
    `<div class="sg-rows">
  <div class="sg-row" id="acct-local" hidden><span class="sg-icon-chip sm"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i></span><span class="t"><strong>Local mode</strong><small class="sg-row-sub" id="acct-local-t">Your data is only in this browser. Add your Firebase config in <code>firebase-config.js</code> to turn on sign-in and sync.</small></span></div>
  <div id="acct-rows"><div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-envelope" aria-hidden="true"></i></span><span class="t"><strong>Email</strong><small class="sg-row-sub" id="acct-email">-</small></span><span class="sg-badge plain" id="acct-verified">...</span></div>
  <div class="sg-row" id="acct-verify-btn"><span class="sg-icon-chip sm warn"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i></span><span class="t"><strong>Confirm your email</strong><small class="sg-row-sub">We send a link to your inbox.</small></span><button type="button" class="sg-btn sm" data-cloud="verify">Send link</button></div>
  <div class="sg-row"><span class="sg-icon-chip sm"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></span><span class="t"><strong>Password and sign-out</strong><small class="sg-row-sub">Managed in Settings.</small></span><button type="button" class="sg-btn sm" data-a="nav" data-i="settings">Open Settings</button></div></div></div>`
  );
  return `<div class="sg-page-head"><div><h1 class="sg-h1">Profile</h1><p class="sg-sub">Your details and study focus. Only you can see them. Password, sign-out and data tools are in <button type="button" class="sg-link" data-a="nav" data-i="settings">Settings</button>.</p></div></div>
 ${hero}<div class="sg-grid main-side"><div class="sg-stack">${form}</div><div class="sg-stack">${snap}${acct}</div></div>`;
}
document.addEventListener('change', async e => {
  const f = e.target;
  if (f.id !== 'prof-file' || !S) return;
  const file = f.files && f.files[0];
  f.value = '';
  if (!file) return;
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 8e6)
    return say('danger', 'Could not use that photo', 'Choose a JPG, PNG or WebP image under 8 MB.');
  try {
    const url = await resizePhoto(file);
    draft = profDraft();
    S.profile.photo = url;
    save();
    render();
    draft = null;
    say('ok', 'Photo updated', 'Your profile photo was saved.', { key: 'photo' });
  } catch (err) {
    say('danger', 'Could not read that image', 'Try a different file.');
  }
});
