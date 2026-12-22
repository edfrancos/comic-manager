# Design System — Comic Manager (Editorial Dark Archive)

> **Owner:** `ui-ux-information-designer` · **Status:** v1.0 · **CSS Strategy:** Vanilla CSS custom properties only (ADR-002; no TailwindCSS).
> **Companion Stylesheets:** [`src/styles/tokens.css`](../../src/styles/tokens.css), [`src/styles/base.css`](../../src/styles/base.css), [`src/styles/print.css`](../../src/styles/print.css).
> **Spoiler Policy:** Every label, badge, placeholder, tooltip, and ARIA string MUST stay strictly neutral and structural (see Section 8).

---

## 1. Visual Direction & Principles

**Editorial Dark Archive** frames hundreds of comic issues across two intersecting creative eras (2004–2016) like a calm, impeccably indexed library dossier rather than a flashy entertainment dashboard.

1. **Quiet Canvas, Legible Hierarchy** — Warm charcoal-ink surfaces (`#111214` → `#262A32`) separated by `1px` crisp hairlines (`#2E333E`) let typography, reading progress, and lane structure carry all visual weight.
2. **Orthogonal Encodings** — **Lane identity** uses crimson, brass/gold, or steel cerulean paired with a distinct geometric shape and text label. **Reading state** uses an independent tonal/sage progression paired with an icon and text label. Neither axis ever relies on color alone.
3. **Flat Archival Depth (Max 2 Nested Container Levels)** — Depth 0 is the page canvas (`#111214`); Depth 1 is a swimlane column, era section, or panel (`#181A1E`); Depth 2 is a reading block card (`#202329`). Inside a reading block card, issue rows, dependency lists, and notes use hairline dividers and flat spacing — **never** nested bordered sub-cards.
4. **Mobile-First Comfort, Desktop Density** — Designed first for one-handed `360–390px` tracking with `>= 44px × 44px` tap targets, scaling cleanly via `min-width` queries to `1440px+` 3-column parallel swimlanes.
5. **Archival Print Parity** — Every interactive screen state maps deterministically to a pure black-on-white `@media print` checklist (`[x]`, `[ ]`, `[–]`).

### Explicit Visual Prohibitions

The following patterns are **prohibited** anywhere in `src/styles/` or UI components:

- Purple-on-dark color schemes or violet/magenta accent glows.
- Neon glowing borders, outer color halos, or colored `box-shadow` rings on cards/buttons.
- Grid mesh, dot matrix, blueprint, or scanline background overlays.
- Pulsing "biscuit" status pills, blinking dots, or idle attention-seeking animations.
- Gradient text fills (`background-clip: text`) or saturated multi-stop button gradients.
- Over-nested cards (3+ boxed container depths).
- Color-only semantic indicators for lanes, states, or crossover requirement levels.
- Opacity dimming of text that reduces contrast below WCAG 2.1 AA (`4.5:1`).

---

## 2. Color System & Verified WCAG 2.1 Contrast

All contrast ratios below are mathematically computed against sRGB relative luminance (WCAG 2.1 SC 1.4.3 text contrast `>= 4.5:1` normal / `>= 3.0:1` large text; SC 1.4.11 non-text UI contrast `>= 3.0:1`).

### 2.1 Surfaces, Canvas & Borders

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--surface-canvas` | `#111214` | Primary page ground (warm charcoal-ink). |
| `--surface-recessed` | `#16181C` | Subtle recessed ground for skipped blocks or code wells. |
| `--surface-1` | `#181A1E` | Elevated layout surfaces (header, sticky sidebar, swimlane shell). |
| `--surface-2` | `#202329` | Reading block cards, linear rows, filter drawer interior. |
| `--surface-3` | `#262A32` | Hover states, active chips, form fields, elevated popovers. |
| `--surface-scrim` | `rgba(9, 10, 12, 0.76)` | Modal / drawer backdrop scrim. |
| `--border-hairline` | `#2E333E` | Structural dividers, card outlines, table/checklist rules. |
| `--border-subtle` | `#252932` | Intra-card hairline separators between issue rows. |
| `--border-control` | `#6B7385` | Interactive input/checkbox outlines (`>= 3.0:1` on all surfaces). |
| `--focus-ring` | `#F2F0EB` | Keyboard focus ring (`2px solid`, `2px` offset). |

**Control Border Verification (`--border-control: #6B7385`, SC 1.4.11 `>= 3.0:1`):**
- vs `#111214`: `3.94:1` · vs `#181A1E`: `3.66:1` · vs `#202329`: `3.31:1` · vs `#262A32`: `3.03:1`.

