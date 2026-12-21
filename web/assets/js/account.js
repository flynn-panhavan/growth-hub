/* Account helpers, sidebar card and the account menu. */

/* ---- who is signed in: name, initials, avatar, sidebar state ---- */
const uname = () => ((S && S.profile && S.profile.name) || (HUB && HUB.name) || '').trim();
const firstName = () => uname().split(/\s+/)[0] || '';
const initials = () => {
  const n = uname(),
    src = n || (HUB && HUB.email ? HUB.email.split('@')[0].replace(/[._-]+/g, ' ') : ''),
    w = src.trim().split(/\s+/).filter(Boolean);
  return w.length ? ((w[0][0] || '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : '?';
};
const avatar = cls => {
  const ph = S && S.profile && S.profile.photo;
  return `<span class="hub-avatar ${cls || ''}" aria-hidden="true">${ph ? `<img src="${esc(ph)}" alt="">` : esc(initials())}</span>`;
};
const syncNav = () => {
  document.querySelectorAll('#nav [aria-current]').forEach(n => n.removeAttribute('aria-current'));
  const b = document.querySelector('#nav .sg-nav-b[data-i="' + page + '"]');
  if (b) b.setAttribute('aria-current', 'page');
};
/* account state for the sidebar card and the account menu: signed in (verified or not) or local mode */
function acctState() {
  const A = window.HUBACCT || {};
  if (!HUB || HUB.local) return { k: 'local', ic: 'hard-drive', t: 'Local mode', b: 'Local mode' };
  if (A.verified === false)
    return { k: 'warn', ic: 'circle-exclamation', t: 'Email not verified', b: 'Not verified' };
  return { k: 'ok', ic: 'circle-check', t: 'Signed in', b: 'Verified' };
}

function chrome() {
  if (!S) return;
  const f = $('#side-user'),
    t = $('#top-avatar'),
    st = acctState(),
    em = (HUB && HUB.email) || '';
  tTick();
  if (f) {
    f.innerHTML = `${avatar('sm')}<span class="hub-user-t"><strong>${esc(uname() || 'Set up your profile')}</strong><small class="hub-user-s ${st.k}"><i class="fa-solid fa-${st.ic}" aria-hidden="true"></i> ${st.t}</small></span><i class="fa-solid fa-angle-up hub-user-chev" aria-hidden="true"></i>`;
    f.setAttribute('aria-label', 'Account menu. ' + (uname() || em || 'Your account') + ', ' + st.t);
    f.title = em || st.t;
  }
  if (t) {
    t.innerHTML = avatar('sm');
    t.title = em || 'Account menu';
  }
  menuFill();
  if (window.hubAdminNav) window.hubAdminNav();
}
window.hubMenu = () => chrome();

/* ---- account menu: opens from the sidebar card (desktop) or the top-bar avatar (phone) ---- */
let menuFrom = null;
const menuEl = () => document.getElementById('acct-menu');
const menuItems = () => [...menuEl().querySelectorAll('[role="menuitem"]')];
function menuFill() {
  const m = menuEl();
  if (!m || !S) return;
  const st = acctState(),
    em = (HUB && HUB.email) || '',
    local = !HUB || HUB.local,
    admin = !!(window.hubIsAdmin && window.hubIsAdmin());
  m.innerHTML = `<div class="acct-head">${avatar('')}<div class="acct-id"><strong>${esc(uname() || 'Your account')}</strong>${em ? `<span class="acct-mail">${esc(em)}</span>` : ''}<span class="acct-badges"><span class="sg-badge ${st.k === 'local' ? 'plain' : st.k}"><i class="fa-solid fa-${st.ic}" aria-hidden="true"></i> ${st.b}</span>${admin ? '<span class="sg-badge accent">Administrator</span>' : ''}</span></div></div>
  <hr class="sg-menu-sep">
  <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="profile"><i class="fa-solid fa-user" aria-hidden="true"></i> Profile</button>
  ${admin ? '<button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="admin"><i class="fa-solid fa-user-shield" aria-hidden="true"></i> Admin</button>' : ''}
  <button type="button" role="menuitem" class="sg-menu-item" data-a="nav" data-i="settings"><i class="fa-solid fa-gear" aria-hidden="true"></i> Settings</button>
  <hr class="sg-menu-sep">
  ${
    local
      ? `<p class="acct-note"><i class="fa-solid fa-hard-drive" aria-hidden="true"></i><span>Local mode. Your data stays in this browser, so there is nothing to sign out of.</span></p>`
      : `<button type="button" role="menuitem" class="sg-menu-item danger" data-cloud="signout"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Sign out</button>`
  }`;
}
function menuPlace(btn) {
  const m = menuEl(),
    r = btn.getBoundingClientRect(),
    w = Math.min(300, innerWidth - 24);
  m.style.width = w + 'px';
  m.style.top = m.style.bottom = m.style.left = m.style.right = 'auto';
  const up = btn.id === 'side-user';
  m.classList.toggle('up', up);
  if (up) {
    m.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px';
    m.style.bottom = innerHeight - r.top + 8 + 'px';
  } else {
    m.style.top = r.bottom + 8 + 'px';
    m.style.right = Math.max(12, innerWidth - r.right) + 'px';
  }
}
function menuOpen(btn, focusFirst) {
  const m = menuEl();
  if (!m || !S) return;
  menuFill();
  menuFrom = btn;
  m.hidden = false;
  menuPlace(btn);
  btn.setAttribute('aria-expanded', 'true');
  if (focusFirst) {
    const it = menuItems()[0];
    if (it) it.focus();
  }
}
function menuClose(back) {
  const m = menuEl();
  if (!m || m.hidden) return;
  m.hidden = true;
  document.querySelectorAll('[data-acct]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (back && menuFrom) menuFrom.focus();
  menuFrom = null;
}
document.addEventListener('click', e => {
  const m = menuEl(),
    tg = e.target.closest('[data-acct]');
  if (tg) {
    if (!m.hidden && menuFrom === tg) menuClose(false);
    else {
      menuClose(false);
      menuOpen(tg, e.detail === 0);
    }
    return;
  }
  if (!m || m.hidden) return;
  if (m.contains(e.target)) {
    if (e.target.closest('.sg-menu-item')) menuClose(!e.target.closest('[data-a="nav"]'));
    return;
  }
  menuClose(false);
});
document.addEventListener('keydown', e => {
  const m = menuEl();
  if (!m) return;
  const tg = e.target.closest && e.target.closest('[data-acct]');
  if (tg && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault();
    if (m.hidden) menuOpen(tg, false);
    const it = menuItems();
    (e.key === 'ArrowUp' ? it[it.length - 1] : it[0]).focus();
    return;
  }
  if (m.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    menuClose(true);
    return;
  }
  if (e.key === 'Tab') {
    menuClose(false);
    return;
  }
  if (!m.contains(document.activeElement)) return;
  const it = menuItems(),
    n = it.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    it[(n + 1) % it.length].focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    it[(n - 1 + it.length) % it.length].focus();
  } else if (e.key === 'Home') {
    e.preventDefault();
    it[0].focus();
  } else if (e.key === 'End') {
    e.preventDefault();
    it[it.length - 1].focus();
  }
});
window.addEventListener('resize', () => menuClose(false));
