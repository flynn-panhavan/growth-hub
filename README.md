# Growth Hub

A personal study dashboard with a built-in study timer. An optional Chrome extension can time sessions elsewhere and send them to the dashboard.

Built for self-learners (cybersecurity, English, and similar) who want one place to see study time, daily focus and study progress.

## Screenshots

| Dashboard                                                                              | Learning Path                                                                      |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![Dashboard with daily focus, streak and weekly chart](docs/screenshots/dashboard.png) | ![Learning Path roadmap with phases and steps](docs/screenshots/learning-path.png) |
| **Study**                                                                              | **Settings**                                                                       |
| ![Study page with history and charts](docs/screenshots/study.png)                      | ![Settings with backup and CSV export](docs/screenshots/settings.png)              |

## Features

**Dashboard (`web/`)**

- **Daily focus:** set the one thing that matters today, plus a task list.
- **Learning Path:** build your own roadmap with phases and steps (topics, courses, labs, projects, practice, exams), each with a status, time estimate, link and notes. Start from a template (IT foundation, Cybersecurity SOC analyst, Networking CCNA) or a blank page. Roadmap and Outline layouts, filters, progress, "you are here" marker, target date with weekly-hours hint, reorder and move steps between phases, duplicate and delete with undo. Import your own path from a Markdown or JSON file (templates included).
- **Study timer:** start, pause and stop a timer in the app. A running timer shows in the top bar on every page and keeps counting if you close the tab. The extension is optional.
- **Insights:** your best time of day, average study per weekday and a 12-week trend.
- **Study log:** sessions by source (TryHackMe, Hack The Box, LetsDefend, Cisco NetAcad, YouTube, English practice), with search, filter, a 7-day chart and a weekly goal.
- **Streaks and stats:** current streak, best streak, best week, and a source breakdown.
- **Profile:** photo, headline, target role, target date, location and bio.
- **Accounts and sync:** email and password sign-in, with real-time sync across devices through Firebase. Each part of your data (sessions, tasks, paths, ...) is merged on its own, so an offline change on one device is not lost when another device saves. Works without Firebase in local mode.
- **Backup, restore and export:** download or restore all your data as JSON (with undo), or export study sessions and learning paths as CSV for Excel or Google Sheets.
- **Get started checklist:** three first steps on the dashboard for new users (name, first session, first path).
- **Works offline and installs like an app:** once visited, the app opens without internet, and your browser can install it (PWA).
- **Appearance:** light, dark or system theme, four accent colours and a calm-motion option.

**Tracker extension (`extension/`)**

- A manual timer: pick a site, press Start, Pause or Stop.
- Today and This week cards with a weekly goal.
- One-press send of your saved time to your open Growth Hub tab, with a confirmed-send check.

## Architecture

```
┌────────────────────┐   URL hash (#sync=…)   ┌─────────────────────────┐
│  Chrome extension  │ ─────────────────────▶ │  Web dashboard          │
│  manual timer      │ ◀── page title confirm │  plain HTML / CSS / JS  │
│  chrome.storage    │                        │  localStorage (local)   │
└────────────────────┘                        └───────────┬─────────────┘
                                                          │ optional
                                                          ▼
                                              Firebase Auth + Realtime Database
                                              users/<uid>  (owner read/write only)
```

- No build step and no framework. Everything is plain static files. (Node is only needed for the developer tools: tests, lint and formatting.)
- The extension talks to the dashboard through the page address, so it needs no server and no extra permissions beyond `storage`, `alarms` and `tabs`.
- Each signed-in user's data lives at `users/<uid>`, and `database.rules.json` allows only that user to read or write it.

## Tech stack

| Area          | Technology                                                           |
| ------------- | -------------------------------------------------------------------- |
| Frontend      | HTML, CSS, vanilla JavaScript                                        |
| Theme         | Soft Glass (bundled, works offline: fonts and Font Awesome included) |
| Auth and data | Firebase Authentication, Firebase Realtime Database                  |
| Hosting       | Firebase Hosting (optional) or any static server                     |
| Extension     | Chrome Manifest V3                                                   |

## Project structure