### 2.2 Typography Inks

| Token | Hex | vs `#111214` | vs `#181A1E` | vs `#202329` | vs `#262A32` | Role |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `--ink-primary` | `#F2F0EB` | `16.46:1` | `15.30:1` | `13.82:1` | `12.63:1` | Headings, series titles, primary labels, active counters. |
| `--ink-secondary` | `#A6AAB4` | `8.06:1` | `7.49:1` | `6.77:1` | `6.19:1` | Body copy, structural notes, secondary button labels. |
| `--ink-tertiary` | `#8E94A0` | `6.15:1` | `5.72:1` | `5.17:1` | `4.72:1` | Metadata, issue years, muted timestamps, skipped titles. |
| `--ink-inverse` | `#111214` | — | — | — | — | Ink on solid light/primary (`#F2F0EB`) or sage (`#4EA87C`) buttons. |

### 2.3 Semantic Lane Encoding (Color + Shape + Label)

Because `#D94B43` (crimson) sits at `3.45–4.18:1` on elevated dark surfaces, it is reserved strictly for **non-text graphic marks** (square icon, `3px` lane edge stripe, progress fills) where `>= 3.0:1` applies. **Text labels** always use the AA-verified `-text` token.

| Lane | Shape | Mark Token | Text Token | Badge Bg (14% tint on `#202329`) | Badge Text Ratio | Neutral Label |
| :--- | :---: | :--- | :--- | :--- | :---: | :--- |
| **Bendis / Avengers** | `■` Solid square | `--lane-bendis: #D94B43` | `--lane-bendis-text: #F08C86` | `--lane-bendis-bg` (`rgba(217, 75, 67, 0.14)` → `#3A292D`) | `5.73:1` | `Bendis / Avengers` |
| **Hickman / Secret Wars** | `◆` Diamond (45°) | `--lane-hickman: #D4A13E` | `--lane-hickman-text: #E3BA66` | `--lane-hickman-bg` (`rgba(212, 161, 62, 0.14)` → `#39352C`) | `6.68:1` | `Hickman / Secret Wars` |
| **Origins & Supporting** | `●` Circle | `--lane-origins: #4B92C4` | `--lane-origins-text: #72B0DC` | `--lane-origins-bg` (`rgba(75, 146, 196, 0.14)` → `#26333F`) | `5.50:1` | `Origins & Supporting` |

**Text Token Contrast Against All Dark Surfaces:**

