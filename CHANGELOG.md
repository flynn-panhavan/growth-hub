# Changelog

## 1.6.0

### Changed

- Updated the Soft Glass theme from v1.8 to v1.11 (website and extension 1.7.0).
- Calmer "pro" style: flat buttons, tighter corners, quieter shadows, smaller headings, no background orbs.

### Added

- A notice when you are offline.

## 1.5.3

### Fixed

- After an update, the browser cache can no longer mix old scripts with new styles.

## 1.5.2

### Changed

- Learning Path steps are one line each when the panel is wide, with type and hours in aligned columns. Hover shades the whole row.

## 1.5.1

### Fixed

- Learning Path phase tabs wrap into rows: no more scrollbars or cut-off phase names.

## 1.5.0

### Added

- **Import a learning path** from a Markdown or JSON file, or from pasted text, with a template to download for each format.

## 1.4.0

### Changed

- Settings uses the latest Soft Glass layout: a section menu with one section at a time (a list with a back button on phones).
- Motion now has a Reduced option.

## 1.3.0

### Changed

- Updated the Soft Glass theme to v1.8 (website and extension): smoother, lighter motion.

### Added

- Loading screen on every page.
- About card in Settings (website and extension). Extension is now 1.6.0.

## 1.2.0

### Added

- **Admin page** for the administrator account (`HUB_ADMIN_EMAIL` in `web/config/firebase-config.js`, verified email only): member list with search and sort, summary numbers, CSV export and the database rules to publish. Hidden from everyone else.
- Each signed-in member keeps a small summary card at `profiles/<uid>` (name, email, last seen, study hours, path progress). New `profiles` rules in `database.rules.json`: only the administrator can read the list.

### Changed

- **Learning Path** redesign: one summary card instead of a banner plus tiles, cleaner roadmap columns, and a layout switch (one phase at a time, all phases, outline).

## 1.1.0

### Added

- **Learning Path** page: build your own roadmap (phases and steps with type, status, hours, link, notes), templates, Roadmap and Outline layouts, edit mode, progress and target date, dashboard card.
- **CSV export** of study sessions and learning paths (Settings > Data and privacy).
- **Get started checklist** on the dashboard for new users.
- **Installable app and offline support** (web app manifest and service worker).
- Automated **tests**, **lint**, **formatting** and a GitHub Actions workflow (`npm run check`).
- `scripts/dev-server.py`: local server with the production security headers.

### Changed

- **Sync no longer lets one device overwrite another.** Data is merged per section, unsent changes are protected and survive a reload, and conflicting session or task lists are combined.
- `script.js` (one very long file) is split into small files, one per area, and formatted.
- Stricter Content-Security-Policy: no inline `<style>` blocks.
- Database rules: unknown keys are refused and text lengths are limited.
- Delete all data keeps your learning paths.
- Learning Path step details: colour-coded status buttons with icons, and Estimate and Phase shown as info tiles.

### Removed

- The Career page (job applications, certificates, CV checklist). Old data is dropped on load.

### Fixed

- An unused value in the dashboard actions and a dead variable on the Study page (found by the linter).
