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

| Mode  | When                                                     | Data                                          |
| ----- | -------------------------------------------------------- | --------------------------------------------- |
| Local | `config/firebase-config.js` still has placeholder values | Saved in this browser only, no sign-in        |
| Cloud | Valid Firebase config added                              | Saved to your account and synced in real time |

Setup steps: [`../docs/FIREBASE_SETUP.md`](../docs/FIREBASE_SETUP.md).

## Pages

| Page          | What it does                                                                                                                                                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard** | Today's focus, task list, streak, 7-day total against your weekly goal, recent study, motto                                                                                                                                                                                   |
| **Path**      | Your learning roadmaps: phases and steps with status, estimates, links and notes. Templates or blank, Roadmap and Outline layouts, edit mode to add, rename, reorder and delete, progress and target date                                                                     |
| **Study**     | Built-in study timer (also shown in the top bar while running), log sessions by source, search and filter history, weekly chart, best streak and best week, source breakdown, manual import from the tracker, insights (best time of day, average per weekday, 12-week trend) |
| **Profile**   | Photo, name, headline, target role, target date, location, bio, progress snapshot, email verification status                                                                                                                                                                  |
| **Settings**  | Appearance (theme, accent, motion), weekly goal and motto, account and security (signed-in email, verified status, reset password, sign out on this device), data and privacy (backup, restore), danger zone                                                                  |
| **Login**     | Create account, sign in, forgot password                                                                                                                                                                                                                                      |

## Code map

| File                                 | Purpose                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `index.html`, `login.html`           | Page shells                                                                                      |
| `assets/js/core.js`                  | Helpers, app state `S`, saving and loading, toasts and confirmations                             |
| `assets/js/data.js`                  | Cleans profile and backup data before use                                                        |
| `assets/js/sync.js`                  | Cloud merge (per section), dirty tracking, sync badge                                            |
| `assets/js/dash.js`                  | Dashboard page and the Get started checklist                                                     |
| `assets/js/study.js`                 | Study page: charts, history, log form                                                            |
| `assets/js/timer.js`, `insights.js`  | Built-in timer, insight panels                                                                   |
| `assets/js/account.js`, `profile.js` | Account menu and sidebar card, Profile page                                                      |
| `assets/js/tracker.js`               | Import of sessions from the extension                                                            |
| `assets/js/export.js`                | CSV export                                                                                       |
| `assets/js/actions.js`               | Click, change, input and submit handlers                                                         |
| `assets/js/app.js`                   | Page list, `render()`, start-up, service worker registration                                     |
| `assets/js/cloud.js`                 | Real-time sync and save status (Synced, Saving, Offline)                                         |
| `assets/js/path.js`                  | Learning Path page: data cleaning, templates, roadmap and outline views, editors, dashboard card |
| `assets/js/path-import.js`           | Import a path from Markdown or JSON (templates in `assets/templates/`)                           |
| `assets/js/admin.js`                 | Admin page (administrator only): member list from `profiles`, CSV export, rules to publish       |
| `assets/js/login.js`                 | Sign-in page logic                                                                               |
| `assets/js/firebase-init.js`         | Firebase initialisation                                                                          |
| `config/firebase-config.js`          | Your Firebase web config                                                                         |
| `assets/css/style.css`               | Growth Hub rules on top of the theme                                                             |
| `assets/vendor/soft-glass/`          | Soft Glass theme, fonts and Font Awesome (offline)                                               |
| `assets/icons/`                      | Favicon and app icons                                                                            |
| `manifest.webmanifest`, `sw.js`      | Installable app and offline support (bump `VERSION` in `sw.js` when you deploy)                  |

## Data

- Local copy: `localStorage`. Cloud copy: `users/<uid>` in the Realtime Database, protected by `../database.rules.json`.
- A change on one device appears on your other open devices within about a second. Offline changes are kept (also after a reload) and sent when you reconnect. Data is merged one section at a time (goal, tasks, sessions, learning paths, ...): the newest change to a section wins, a change that was not sent yet is never overwritten by another device, and if two devices changed the same list of sessions or tasks, both lists are combined. The one case that still keeps only one version is two devices editing the same learning path while offline: the copy from the device that reconnects first is kept.
- Data saved in the browser before you had an account moves into the first account that signs in.
- **Backup:** Settings > Data and privacy downloads `growth-hub-backup-YYYY-MM-DD.json`; the same page exports study sessions and learning paths as CSV. Restore replaces current data after confirmation and offers an undo.

## Receiving study time from the extension

The extension opens your dashboard address with a `#sync=` payload. The page imports the sessions, skips duplicates, and sets its tab title so the extension can confirm delivery. If you are signed out, the dashboard asks you to sign in, then imports. A manual paste import is available on the Study page as a fallback.

## Security

See [`../SECURITY.md`](../SECURITY.md) for restricting the Firebase API key, database rules and hosting headers.

## Deploying

`../firebase.json` publishes this folder to Firebase Hosting (`firebase deploy` from the project root).
