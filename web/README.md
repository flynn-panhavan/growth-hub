# Growth Hub: Web App

The dashboard half of [Growth Hub](../README.md). Static HTML, CSS and vanilla JavaScript with no build step.

## Run it

```bash
cd web
python3 -m http.server 8000
# open http://localhost:8000/index.html
```

You can also double-click `index.html`, but Firebase sign-in is not officially supported from `file://`. Serve over http if sign-in misbehaves.

**Modes**

| Mode | When | Data |
|---|---|---|
| Local | `config/firebase-config.js` still has placeholder values | Saved in this browser only, no sign-in |
| Cloud | Valid Firebase config added | Saved to your account and synced in real time |

Setup steps: [`../docs/FIREBASE_SETUP.md`](../docs/FIREBASE_SETUP.md).

## Pages

| Page | What it does |
|---|---|
| **Dashboard** | Today's focus, task list, streak, 7-day total against your weekly goal, recent study, next certificate, motto |
| **Study** | Built-in study timer (also shown in the top bar while running), log sessions by source, search and filter history, weekly chart, best streak and best week, source breakdown, manual import from the tracker, insights (best time of day, average per weekday, 12-week trend) |
| **Career** | Job applications by status, certificates with target dates, CV and profile readiness checklist |
| **Profile** | Photo, name, headline, target role, target date, location, bio, progress snapshot, email verification status |
| **Settings** | Appearance (theme, accent, motion), weekly goal and motto, account and security (signed-in email, verified status, reset password, sign out on this device), data and privacy (backup, restore), danger zone |
| **Login** | Create account, sign in, forgot password |

## Code map

| File | Purpose |
|---|---|
| `index.html`, `login.html` | Page shells |
| `assets/js/script.js` | App state, views, rendering, backup and restore, tracker import |
| `assets/js/cloud.js` | Real-time sync and save status (Synced, Saving, Offline) |
| `assets/js/login.js` | Sign-in page logic |
| `assets/js/firebase-init.js` | Firebase initialisation |
| `config/firebase-config.js` | Your Firebase web config |
| `assets/css/style.css` | Growth Hub rules on top of the theme |
| `assets/vendor/soft-glass/` | Soft Glass theme, fonts and Font Awesome (offline) |
| `assets/icons/` | Favicon and app icons |

## Data

- Local copy: `localStorage`. Cloud copy: `users/<uid>` in the Realtime Database, protected by `../database.rules.json`.
- A change on one device appears on your other open devices within about a second. Offline changes are kept and sent when you reconnect. If two devices edit at once, the last change wins.
- Data saved in the browser before you had an account moves into the first account that signs in.
- **Backup:** Settings > Data and privacy downloads `growth-hub-backup-YYYY-MM-DD.json`. Restore replaces current data after confirmation and offers an undo.

## Receiving study time from the extension

The extension opens your dashboard address with a `#sync=` payload. The page imports the sessions, skips duplicates, and sets its tab title so the extension can confirm delivery. If you are signed out, the dashboard asks you to sign in, then imports. A manual paste import is available on the Study page as a fallback.

## Security

See [`../SECURITY.md`](../SECURITY.md) for restricting the Firebase API key, database rules and hosting headers.

## Deploying

`../firebase.json` publishes this folder to Firebase Hosting (`firebase deploy` from the project root).
