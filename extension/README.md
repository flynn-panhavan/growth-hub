# Growth Hub Tracker (Chrome extension)

A manual study timer for [Growth Hub](../README.md). Pick a site, press Start, and send your study time to your dashboard. Manifest V3, version 1.5.0.

## Install (developer mode)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this `extension/` folder.
3. Pin the extension so the toolbar badge is visible.

## Set up

1. Open the popup, then **Growth Hub address**.
2. Paste the page address of your dashboard (for example `http://localhost:8000/index.html` or `https://<project>.web.app/index.html`) and click **Save address**.
3. Choose what happens after you press Stop (see below).

## Use

1. Choose a study site, or add your own. Defaults: tryhackme.com, hackthebox.com, letsdefend.io, netacad.com, youtube.com, English practice.
2. Press **Start**. Use **Pause** and **Resume** as needed.
3. Press **Stop and save**. Time is saved per day and per site.
4. Time is sent to Growth Hub according to your setting.

The toolbar badge shows elapsed minutes while running, `II` while paused, and a check mark after a confirmed send. The popup's **Today** and **This week** cards track progress against your weekly goal (Settings > Study, default 10 hours).

### "After I press Stop"

| Option | Behaviour |
|---|---|
| Send to my open Growth Hub tab | Updates the tab you already have open, in the background. No new tab. |
| Send, and open Growth Hub if it is closed | Same, but opens the dashboard if needed. |
| Do nothing | You press **Send to Growth Hub** yourself. |

The popup shows the status: Sending, Sent and confirmed, or the problem. The dashboard also shows a short message and **Last sync**. Sessions from the last 90 days are sent each time, and the dashboard skips ones it already has.

## Popup layout

The popup has three tabs and a footer that is always visible.

- **Timer:** status, large clock, Start / Pause / Stop, site picker, and Today and This week cards.
- **Activity:** week total, streak, a daily bar chart with the average per day, top sites this week, and today's sessions.
- **Settings:** grouped into Study, Growth Hub sync, Appearance, Your data and a Danger zone.
- **Footer:** shows the last send status and a **Send** button on every tab.

## Settings

| Group | Options |
|---|---|
| Study | Weekly goal, week range (last 7 days or Monday to Sunday), shortest session that is saved (10 s, 30 s, 1 min, 5 min), toolbar badge on or off |
| Growth Hub sync | Dashboard address (save, open), what happens after Stop |
| Appearance | Theme (System, Light, Dark), accent colour, motion |
| Your data | Export a JSON backup, import one (merged, never double counted), copy data for the Growth Hub Study backup box |
| Danger zone | Clear study history (asks first, with Undo). Sites and settings are kept. |

All are saved on your device.

## Keyboard shortcut

**Alt+Shift+S** starts the timer on your last site, pauses it, or resumes it, without opening the popup. Change it at `chrome://extensions/shortcuts`.

## How sending works

The background service worker opens your dashboard address with a `#sync=<encoded sessions>` fragment. The dashboard imports the sessions and changes its tab title to include a one-time code. The extension reads the title to confirm delivery. If the dashboard is signed out, it asks you to sign in, then imports.

If the status says "Growth Hub did not confirm", refresh the dashboard page to load the latest version, then press **Send** again.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Keep your timer, sites, daily totals and settings on your device |
| `alarms` | Refresh the toolbar badge twice a minute |
| `tabs` | Find your open Growth Hub tab and read its title to confirm a send |

## Privacy

Saved on your device only: date, site name and seconds. Nothing is uploaded by the extension itself. Data reaches your account only when you send it to your own dashboard.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Extension manifest |
| `background.js` | Badge updates and the send-to-dashboard logic |
| `popup/` | Popup UI (`popup.html`, `popup.css`, `popup.js`) |
| `vendor/soft-glass/` | Bundled theme, fonts and icons (offline). `appearance-init.js` applies your saved theme before first paint, since extension pages block inline scripts. |
| `icons/` | Toolbar and store icons |

## Troubleshooting

- **Import closes the popup.** On some systems the file picker closes the popup. Open the popup again and import once more; the file is read as soon as you choose it.
- **"Add your Growth Hub address first."** Save the dashboard address in the popup.
- **"Nothing saved yet."** Press Stop and save before sending.
- **"Growth Hub is not open."** Open the dashboard, or choose the option that opens it for you.
- **Address mismatch.** The saved address must match the open tab (query and hash are ignored). If you move from localhost to your deployed site, update it.
