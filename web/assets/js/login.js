// Sign in, create account and password reset (Firebase Authentication, email + password).
(function () {
  var H = window.HUBFB, auth = H.auth, ok_ = H.state === "ok";
  var $ = function (id) { return document.getElementById(id); };
  var ERR = {
    "auth/invalid-credential": "That email or password is not right. Check them and try again.",
    "auth/wrong-password": "That email or password is not right. Check them and try again.",
    "auth/user-not-found": "That email or password is not right. Check them and try again.",
    "auth/invalid-login-credentials": "That email or password is not right. Check them and try again.",
    "auth/invalid-email": "Enter a valid email address, like you@example.com.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/weak-password": "Choose a stronger password with at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes, then try again.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/operation-not-supported-in-this-environment": "Sign-in does not work from this address. Open the page from http://localhost (see FIREBASE_SETUP.md).",
    "auth/operation-not-allowed": "Email and password sign-in is turned off. Turn it on in the Firebase console (Authentication > Sign-in method).",
    "auth/unauthorized-domain": "This address is not allowed yet. Add it under Authentication > Settings > Authorized domains."
  };
  function say(t, ok) {
    var m = $("msg"); m.hidden = !t; m.className = "sg-note " + (ok ? "ok" : "danger");
    m.querySelector("i").className = "fa-solid " + (ok ? "fa-circle-check" : "fa-circle-exclamation");
    m.setAttribute("role", ok ? "status" : "alert"); $("msg-t").textContent = t || "";
  }
  function toast(type, title, message) { if (window.SGS) window.SGS.toast({ type: type, title: title, message: message }); }
  function fail(e) { var t = ERR[e && e.code] || "Something went wrong (" + ((e && e.code) || "unknown") + "). Please try again."; say(t, false); toast("danger", "That did not work", t); }
  var okEmail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  var go = function (fresh) { try { sessionStorage.setItem("hubWelcome", fresh === true ? "new" : "1"); } catch (_) {} location.replace("index.html"); };
  var busy = function (btn, on) { btn.disabled = on; btn.setAttribute("aria-busy", String(on)); };

  function tab(i) {
    $("tabs").dataset.i = String(i);
    $("tab-in").setAttribute("aria-selected", String(i === 0)); $("tab-up").setAttribute("aria-selected", String(i === 1));
    $("form-in").hidden = i !== 0; $("form-up").hidden = i !== 1; say("");
    $(i ? "up-name" : "in-email").focus();
  }
  $("tab-in").onclick = function () { tab(0); };
  $("tab-up").onclick = function () { tab(1); };

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-eye]"); if (!b) return;
    var f = $(b.dataset.eye), show = f.type === "password";
    f.type = show ? "text" : "password"; b.setAttribute("aria-pressed", String(show));
    b.setAttribute("aria-label", show ? "Hide password" : "Show password");
    b.querySelector("i").className = "fa-solid " + (show ? "fa-eye-slash" : "fa-eye");
  });

  if (!ok_) {
    $("setup-note").hidden = false;
    if (H.state === "offline") $("setup-note").querySelector("div").innerHTML = "<b>Could not load Firebase.</b> Check your internet connection and reload the page.";
    ["form-in", "form-up"].forEach(function (f) { $(f).addEventListener("submit", function (e) { e.preventDefault(); say(H.state === "offline" ? "Could not reach Firebase. Check your connection and reload." : "Add your Firebase config first. See FIREBASE_SETUP.md."); }); });
    return;
  }

  var off = auth.onAuthStateChanged(function (u) { off(); if (u) location.replace("index.html"); });

  $("form-in").addEventListener("submit", function (e) {
    e.preventDefault(); say("");
    var email = $("in-email").value.trim(), pw = $("in-pw").value;
    if (!okEmail(email)) { say(ERR["auth/invalid-email"]); $("in-email").focus(); return; }
    if (!pw) { say("Enter your password."); $("in-pw").focus(); return; }
    busy($("btn-in"), true);
    auth.signInWithEmailAndPassword(email, pw).then(function () { go(); }, function (err) { fail(err); busy($("btn-in"), false); });
  });

  $("form-up").addEventListener("submit", function (e) {
    e.preventDefault(); say("");
    var name = $("up-name").value.trim(), email = $("up-email").value.trim(), pw = $("up-pw").value;
    if (!name) { say("Enter your name."); $("up-name").focus(); return; }
    if (!okEmail(email)) { say(ERR["auth/invalid-email"]); $("up-email").focus(); return; }
    if (pw.length < 8) { say(ERR["auth/weak-password"]); $("up-pw").focus(); return; }
    if (pw !== $("up-pw2").value) { say("The two passwords do not match."); $("up-pw2").focus(); return; }
    busy($("btn-up"), true);
    auth.createUserWithEmailAndPassword(email, pw).then(function (c) {
      var u = c.user, skip = function () {};
      return Promise.resolve(u.updateProfile({ displayName: name })).catch(skip)
        .then(function () { return u.sendEmailVerification(); }).catch(skip).then(function () { go(true); });
    }, function (err) { fail(err); busy($("btn-up"), false); });
  });

  $("forgot").onclick = function () {
    var email = $("in-email").value.trim();
    if (!okEmail(email)) { say("Type your email above first, then press Forgot your password."); toast("warn", "Enter your email first", "Type it in the email box, then press Forgot your password."); $("in-email").focus(); return; }
    var send = function () { return auth.sendPasswordResetEmail(email); };
    if (!window.SGS) { send().then(function () { say("If an account exists for " + email + ", we sent a link to reset the password.", true); }, fail); return; }
    window.SGS.act({ button: $("forgot"),
      confirm: { title: "Send a password reset email?", message: "If an account exists for " + email + ", we will email a link to choose a new password.", confirmText: "Send reset email", confirmIcon: "paper-plane" },
      run: send, success: { title: "Check your email", message: "If an account exists for " + email + ", the reset link is on its way." },
      error: function (err) { return { title: "That did not work", message: ERR[err && err.code] || "Check your connection and try again." }; }, cancelled: false });
  };
})();
