// Account + real-time sync for Growth Hub (Firebase Authentication + Realtime Database).
// Data lives at users/<uid>/hub. Uses key-level update() diffs so independent edits
// across devices (e.g., tasks on phone, study logs on laptop) do not overwrite each other.
(function () {
  window.__cloud = true;
  var H = window.HUBFB, auth = H.auth, db = H.db, configured = H.state === "ok";
  var $ = function (id) { return document.getElementById(id); };
  function note(t, bad) {
    var m = $("acct-msg");
    if (m) { m.textContent = t || ""; m.className = "sg-field-msg" + (bad ? " bad" : t ? " ok" : ""); }
  }
  var user = null, timer = null, lastSnapshot = null;

  function txt(id, t) { var e = $(id); if (e) e.textContent = t; }
  function account() {
    var local = !configured;
    var e;
    if ((e = $("acct-local"))) e.hidden = !local;
    if ((e = $("acct-rows"))) e.hidden = local;
    window.HUBACCT = { email: user ? user.email || "" : "", verified: local || !user ? null : !!user.emailVerified };
    if (window.hubMenu) window.hubMenu();
    document.querySelectorAll("[data-cloud-only]").forEach(function (el) { el.hidden = local; });
    txt("set-storage-t", local ? "Stored in this browser only. Turn on sign-in to sync across devices." : "Saved to your account and synced across your devices.");
    if ((e = $("set-storage-b"))) { e.className = "sg-badge " + (local ? "warn" : "ok"); e.textContent = local ? "Local" : "Synced"; }
    if (local) {
      if (H.state === "offline") txt("acct-local-t", "Could not load Firebase, so your data is only in this browser for now. Check your connection and reload.");
      return;
    }
    if (!user) return;
    txt("acct-email", user.email || "");
    txt("set-email", user.email || "");
    var v = user.emailVerified;
    if ((e = $("set-verified"))) { e.className = "sg-badge " + (v ? "ok" : "warn"); e.textContent = v ? "Verified" : "Not verified"; }
    if ((e = $("acct-verified"))) { e.className = "sg-badge " + (v ? "ok" : "warn"); e.textContent = v ? "Verified" : "Not verified"; }
    if ((e = $("acct-verify-btn"))) e.hidden = v;
    if ((e = $("verifybar"))) e.hidden = v;
    txt("verifybar-t", "Please confirm your email. We sent a link to " + (user.email || "your inbox") + ".");
  }
  window.hubAccount = account;
  window.hubSaveName = function (n) {
    if (!user || !user.updateProfile) return Promise.resolve();
    return Promise.resolve(user.updateProfile({ displayName: n })).catch(function () {});
  };
  function status(s) { if (window.hubStatus) window.hubStatus(s); }

  // Build a minimal top-level patch so untouched sections are preserved on remote.
  function diffHub(prev, next) {
    var patch = {};
    var changed = false;
    var keys = {};
    Object.keys(prev || {}).forEach(function (k) { keys[k] = true; });
    Object.keys(next || {}).forEach(function (k) { keys[k] = true; });
    Object.keys(keys).forEach(function (k) {
      if (k === "v") return;
      var a = JSON.stringify(prev ? prev[k] : undefined);
      var b = JSON.stringify(next[k]);
      if (a !== b) {
        patch[k] = next[k] === undefined ? null : next[k];
        changed = true;
      }
    });
    if (changed) patch.v = next.v || 1;
    return changed ? patch : null;
  }

  if (!configured) { account(); window.hubBoot({ uid: "local", local: true }); return; }

  var started = false;
  auth.onAuthStateChanged(function (u) {
    if (!u) {
      try { if (location.hash && /^#sync=/.test(location.hash)) sessionStorage.setItem("hubPendingSync", location.hash); } catch (_) {}
      location.replace("login.html"); return;
    }
    user = u; account();
    if (started) return; started = true;
    window.hubBoot({ uid: u.uid, name: u.displayName || "", email: u.email || "", created: (u.metadata && u.metadata.creationTime) || "" });
    var node = db.ref("users/" + u.uid + "/hub");
    node.on("value", function (snap) {
      var val = snap.val();
      lastSnapshot = val ? JSON.parse(JSON.stringify(val)) : null;
      window.hubRemote(val);
      status("synced");
    }, function () { status("error"); });
    db.ref(".info/connected").on("value", function (s) { status(s.val() ? "synced" : "offline"); });
    window.hubPush = function (data) {
      status("saving"); clearTimeout(timer);
      timer = setTimeout(function () {
        var req;
        if (!lastSnapshot) {
          req = node.set(data);
        } else {
          var patch = diffHub(lastSnapshot, data);
          if (!patch) { status("synced"); return; }
          req = node.update(patch);
        }
        req.then(function () {
          lastSnapshot = JSON.parse(JSON.stringify(data));
          status("synced");
        }, function () { status("error"); });
      }, 250);
    };
  });

  // Account actions answer with a toast; reset and sign out ask first (Soft Glass SGS.act).
  function errMsg(err) {
    return err && err.code === "auth/too-many-requests"
      ? "Too many requests. Wait a few minutes and try again."
      : "Check your connection and try again.";
  }
  function run(b, o) {
    note("");
    if (window.SGS) return window.SGS.act(Object.assign({ button: b, error: function (err) { return { title: "That did not work", message: errMsg(err) }; } }, o));
    return Promise.resolve(o.run()).catch(function (err) { note(errMsg(err), true); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cloud]"); if (!b || !user) return;
    var a = b.dataset.cloud;
    if (a === "verify") run(b, { run: function () { return user.sendEmailVerification(); },
      success: { title: "Verification email sent", message: "Open the link we sent to " + user.email + "." } });
    else if (a === "verified") run(b, { run: function () { return user.reload().then(function () { user = auth.currentUser; account(); return user.emailVerified; }); },
      success: function (v) { return v ? { title: "Email verified", message: "Thanks, your email is confirmed." } : { type: "warn", title: "Not verified yet", message: "Open the link in the email, then try again." }; } });
    else if (a === "reset") run(b, {
      confirm: { title: "Send a password reset email?", message: "We will email a link to " + user.email + " so you can choose a new password.", confirmText: "Send reset email", confirmIcon: "paper-plane" },
      run: function () { return auth.sendPasswordResetEmail(user.email); },
      success: { title: "Reset email sent", message: "Check " + user.email + " for the link." }, cancelled: false });
    else if (a === "signout") run(b, {
      confirm: { title: "Sign out of Growth Hub?", message: "Your data stays safe in your account. You will need to sign in again to see it.", tone: "warn", confirmText: "Sign out", confirmIcon: "right-from-bracket" },
      run: function () { if (window.hubSignOut) window.hubSignOut(); return auth.signOut().then(function () { location.replace("login.html"); }); },
      success: false, cancelled: false });
  });
})();
