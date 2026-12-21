// Account + real-time sync for Growth Hub (Firebase Authentication + Realtime Database).
// Data lives at users/<uid>/hub. script.js owns the data; this file only moves it and handles the account.
(function () {
  window.__cloud = true;
  var H = window.HUBFB,
    auth = H.auth,
    db = H.db,
    configured = H.state === 'ok';
  var $ = function (id) {
    return document.getElementById(id);
  };
  function note(t, bad) {
    var m = $('acct-msg');
    if (m) {
      m.textContent = t || '';
      m.className = 'sg-field-msg' + (bad ? ' bad' : t ? ' ok' : '');
    }
  }
  var user = null,
    timer = null,
    cardAt = 0;
  // A small summary card (name, last seen, study hours, path progress) that the administrator can list.
  // Only for verified accounts, at most every two minutes, and a refused write never disturbs the app.
  function card() {
    if (!user || !user.emailVerified || !window.hubMemberCard || Date.now() - cardAt < 120000) return;
    cardAt = Date.now();
    try {
      db.ref('profiles/' + user.uid)
        .update(window.hubMemberCard())
        .catch(function () {});
    } catch (_) {}
  }

  function txt(id, t) {
    var e = $(id);
    if (e) e.textContent = t;
  }
  function account() {
    var local = !configured;
    var e;
    if ((e = $('acct-local'))) e.hidden = !local;
    if ((e = $('acct-rows'))) e.hidden = local;
    window.HUBACCT = {
      email: user ? user.email || '' : '',
      verified: local || !user ? null : !!user.emailVerified
    };
    if (window.hubMenu) window.hubMenu();
    document.querySelectorAll('[data-cloud-only]').forEach(function (el) {
      el.hidden = local;
    });
    txt(
      'set-storage-t',
      local
        ? 'Stored in this browser only. Turn on sign-in to sync across devices.'
        : 'Saved to your account and synced across your devices.'
    );
    if ((e = $('set-storage-b'))) {
      e.className = 'sg-badge ' + (local ? 'warn' : 'ok');
      e.textContent = local ? 'Local' : 'Synced';
    }
    if (local) {
      if (H.state === 'offline')
        txt(
          'acct-local-t',
          'Could not load Firebase, so your data is only in this browser for now. Check your connection and reload.'
        );
      return;
    }
    if (!user) return;
    txt('acct-email', user.email || '');
    txt('set-email', user.email || '');
    var v = user.emailVerified;
    if ((e = $('set-verified'))) {
      e.className = 'sg-badge ' + (v ? 'ok' : 'warn');
      e.textContent = v ? 'Verified' : 'Not verified';
    }
    if ((e = $('acct-verified'))) {
      e.className = 'sg-badge ' + (v ? 'ok' : 'warn');
      e.textContent = v ? 'Verified' : 'Not verified';
    }
    if ((e = $('acct-verify-btn'))) e.hidden = v;
    if ((e = $('verifybar'))) e.hidden = v;
    txt('verifybar-t', 'Please confirm your email. We sent a link to ' + (user.email || 'your inbox') + '.');
  }
  window.hubAccount = account;
  window.hubSaveName = function (n) {
    if (!user || !user.updateProfile) return Promise.resolve();
    return Promise.resolve(user.updateProfile({ displayName: n })).catch(function () {});
  };
  function status(s) {
    if (window.hubStatus) window.hubStatus(s);
  }

  if (!configured) {
    account();
    window.hubBoot({ uid: 'local', local: true });
    return;
  }

  var started = false;
  auth.onAuthStateChanged(function (u) {
    if (!u) {
      try {
        if (location.hash) sessionStorage.setItem('hubPendingSync', location.hash);
      } catch (_) {}
      location.replace('login.html');
      return;
    }
    user = u;
    account();
    if (started) return;
    started = true;
    window.hubBoot({
      uid: u.uid,
      name: u.displayName || '',
      email: u.email || '',
      created: (u.metadata && u.metadata.creationTime) || ''
    });
    var node = db.ref('users/' + u.uid + '/hub');
    node.on(
      'value',
      function (snap) {
        window.hubRemote(snap.val());
        status('synced');
        card();
      },
      function () {
        status('error');
      }
    );
    db.ref('.info/connected').on('value', function (s) {
      status(s.val() ? 'synced' : 'offline');
    });
    window.hubPush = function (data) {
      status('saving');
      clearTimeout(timer);
      timer = setTimeout(function () {
        node.set(data).then(
          function () {
            status('synced');
            if (window.hubAcked) window.hubAcked(data);
            card();
          },
          function () {
            status('error');
          }
        );
      }, 250);
    };
  });

  // Account actions answer with a toast; reset and sign out ask first (Soft Glass SGS.act).
  function errMsg(err) {
    return err && err.code === 'auth/too-many-requests'
      ? 'Too many requests. Wait a few minutes and try again.'
      : 'Check your connection and try again.';
  }
  function run(b, o) {
    note('');
    if (window.SGS)
      return window.SGS.act(
        Object.assign(
          {
            button: b,
            error: function (err) {
              return { title: 'That did not work', message: errMsg(err) };
            }
          },
          o
        )
      );
    return Promise.resolve(o.run()).catch(function (err) {
      note(errMsg(err), true);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cloud]');
    if (!b || !user) return;
    var a = b.dataset.cloud;
    if (a === 'verify')
      run(b, {
        run: function () {
          return user.sendEmailVerification();
        },
        success: { title: 'Verification email sent', message: 'Open the link we sent to ' + user.email + '.' }
      });
    else if (a === 'verified')
      run(b, {
        run: function () {
          return user.reload().then(function () {
            user = auth.currentUser;
            account();
            card();
            return user.emailVerified;
          });
        },
        success: function (v) {
          return v
            ? { title: 'Email verified', message: 'Thanks, your email is confirmed.' }
            : {
                type: 'warn',
                title: 'Not verified yet',
                message: 'Open the link in the email, then try again.'
              };
        }
      });
    else if (a === 'reset')
      run(b, {
        confirm: {
          title: 'Send a password reset email?',
          message: 'We will email a link to ' + user.email + ' so you can choose a new password.',
          confirmText: 'Send reset email',
          confirmIcon: 'paper-plane'
        },
        run: function () {
          return auth.sendPasswordResetEmail(user.email);
        },
        success: { title: 'Reset email sent', message: 'Check ' + user.email + ' for the link.' },
        cancelled: false
      });
    else if (a === 'signout')
      run(b, {
        confirm: {
          title: 'Sign out of Growth Hub?',
          message: 'Your data stays safe in your account. You will need to sign in again to see it.',
          tone: 'warn',
          confirmText: 'Sign out',
          confirmIcon: 'right-from-bracket'
        },
        run: function () {
          if (window.hubSignOut) window.hubSignOut();
          return auth.signOut().then(function () {
            location.replace('login.html');
          });
        },
        success: false,
        cancelled: false
      });
  });
})();
