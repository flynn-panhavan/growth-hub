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
