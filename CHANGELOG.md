# Changelog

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