| Token | Hex | vs `#111214` | vs `#181A1E` | vs `#202329` | vs `#262A32` | vs `#262A32` Tinted Badge (16%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `--lane-bendis-text` | `#F08C86` | `7.85:1` | `7.30:1` | `6.60:1` | `6.03:1` | `5.19:1` |
| `--lane-hickman-text` | `#E3BA66` | `10.25:1` | `9.53:1` | `8.61:1` | `7.87:1` | `5.89:1` |
| `--lane-origins-text` | `#72B0DC` | `8.00:1` | `7.43:1` | `6.72:1` | `6.14:1` | `4.90:1` |

**Shape Geometry Rule:** Render lane shapes as CSS geometric elements (`.lane-shape`, `10px × 10px` inline-block) with `aria-hidden="true"` directly alongside the text label (or concise `Bendis` / `Hickman` / `Origins` chip on narrow mobile headers where `aria-label` carries the full lane name). Do not rely on platform-dependent emoji squares/circles.

- **Bendis / Avengers:** `width: 9px; height: 9px; border-radius: 1px; background: var(--lane-bendis);`
- **Hickman / Secret Wars:** `width: 8px; height: 8px; border-radius: 1px; transform: rotate(45deg); background: var(--lane-hickman);`
- **Origins & Supporting:** `width: 9px; height: 9px; border-radius: 50%; background: var(--lane-origins);`
- **Convergence Bridge Marker:** Neutral warm off-white `⇄` (inline SVG two-arrow/node glyph in `--ink-primary`) so shared milestones never visually favor one lane. Avoid using a bare diamond for convergences (reserved for Hickman).

### 2.4 Reading State Encoding (Color + Icon + Label)

States use a quiet ink-to-sage progression kept visually orthogonal from lane hues (crimson / brass / cerulean).

| State | Icon | Mark / Fill Token | Text Token | Badge Bg (on `#202329`) | Text Ratio | Surface Treatment | Print Marker |
| :--- | :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **Unread** | `○` Hollow circle | `--state-unread: #8E94A0` | `--ink-secondary: #A6AAB4` | transparent / `--border-hairline` outline | `6.77:1` | Standard `--surface-2`, empty progress track. | `[ ]` |
| **In Progress** | `◐` Half-filled circle | `--state-progress: #DFDAD0` | `--state-progress-text: #DFDAD0` | `--state-progress-bg` (`rgba(223, 218, 208, 0.12)` → `#37393D`) | `8.31:1` | Standard `--surface-2`, `--state-progress` fill bar, live `x/y` counter. | `[ ]` `(x/y read)` |
| **Completed** | `✓` Check circle | `--state-completed: #4EA87C` | `--state-completed-text: #6BC096` | `--state-completed-bg` (`rgba(78, 168, 124, 0.14)` → `#263635`) | `5.78:1` | Settled `--surface-1` tint, solid sage bar (`100%`), lane badge retained. | `[x]` |
| **Skipped** | `–` En-dash circle | `--state-skipped: #8E94A0` | `--state-skipped-text: #B2B7C2` | `--state-skipped-bg` (`rgba(142, 148, 160, 0.14)` → `#2F333A`) | `6.31:1` | Recessed `--surface-recessed`, dashed `--border-hairline`, title in `--ink-tertiary` (NO `opacity` fade below AA). | `[–]` |

### 2.5 Editorial Utility & Destructive Tokens

| Token | Value | Contrast Note | Role |
| :--- | :--- | :--- | :--- |
| `--action-primary-bg` | `#F2F0EB` | `#111214` text = `16.46:1` | Primary CTA (`Mark Block Read`, `Confirm Import`, `Continue Reading`). |
| `--action-primary-hover` | `#DEDAD0` | `#111214` text = `13.46:1` | Primary hover state. |
| `--danger-solid-bg` | `#B93A33` | `#F2F0EB` text = `4.96:1` | Destructive confirm (`Clear All Progress`). |
| `--danger-solid-hover` | `#A2312B` | `#F2F0EB` text = `5.97:1` | Destructive hover. |
| `--danger-text` | `#F08C86` | `6.60:1` on `#202329` | Inline validation errors, import parse warnings. |
| `--danger-bg` | `rgba(217, 75, 67, 0.12)` | `5.73:1` w/ `#F08C86` | Error banner background. |

### 2.6 Editorial Classification Tags (Neutral Taxonomy)

All classification badges render in restrained neutral styling (`--surface-3` background, `--border-hairline` border, `--ink-secondary` uppercase micro-label) so lane colors stay scannable:

`Core` · `Precursor` · `Tie-In` · `Crossover Chapter` · `Parallel Block` · `Origin Dossier` · `Bounded Trunk` · `Optional Extra`

In Level 3 Fine Crossovers, requirement tags use explicit text + subtle stroke weight:
- **`Required`**: `--ink-primary` text, solid `1px` `--border-control` outline.
- **`Optional`**: `--ink-tertiary` text, dashed `1px` `--border-hairline` outline.

---

## 3. Typography

### 3.1 Font Families & Offline Safety

Do **not** place a blocking remote `@import` inside `tokens.css`. Define crisp system fallbacks in CSS so offline/local builds render sharply on every OS. `frontend-engineer` may include non-blocking font `<link>` tags in `index.html`:

```html
<!-- Optional progressive enhancement in index.html -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
  rel="stylesheet"
/>
```

| Role | Token | Font Stack |
| :--- | :--- | :--- |
| Display / Era Titles | `--font-display` | `'Barlow Condensed', 'Oswald', 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif` |
| Body / UI | `--font-sans` | `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` |
| Issue Codes / Counters | `--font-mono` | `'JetBrains Mono', 'Fira Code', ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace` |

Numeric counters, issue numbers, era indices, and progress fractions **always** enable `font-variant-numeric: tabular-nums;` so columns and percentages never jitter when checked off.

### 3.2 Type Scale

| Token | Size (`rem` / px) | Line Height | Weight | Tracking | Family | Usage |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `--text-display` | `clamp(1.75rem, 3vw, 2.35rem)` (28–38px) | `1.08` | `700` | `-0.01em` | Display | Active Era `<h1>` / archival masthead. |
| `--text-era` | `1.5rem` (24px) | `1.12` | `600` | `0.00em` | Display | Section/Era headers, drawer title. |
| `--text-lane` | `1.125rem` (18px) | `1.2` | `600` | `0.04em` | Display | Uppercase swimlane column headers. |
| `--text-title` | `1.0625rem` (17px) | `1.3` | `600` | `-0.01em` | Sans | Reading block series title. |
| `--text-body` | `0.9375rem` (15px) | `1.5` | `400` | `0.00em` | Sans | Default UI body copy, neutral notes. |
| `--text-ui` | `0.875rem` (14px) | `1.4` | `500` | `0.00em` | Sans | Buttons, nav items, filter controls, issue titles. |
| `--text-meta` | `0.8125rem` (13px) | `1.35` | `400` | `0.00em` | Sans | Secondary dates, dependency hints, helper text. |
| `--text-code` | `0.75rem` (12px) | `1.3` | `500` | `0.02em` | Mono | Issue ranges (`#1–19`), canonical IDs, counters (`25 / 420`). |
| `--text-eyebrow` | `0.6875rem` (11px) | `1.25` | `600` | `0.08em` | Sans | Uppercase classification & state labels (never body prose). |

---

## 4. Spacing, Layout Grid & Breakpoints

### 4.1 Spacing Scale (4px Base)

| Token | Value | Typical Use |
| :--- | :---: | :--- |
| `--space-1` | `0.25rem` (4px) | Micro gap between shape and label, icon nudges. |
| `--space-2` | `0.5rem` (8px) | Chip gaps, compact inline spacing. |
| `--space-3` | `0.75rem` (12px) | Checklist row padding, card internal vertical rhythm. |
| `--space-4` | `1rem` (16px) | Mobile page gutter, card padding, form field spacing. |
| `--space-5` | `1.25rem` (20px) | Desktop card padding, modal horizontal spacing. |
| `--space-6` | `1.5rem` (24px) | Swimlane column gap, section vertical separation. |
| `--space-8` | `2rem` (32px) | Major era divider spacing, modal padding. |
| `--space-10` | `2.5rem` (40px) | Wide layout section breathers. |
| `--space-12` | `3rem` (48px) | Page footer / bottom clearance above mobile toast. |
| `--space-16` | `4rem` (64px) | Maximum section separation / empty-state padding. |

### 4.2 Layout Constants & Breakpoints

CSS media queries cannot read custom properties; use these exact literal `min-width` values everywhere (mirrored as reference comments in `tokens.css`):

| Breakpoint | Literal Query | Layout Change |
| :--- | :--- | :--- |
| Base (`360–390px`) | *(no query)* | Mobile-first single column, `16px` gutter, horizontal snap Era rail, lane filter tabs, stacked blocks, full-height bottom/side drawer. |
| Large Phone | `@media (min-width: 640px)` | `20px` gutter, header progress metrics on single horizontal row, modal centered max-width `520px`. |
| Tablet | `@media (min-width: 768px)` | `24px` gutter, card header actions inline, side-docked drawer (`480px`). |
| Desktop | `@media (min-width: 1024px)` | Sticky left Era sidebar (`252px`), 3-column aligned Swimlane Grid (`minmax(0, 1fr)` × 3), horizontal Convergence Bridge spans, Era snap rail hidden. |
| Wide Desktop | `@media (min-width: 1280px)` | Sidebar `268px`, `24px` lane gap, comfortable `20px` card padding. |
| Reference Desktop | `@media (min-width: 1440px)` | Outer app shell clamped to `--container-max: 1440px`, centered with breathing margin. |

**Overflow Rule:** Use `overflow-x: clip` (not `hidden`) on `html`/`body` so `position: sticky` continues working on the header and desktop Era sidebar while strictly keeping `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at both `390×844` and `1440×900`. Horizontal scrolling is permitted **only** inside `.snap-rail` containers.

---

## 5. Elevation, Radii & Motion

### 5.1 Elevation (Tonal + Hairline First)

| Token | Value | Use |
| :--- | :--- | :--- |
| `--shadow-none` | `none` | Default for all cards, sections, headers, badges. |
| `--shadow-overlay` | `0 16px 40px rgba(0, 0, 0, 0.56)` | Floating drawers, modals, and toasts only (paired with `1px solid var(--border-hairline)`). |

### 5.2 Border Radii (Restrained Editorial)

- `--radius-xs: 2px` — Lane square/diamond marks, progress bar tracks, keyboard `<kbd>` chips.
- `--radius-sm: 4px` — Buttons, inputs, badges, classification tags, checkboxes.
- `--radius-md: 6px` — Reading block cards, convergence bridge banners, swimlane panels.
- `--radius-lg: 8px` — Modals, drawers, toast containers.
- `--radius-full: 9999px` — Circle lane dot (`●`), pill state/filter chips only.

### 5.3 Motion & Reduced Motion

- `--ease-standard: cubic-bezier(0.2, 0, 0, 1)` — Decisive, zero-bounce archival motion.
- `--duration-fast: 120ms` — Hover, active press, checkbox fill, color shift.
- `--duration-base: 200ms` — Accordion expand, progress bar width transition, tab indicator.
- `--duration-overlay: 240ms` — Drawer slide, modal fade/scale.
- **No idle animations:** Zero pulsing, breathing, spinning (except real transient file-parse work), or looping keyframes.
- **`@media (prefers-reduced-motion: reduce)`:** Collapse all transitions and animations to `0.01ms !important` and disable smooth scrolling.

---

## 6. Z-Index Scale

| Token | Value | Layer |
| :--- | :---: | :--- |
| `--z-base` | `0` | Swimlanes, cards, convergence bridges. |
| `--z-sticky` | `20` | Sticky Era rail/sidebar, sticky lane column headers. |
| `--z-header` | `30` | Sticky top Header & Global Progress Strip. |
| `--z-backdrop` | `50` | Drawer / modal dark scrim. |
| `--z-drawer` | `60` | Level 3 Fine Crossover Drawer, Filter Drawer. |
| `--z-modal` | `70` | Backup / Import / Export / Reset modal. |
| `--z-toast` | `80` | Non-blocking polite toast notifications. |
| `--z-skip` | `100` | Skip-to-content link when focused. |

---

## 7. Accessibility Standards (WCAG 2.1 AA)

1. **Touch Targets (`>= 44px × 44px`)** — All interactive mobile controls (era chips, lane tabs, block actions, issue checkboxes, icon buttons, drawer close, modal buttons, toast dismiss) enforce a minimum hit box of `44px × 44px`. Small visual icons (e.g., `20px` checkbox or `18px` close glyph) sit centered inside a transparent `44px` interactive wrapper.
2. **Focus Visibility** — Every interactive element exposes `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }`. Never suppress outlines without a higher-contrast replacement.
3. **Semantic Landmarks & Headings** — Exactly one `<h1>` per active view (active Era title or app reading guide title). Landmarks: `<header>`, `<nav aria-label="Era navigation">`, `<main id="main-content">`, `<aside>` (desktop sidebar / drawers), `<section aria-labelledby="...">` per Era/Lane.
4. **Keyboard & Dialogs** — `Escape` closes the top-most drawer or modal and returns focus to the triggering element. Modals trap focus (`role="dialog"`, `aria-modal="true"`; destructive resets use `role="alertdialog"`). Accordions use `aria-expanded` and `aria-controls`.
5. **Live Announcements** — Progress updates after bulk actions and toasts announce via `aria-live="polite"`; invalid JSON import errors announce via `role="alert"`.
6. **Non-Color Encoding** — Lane badges include geometric shape + text; state badges include icon + text; required/optional crossover badges include solid/dashed border + text; print checklist uses `[x]` / `[ ]` / `[–]`.

---

## 8. Spoiler-Safe UI Copy Rules

Every user-facing string — headings, helper copy, tooltips, badges, empty states, ARIA labels, and print headers — MUST describe **structure, publishing metadata, or reading order role**, never plot outcomes.

| Use (Neutral Structural Copy) | Avoid (Narrative / Spoiler Risk) |
| :--- | :--- |
| `"Recommended precursor"` | Naming a future conflict, reversal, or character outcome. |
| `"Editorial tie-in adjacent to Secret Invasion"` | Explaining which characters are affected or why a reveal occurs. |
| `"Series continuation"` | Summarizing team changes, hidden identities, or departures. |
| `"Required crossover chapter"` | Describing battles, casualties, or plot resolutions. |
| `"Bounded trunk block (Hickman core sequence)"` | Hinting at endings or dimensional outcomes of the finale. |
| `"Optional extra · Can be skipped without breaking core order"` | Judging narrative quality via plot twists. |

---

## 9. Archival Print Parity Reference

See [`docs/design/print-spec.md`](./print-spec.md) and [`src/styles/print.css`](../../src/styles/print.css) for complete `@media print` rules: `#FFFFFF` canvas, `#111111` ink (`18.88:1`), `#4A4A4A` muted ink (`8.86:1`), zero UI chrome, single-column Era → Lane → Block → Issue flow, live `[x]` / `[ ]` / `[–]` markers, `break-inside: avoid`, and cross-lane duplicate prevention (`→ Listed under [primary block]`).
