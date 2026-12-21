// Paste YOUR Firebase web app config here (Firebase console > Project settings > General > Your apps > Web app > Config).
// These values are not secrets: access is protected by Authentication and by database.rules.json.
// GitHub's secret scanner flags the apiKey anyway. Restrict it in Google Cloud Console (see SECURITY.md); do not rely on hiding it.
// Until you replace the YOUR_... values, Growth Hub runs in local mode (data only in this browser, no sign-in).
var firebaseConfig = {
  apiKey: "AIzaSyDhaHeuxJR7Q-3lhRT2pk8n1JzYRwhjWcY",
  authDomain: "growth-hub-880ea.firebaseapp.com",
  databaseURL: "https://growth-hub-880ea-default-rtdb.firebaseio.com/",
  projectId: "growth-hub-880ea",
  appId: "1:236680759379:web:ae5c75615c3e0a26819ea6",
};

// The administrator account: only a signed-in account with this VERIFIED email sees the Admin page.
// Hiding the page is not security. The same address is in database.rules.json, and the rules are what protect the data.
var HUB_ADMIN_EMAIL = "panha.flynnman@gmail.com";
