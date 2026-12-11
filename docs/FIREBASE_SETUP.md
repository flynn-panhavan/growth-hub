# Firebase setup (sign-in and real-time sync)

Growth Hub uses Firebase Authentication (email and password) and the Realtime Database. Each person's data is stored at `users/<their uid>/hub`, and only that person can read or write it. Until you finish steps 1 to 4, the app runs in **local mode** (no sign-in, data only in this browser).

## 1. Create the project
1. Go to https://console.firebase.google.com and click **Add project**.
2. **Build > Authentication > Get started > Sign-in method > Email/Password > Enable** (leave "Email link" off).
3. **Build > Realtime Database > Create database**. Pick a location, then start in **locked mode**.

## 2. Paste the security rules
Realtime Database > **Rules** tab: click in the editor, press Ctrl+A, then Delete so it is empty, and type or paste the contents of `database.rules.json` (in the project root). Click **Publish**. If a red dot shows beside a line, hover over it to read the message, then delete the whole text and paste again (copying from some apps adds hidden characters).

## 3. Add the web app config
1. Project settings (gear) > General > **Your apps** > Web (`</>`) > register an app.
2. Copy the values from `firebaseConfig` into the matching lines of `web/config/firebase-config.js` (keep the `var firebaseConfig = { ... };` format). Check that `databaseURL` is there (it is shown once the database exists; add it by hand if missing).

## 4. Open it
`index.html` and `login.html` work when you double-click them (a `file:///` address). Email and password sign-in is expected to work from a file, but Firebase does not officially support `file://`. If sign-in shows "does not work from this address" or any other odd error, use a web address instead:
- **On your computer:** open a terminal in the `web` folder and run `python3 -m http.server 8000`, then open http://localhost:8000/login.html. `localhost` is already allowed by Firebase.
- **Online (free):** install the Firebase CLI, run `firebase login`, `firebase init hosting` (public folder: `web`), then `firebase deploy`. Your site is at `https://<project>.web.app`, already allowed.
- Any other domain: add it in Authentication > Settings > **Authorized domains**.

## 5. Point the tracker extension at it
In the extension popup > Growth Hub address, paste the new address (for example `http://localhost:8000/index.html`) and press Save address. If you are signed out when the extension sends study time, Growth Hub asks you to sign in and then imports it.

## How it behaves
- **Create account:** name, email, password (8+ characters). A confirmation email is sent. You can use the app straight away; a yellow bar reminds you to confirm. "I have verified" refreshes the status.
- **Sign in / sign out / forgot password:** on the sign-in page and in Settings > Account.
- **Real time:** the top bar shows Synced, Saving, Offline or Not saved. A change on one device appears on your other open devices within a second. Offline changes are kept in the browser and sent when you reconnect.
- **Your existing data:** data already saved in this browser (before accounts) moves into the first account that signs in here.
- **Two devices editing at once:** the last change wins.

## Checking the rules
In the Rules tab, use **Rules Playground** to confirm a signed-out read of `/users/anything` is denied, and that a signed-in user can read and write only their own `/users/<uid>`.

## 6. Lock down the API key (do this once)
A Firebase web `apiKey` is not a secret, but it should be restricted so it cannot be used for anything else. See [`../SECURITY.md`](../SECURITY.md) for the full checklist. In short: Google Cloud Console > APIs & Services > Credentials > open the key > set **Website restrictions** (HTTP referrers) and **API restrictions**.
