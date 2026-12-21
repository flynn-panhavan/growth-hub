// Starts Firebase once for every page. Classic scripts (not modules), so it also works when index.html is opened as a file.
// Sets window.HUBFB = { state: "ok" | "unconfigured" | "offline", auth, db }.
(function () {
  var cfg = window.firebaseConfig || {};
  var filled = !/YOUR_/.test(JSON.stringify(cfg));
  var H = (window.HUBFB = { state: 'unconfigured', auth: null, db: null });
  if (!filled) return;
  if (!window.firebase || !firebase.auth || !firebase.database) {
    H.state = 'offline';
    return;
  }
  try {
    firebase.initializeApp(cfg);
    H.auth = firebase.auth();
    H.db = firebase.database();
    H.state = 'ok';
  } catch (e) {
    H.state = 'unconfigured';
    H.error = e;
  }
})();
