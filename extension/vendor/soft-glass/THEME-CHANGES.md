# Soft Glass v1.11 changes

| Change | Use |
|---|---|
| Content Security Policy in every starter | After editing an inline script, run `security-check.py <project> --csp <page>` and replace the tag |
| Phone tables | `<table class="sg-table is-stack">`, `data-label` on bare values, `td.actions` for row buttons |
| Darker sign-in card for contrast | Automatic |
| Saved tests | `tests/store.test.js`, `tests/table_test.py`, `tests/a11y_test.py` |

---

# Soft Glass v1.10 changes

| Change | Use |
|---|---|
| Home starter: plain title, Continue lesson card, compact metrics | `starter.html` |
| Data table: search, filter, sort, paging, add, row actions, state in the URL | `starter-table.html`, `store.js` (copy both) |
| New pages | `starter-404.html`, `starter-setup.html` (point the host's not-found setting at the first) |
| Command menu (Ctrl+K) and offline notice | Automatic with `soft-glass.js` |

---

# Soft Glass v1.9 changes

| Change | Use |
|---|---|
| Pro style: flat buttons, tighter radii, quiet shadows, smaller headings, no orbs | `<html data-style="pro">`. The starters have it; remove it for the soft look. |
| Real-app standard: data states, tables, forms, one data module | `topics/real-app.md` |

---

# Soft Glass v1.8 changes

| Change | Use |
|---|---|
| Automatic loading screen (`sg-screen`, `SGS.loader`) | See QUICKSTART "Loading screen". Additive. |

---

# Soft Glass v1.7 changes

Smoother, cheaper motion. No class or script API changes.

| Change | Use |
|---|---|
| `sg-meter` fill and week bars (`sg-day`) animate with `clip-path`, not `width` or `height` | Same `--value` and `--h` values. The large meter's gradient now spans the whole track. |
| Motion tokens: `--ease`, `--ease-loop`, `--t-state`, `--t-enter`, `--t-collapse`, `--t-progress` | `--spring` still works (alias of `--ease`). |
| `sg-seg button` lists its transition properties (was `transition: all`) | No change needed. |
| `sg-stagger` delay is capped at the 8th child | Long lists no longer wait seconds to appear. |
| Reduced motion collapses durations to near zero instead of `animation: none` | End states still apply; loops stop. |
| New `data-motion="reduce"` (same effect as the system setting), with a third button in `starter-settings.html` | Lets users turn motion off inside the app. |
| Page-to-page fade for multi-page apps (`@view-transition`) | Chromium only; off for reduced motion. |

---

# Soft Glass v1.6.1 changes

Small polish to the import button form. No class or script changes.

| Change | Use |
|---|---|
| Button form icon is now `fa-cloud-arrow-up` (was `fa-file-import`) | Matches the icon in the `sg-upload` drop zone. |
| Button form is `sg-btn primary sg-upload-btn` by default | Teal gradient like "Add book". Use a plain `sg-btn sg-upload-btn` when another button on the same screen is the primary one. |

---

# Soft Glass v1.6 changes

Found while adding accounts, an administrator page and file import to the Bookshelf reader. Additive: nothing from v1.5 was removed. CSS section "v1.6" in `soft-glass.css`; `SGS.upload` in `soft-glass.js`.

| Addition | Use |
|---|---|
| `sg-upload` (+ `sm`, `is-drag`, `is-busy`) | Professional file import zone: a `label` with a hidden `sg-upload-input`, an icon chip, title and hint, an optional `sg-meter` and a Browse button. Dashed border, accent highlight while files are dragged over it, keyboard focus ring. |
| `sg-upload-btn` | Button form of the same control for a top bar or toolbar (`label.sg-btn.sg-upload-btn`). Accepts drops too. |
| `SGS.upload.progress(zone, {value, label})` | Shows progress inside the zone and locks it; `null` resets it. |
| `SGS.upload.page(input, {title, hint})` | Whole window becomes a drop target with an overlay (`sg-upload-page`) while files are dragged over it. |
| Drop checks | On drop, files are filtered by the input's `accept` and `data-sg-max` (MB); a warning toast names what was skipped; the accepted files go into the input and a normal `change` event fires, so one handler serves click and drop. |
| `starter-admin.html` | Administration page: connection form with paste-to-fill, publish, members table with roles, CSV import zone. |
| `starter-verify.html` | "Check your email" screen with resend cooldown. |
| `firebase/` | `README.md` (patterns and pitfalls), `database.rules.template.json`, `fb-connect.js`. |

Not added on purpose: a progress list per file (the app knows what it is doing; use the zone's `label`), and a role badge class (use `sg-badge accent` for the administrator and `sg-badge plain` for a member).

---

# Soft Glass v1.5 changes

Found while restyling an existing app (Khmer Helper) that needed parts the kit did not have. Additive: nothing from v1.4 was removed. CSS section "v1.5" in `soft-glass.css`; `SGS.tabs` in `soft-glass.js`.

| Addition | Use |
|---|---|
| `sg-tabs` for any count | `soft-glass.js` now sets `--n` (button count) and `--i` (selected index), so 5 or 10 buttons slide correctly. `data-i` still works. `SGS.tabs.init(root)` for tabs added later (a MutationObserver also covers it). |
| `sg-tabs sm` | Compact sliding control for settings rows, toolbars and filters (32 px, 38 px on touch). |
| `sg-chips` > `sg-chip` (+ `sg-chip-n`) | Filter chips. A `button` with `aria-pressed` toggles; a `span` is a plain label. App code decides what a press does. |
| `sg-icon-end` | Action button at the right edge of `sg-icon-field` (clear, voice, submit). |
| `sg-tabs button` icons | Buttons are flex, so an icon and a label sit side by side; the icon of the selected tab grows slightly (not in Calm motion). |

Not added on purpose: a description line for a row is `sg-row-sub`, and a search field with an icon is `sg-icon-field`.

# Soft Glass v1.4 changes

Identity, profile and settings parts, found while building the Growth Hub app. Everything is in `soft-glass.css` (section "v1.4") and `soft-glass.js`. Nothing from v1.3 was removed.

| Addition | Use |
|---|---|
| `sg-avatar` (`sm`, `lg`, `xl`) | Round avatar with initials or a photo. |
| `a.sg-side-foot`, `button.sg-side-foot`, `sg-user-t` | Sidebar user card that opens the profile. |
| `sg-top-avatar` | Top-bar avatar link on phones, where the sidebar card is hidden. |
| `sg-profile` (+ `sg-profile-name`, `-headline`, `-meta`, `-bio`, `-meter`, `-meter-h`) | Profile header card with a completeness meter. |
| `sg-photo-row`, `sg-photo-actions`, `sg-count`, `sg-form-grid.cols-2` | Photo upload row, character counter, two-column form. |
| `sg-group` header icons, `sg-group.is-caps`, `sg-row.is-stack` | Settings polish; group rows now wrap on phones. |
| `SGS.avatar.initials`, `.render`, `.fromFile` | Safe avatar rendering and image crop and shrink. |
| `starter-profile.html`; `starter-settings.html` reworked | Profile page; Settings with Security, Data and privacy, Danger zone. |

Fixes: the sidebar `aria-current` handler no longer marks the brand link or the user card; `sg-btn.sm`, `sg-seg` buttons and `sg-swatch` reach 38 px on phones and touch screens; the `sg-switch` hit area is larger (the switch looks the same).

---

# Soft Glass v1.3 changes

Compact density, plus reusable parts for dashboard and tracker pages. Everything lives in `soft-glass.css` (section "v1.3").

## Tighter defaults
| Token / class | v1.2 | v1.3 |
|---|---|---|
| `--page-gap` | clamp(18px, 2.6vw, 28px) | clamp(12px, 1.6vw, 16px) |
| `sg-card` padding | 18px 20px | 14px 16px |
| `sg-hero` padding | clamp(20px, 3vw, 32px) | clamp(16px, 2.4vw, 22px) |
| `sg-panel-head` | 14px 20px | 11px 16px |
| `sg-panel-body` | 18px 20px 20px, gap 14px | 14px 16px 16px, gap 12px |
| `sg-row` | 13px 16px | 11px 16px |

## New classes
| Class | Use |
|---|---|
| `sg-metric` > `sg-metric-head` (`sg-icon-chip` + `sg-stat-label`), `sg-metric-value` (`<b>` figure + `<span>` unit), `sg-stat-foot`, `sg-meter` | Compact summary card. Put it in `sg-stats` with `is-even` and `cols-2`, `cols-3` or `cols-4`. |
| `sg-rows` | Wrap `sg-row` items inside a panel. Supports checkboxes, `sg-select`, trailing `sg-badge`, and `sg-row-sub` / `sg-row-val`. |
| `sg-daygroup` > `sg-daygroup-h` | List rows grouped under a dated header with a total. |
| `sg-strip` | Row of counters, for example pipeline stages. |
| `sg-form-grid` (+ `sg-span-all`, `sg-form-actions`) | Labelled form fields on a grid. Labels are always visible. |
| `sg-icon-chip.sm`, `sg-meter.ok`, `sg-empty.sm`, `sg-optional` | Small icon chip, done-colour meter, compact empty state, "(optional)" label text. |
| `details.sg-panel` | Collapsible panel with a styled summary. |

Page layout: use `sg-grid main-side` with an `sg-stack` in each column.

Notes: on phones `sg-stats.cols-4` and `cols-2` stay two columns and `cols-3` becomes one. Use `sg-optional` (not `sg-opt`, which is the dropdown option class) for "(optional)" label text.