```
growth-hub/
├── README.md, CHANGELOG.md, SECURITY.md
├── firebase.json              Hosting (public folder: web) and database rules path
├── database.rules.json        Realtime Database security rules
├── package.json               Developer tools only: tests, lint, format
├── tests/                     Automated tests (run the real app in jsdom)
├── scripts/dev-server.py      Local server that sends the same security headers as production
├── .github/workflows/ci.yml   Runs format check, lint and tests on every push
├── docs/
│   ├── FIREBASE_SETUP.md      Step-by-step Firebase setup
│   └── screenshots/
├── web/                       The website (Firebase "public" folder)
│   ├── index.html             Dashboard
│   ├── login.html             Sign in
│   ├── manifest.webmanifest, sw.js   Installable app and offline support
│   ├── config/firebase-config.js   Your Firebase web config
│   └── assets/                css, js, icons, vendor/soft-glass
└── extension/                 Chrome extension "Growth Hub Tracker"
    ├── manifest.json
    ├── background.js
    ├── popup/
    ├── icons/
    └── vendor/soft-glass/     Copy of the theme (an extension cannot read outside its folder)
```

## Quick start

**Requirements:** a modern browser, Python 3 (or any static file server), and Google Chrome for the extension. A Firebase project is optional.

1. **Run the website**

   ```bash
   python3 scripts/dev-server.py 8000
   ```

   (or `npm run serve`). Any static server also works, for example `cd web && python3 -m http.server 8000`, but the script above also sends the production security headers, so a policy mistake shows up while you develop.

   Open <http://localhost:8000/index.html>. With no Firebase config it runs in **local mode**: no sign-in, data stays in this browser.

2. **Turn on sign-in and sync (optional)**

   Follow [`docs/FIREBASE_SETUP.md`](docs/FIREBASE_SETUP.md), then put your config in `web/config/firebase-config.js` and open `login.html`.

3. **Install the extension**

   Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the `extension/` folder. In the popup, paste your dashboard address (for example `http://localhost:8000/index.html`) and press **Save address**.

## Development

You only need Node 22+ for the tools below. The app itself has no build step.

```bash
npm install        # once
npm run check      # format check + lint + tests (also runs on every push in GitHub Actions)
npm test           # tests only
npm run format     # format code with Prettier
```

- **Tests** (`tests/`) start the real `index.html` and its scripts in jsdom. They cover sync merging, data cleaning, streaks, imports, every page, the Learning Path, CSV export, and consistency checks for the database rules, security headers and offline file list.
- **Code layout:** `web/assets/js/` has one file per area (`core`, `data`, `sync`, `dash`, `study`, `timer`, `insights`, `account`, `profile`, `tracker`, `export`, `actions`, `app`, `path`, `path-import`). They are plain scripts that share one global scope and load in the order listed in `index.html`. `eslint.config.js` reads those files, so a misspelled shared name is caught.
- **Releasing:** bump `version` in `package.json` and `VERSION` in `web/sw.js` (a test checks they match), and add a line to `CHANGELOG.md`.

## Deploy

```bash
npm install -g firebase-tools
firebase login
firebase deploy
```

`firebase.json` already serves `web/` and publishes `database.rules.json`. Your site will be at `https://<project-id>.web.app`. Update the address saved in the extension to match.

## Privacy and security

- **Local mode:** nothing leaves your browser.
- **Cloud mode:** your data is stored under your own user ID in Firebase, and the rules block every other user and all signed-out access.
- **Extension:** stores only date, site name and seconds on your device. The `tabs` permission is used to find your open dashboard tab and read its title to confirm a send.
- **Firebase web config:** the values in `firebase-config.js` identify your project and are not secrets. Protection comes from Authentication and the database rules. For extra safety, restrict the API key to your domains in Google Cloud Console (APIs & Services > Credentials), and keep **Authorized domains** limited to the ones you use.

## Documentation

- [Firebase setup](docs/FIREBASE_SETUP.md)
- [Web app notes](web/README.md)
- [Extension notes](extension/README.md)

## Roadmap ideas

- Learning Path: link study sessions to steps, flashcards per step, share or export a single path.
- Publish the extension to the Chrome Web Store.
- Show per-item change times so two devices editing the same list can merge item by item.

## Credits

UI built with the Soft Glass theme and [Font Awesome Free](https://fontawesome.com/license/free) icons (license in `vendor/`). Fonts: Plus Jakarta Sans, JetBrains Mono, Noto Sans Khmer.

## License

No license has been chosen yet. Add a `LICENSE` file (for example MIT) before accepting contributions.
