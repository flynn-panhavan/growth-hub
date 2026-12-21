# Security notes

## The `apiKey` in `web/config/firebase-config.js`

GitHub secret scanning flags the Firebase web `apiKey` (`AIza...`). It is not a credential: it only identifies the project and ships in every client bundle. What protects your data is Firebase Authentication and `database.rules.json`. Still, restrict the key so it can only be used by this app.

### Restrict the key (Google Cloud Console)

1. Open https://console.cloud.google.com, select project `growth-hub-880ea`, then **APIs & Services > Credentials**.
2. Open the key named "Browser key" (the one that matches `firebase-config.js`).
3. **Application restrictions:** choose _Websites_ and add:
   - `growth-hub.panha-flynnman.workers.dev/*`
   - `growth-hub-880ea.firebaseapp.com/*` (Firebase's sign-in helper; keep it)
   - `growth-hub-880ea.web.app/*` (only if you also use Firebase Hosting)
   - `localhost:8000/*` (remove if you do not develop locally)
4. **API restrictions:** choose _Restrict key_ and allow only: Identity Toolkit API, Token Service API (Secure Token API), Firebase Realtime Database API (add Firebase Installations API only if the console shows it in use).
5. Save. Changes can take a few minutes.

### Optional: rotate

The old key stays in git history (commit `e13235e`) either way, so restriction matters more than rotation. To rotate: create a new key, put it in `firebase-config.js`, deploy, then delete the old key.

### Close the GitHub alert

After restricting the key, close the alert as **Won't fix** (or **False positive**). Use **Revoked** only if you deleted the key.

## Database rules

`database.rules.json` denies all access by default. A signed-in user can read and write only `users/<their uid>`, and the stored data must have the expected shape (`hub` with a numeric `v`, bounded `goal`, `quote`, and `profile/photo`). Unknown keys under `hub` are refused, and the lengths of path names, step titles, links and notes are limited to the same values the app uses. `npm test` checks that every key the app saves is allowed by these rules, but it cannot run the rules themselves: after you change the file, publish it and test in the Rules Playground (or the emulator), then sign in and save once to confirm nothing is rejected.

## Hosting headers

The policy allows no inline scripts and no inline `<style>` blocks (`style-src 'self'`); only `style="..."` attributes are allowed (`style-src-attr`), because the interface uses them for bars and rings. `npm test` checks that `web/_headers` and `firebase.json` match, that the hash of the one inline script on each page is in the policy, and that no page uses inline event handlers. `scripts/dev-server.py` sends the same headers locally. `sw.js` is served with `Cache-Control: no-cache` so updates reach people quickly.

The site is served from Cloudflare Workers (https://growth-hub.panha-flynnman.workers.dev), which reads `web/_headers`. `firebase.json` carries the same headers for anyone who deploys to Firebase Hosting instead. Keep the two in sync. Both send a Content-Security-Policy and other headers when deployed. If you add a new script host or inline script, update the policy (inline script is allowed by hash, so editing the appearance snippet in the HTML requires recomputing that hash).

## Other checks

- Authentication > Settings > **Authorized domains**: add `growth-hub.panha-flynnman.workers.dev` (needed for verification and password-reset links) and remove domains you do not use.
- Consider enabling **Firebase App Check** to block calls that do not come from your app.
- Review Authentication > Users and Cloud usage metrics for anything unexpected.
