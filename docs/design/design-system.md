# Design System — Comic Manager (Infographic Comic Map)

> **Owner:** `ui-ux-information-designer` · **Status:** v3.0 (Visual Comic-Book Companion) · **CSS Strategy:** Vanilla CSS custom properties only (ADR-002; no TailwindCSS).
> **Companion Stylesheets:** [`src/styles/tokens.css`](../../src/styles/tokens.css), [`src/styles/base.css`](../../src/styles/base.css), [`src/styles/print.css`](../../src/styles/print.css).
> **Spoiler Policy:** Every label, badge, placeholder, tooltip, and ARIA string MUST stay strictly neutral and structural (see Section 8).

---

## 1. Visual Direction & Principles

**Infographic Comic Map** pairs the clarity of a wall-poster chronological infographic with calm, deep-obsidian surfaces (`#0D1117` → `#1E2735`) and an **Up Next** reading-momentum cue. Crisp vertical track rails (`3px`), circular era/milestone nodes (`28px` / `14px`), smooth `12px` comic cards, and editorial crimson primary actions replace stark monochrome boxes.

1. **Poster Clarity, Deep Canvas** — Layered obsidian surfaces with subtle translucent hairlines (`rgba(220, 232, 248, 0.09)`) and quiet ambient card lift (`0 2px 10px rgba(0, 0, 0, 0.28)`). Zero neon glows, zero purple tints, zero grid mesh overlays.
2. **Orthogonal Encodings** — **Track identity** pairs vivid-but-editorial crimson, amber-gold, or cerulean with a distinct geometric shape (`■`, `◆`, `●`) and text label. **Reading state** runs along an independent slate → slate-chalk → emerald scale with icon and text label.
3. **Max 2 Nested Container Depths** — Depth 0 is the obsidian canvas (`#0D1117`); Depth 1 is the header, sidebar, or track column (`#12171F`); Depth 2 is a rounded comic block card (`#161D27`). Interior rows separate with hairline rules and spacing — never nested bordered sub-cards.
4. **Actionable Restraint (No White Rectangle Glare)** — Primary CTAs use rich editorial crimson (`#C9342D` with `#FFFFFF` ink, `5.23:1`), secondary actions use cool slate (`#212B3A` with `#F4F6F8`), and completed block toggles use muted emerald tint (`rgba(52, 179, 123, 0.14)` with `#66DAA5`).
5. **Archival Print Parity** — Every interactive screen state still exports cleanly via [`src/styles/print.css`](../../src/styles/print.css) as pure black-on-white `[x]` / `[ ]` / `[–]` checklists.

### Explicit Visual Prohibitions

- Purple-on-dark palettes or violet/magenta glows.
- Neon glowing borders or colored halo shadows.
- Grid mesh, dot matrix, blueprint, or scanline overlays.
- Pulsing "biscuit" status pills or idle looping animations.
- Gradient text fills (`background-clip: text`) or glaring solid-white rectangle buttons.
- Over-nested cards (3+ boxed container depths).
- Color-only semantic indicators or `opacity` dimming that lowers text contrast below `4.5:1`.

---

## 2. Color System & Verified WCAG 2.1 Contrast

All ratios are mathematically verified from sRGB relative luminance (`>= 4.5:1` AA normal text, `>= 3.0:1` non-text UI contrast SC 1.4.11).

### 2.1 Obsidian Poster Surfaces & Borders

| Token | Value | Role |
| :--- | :--- | :--- |
| `--surface-canvas` | `#0D1117` | Page ground (deep obsidian poster canvas). |
| `--surface-recessed` | `#10151C` | Skipped blocks, code wells, inset chip backgrounds. |
| `--surface-1` | `#12171F` | Header, sticky sidebar, navigation rails, settled completed blocks. |
| `--surface-2` | `#161D27` | Comic reading block cards, linear rows, drawer panels. |
| `--surface-3` | `#1E2735` | Hover states, inputs, neutral pills, progress tracks. |
| `--surface-scrim` | `rgba(7, 10, 14, 0.78)` | Modal / drawer backdrop scrim. |
| `--border-hairline` | `rgba(220, 232, 248, 0.09)` | Quiet card/panel rules. |
| `--border-hairline-solid` | `#232C3B` | Solid fallback equivalent for borders/track rules. |
| `--border-subtle` | `rgba(220, 232, 248, 0.06)` | Intra-card checklist separators. |
| `--border-strong` | `#3A4659` | Outline buttons, dashed optional borders, scrollbar thumbs. |
| `--border-control` | `#69778C` | Form controls & checkbox outlines (`>= 3.0:1` on canvas through `#212B3A`). |
| `--focus-ring` | `#7EC4F8` | Crisp cerulean keyboard focus ring (`2px solid`, `2px` offset). |

**Control Border & Focus Verification:**
- `--border-control` (`#69778C`): `#0D1117` `4.16:1` · `#10151C` `4.03:1` · `#12171F` `3.95:1` · `#161D27` `3.73:1` · `#1E2735` `3.31:1` · `#212B3A` `3.14:1`.
- `--focus-ring` (`#7EC4F8`): `#0D1117` `10.04:1` · `#161D27` `8.99:1` · `#1E2735` `7.97:1`.

### 2.2 Typography Inks

| Token | Hex | vs `#0D1117` | vs `#12171F` | vs `#161D27` | vs `#1E2735` | vs `#212B3A` | Role |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `--ink-primary` | `#F4F6F8` | `17.47:1` | `16.60:1` | `15.64:1` | `13.88:1` | `13.17:1` | Headings, series titles, active labels. |
| `--ink-secondary` | `#A4B0C2` | `8.62:1` | `8.19:1` | `7.72:1` | `6.85:1` | `6.50:1` | Body notes, secondary UI copy. |
| `--ink-tertiary` | `#8B98AB` | `6.47:1` | `6.14:1` | `5.79:1` | `5.14:1` | `4.88:1` | Metadata, issue years, skipped titles. |
| `--ink-inverse` | `#0D1117` | — | — | — | — | — | Checkmark glyph inside solid emerald box. |

*Note:* On secondary button hover (`#2A3648`), always pair with `--action-secondary-ink` (`#F4F6F8`, `11.27:1`) or `--ink-secondary` (`#A4B0C2`, `5.56:1`), never `--ink-tertiary` (`4.17:1`).

### 2.3 Poster Track Encoding (Color + Shape + Label)

| Track | Shape | Mark Token (rails/nodes) | Text Token (AA) | 14% Tint on `#161D27` / `#1E2735` | Badge Text Ratio (`s2` / `s3`) |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **Bendis / Avengers** | `■` Square | `--lane-bendis: #E0463E` | `--lane-bendis-text: #FF938D` | `#32232A` / `#392B36` | `6.96:1` / `6.24:1` |
| **Hickman / Secret Wars** | `◆` Diamond | `--lane-hickman: #E0A82E` | `--lane-hickman-text: #F5CB69` | `#323028` / `#393934` | `8.58:1` / `7.53:1` |
| **Origins & Extras** | `●` Circle | `--lane-origins: #3B9AE1` | `--lane-origins-text: #7EC4F8` | `#1B2F41` / `#22374D` | `7.28:1` / `6.47:1` |

*Surface Contrast of Text Tokens:* `#FF938D` `7.02–8.84:1` · `#F5CB69` `9.76–12.28:1` · `#7EC4F8` `7.97–10.04:1`. Base mark `#E0463E` (`3.66–4.61:1`) is restricted to non-text track rails, nodes, shapes, and progress fills.

### 2.4 Reading State Encoding (Color + Icon + Label)

| State | Icon | Mark Token | Text Token | 14% Tint on `#161D27` / `#1E2735` | Text Ratio (`s2` / `s3`) | Print Marker |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: |
| **Unread** | `○` | `--state-unread: #8B98AB` | `--state-unread-text: #A4B0C2` | transparent (`--border-strong`) | `7.72:1` / `6.85:1` | `[ ]` |
| **In Progress** | `◐` | `--state-progress: #D9E2EC` | `--state-progress-text: #D9E2EC` | `#313943` / `#38414F` | `8.93:1` / `7.87:1` | `[ ]` `(x/y read)` |
| **Completed** | `✓` | `--state-completed: #34B37B` | `--state-completed-text: #66DAA5` | `#1A3233` / `#213B3F` | `7.84:1` / `6.89:1` | `[x]` |
| **Skipped** | `–` | `--state-skipped: #8B98AB` | `--state-skipped-text: #A8B3C4` | `#262E39` / `#2D3746` | `6.47:1` / `5.67:1` | `[–]` |

### 2.5 Button & Feedback Tokens

| Token | Background | Foreground | Ratio | Role |
| :--- | :--- | :--- | :---: | :--- |
| `--action-primary-*` | `#C9342D` (hover `#D13831`, active `#B32B25`) | `#FFFFFF` | `5.23:1` / `4.86:1` / `6.38:1` | Primary CTA (`Mark Block Read`, `Resume Up Next`, `Apply Import`). |
| `--action-secondary-*` | `#212B3A` (hover `#2A3648`) | `#F4F6F8` | `13.17:1` / `11.27:1` | Secondary actions (`Show Issues`, `Backup`, `Filter`). |
| `--action-completed-*` | `rgba(52, 179, 123, 0.14)` (hover `0.22`) | `#66DAA5` | `7.84:1` / `6.74:1` | Subtle emerald `✓ Completed` toggle button (`.btn--completed`). |
| `--danger-solid-*` | `#B93A33` (hover `#A12F29`) | `#FFFFFF` | `5.65:1` / `7.11:1` | Destructive confirmation (`Clear All Progress`). |
| `--danger-bg` / `--danger-text` | `rgba(224, 70, 62, 0.14)` | `#FF938D` | `6.96:1` (on `#161D27`) | Inline import/validation error alerts. |
| `--warning-bg` / `--warning-text` | `rgba(224, 168, 46, 0.14)` | `#F5CB69` | `8.58:1` (on `#161D27`) | Non-blocking storage quota warning. |

*Note:* All `.btn svg` and `.chip svg` elements explicitly enforce `color: currentColor; flex: 0 0 auto;` so icons stay visible across hover, active, and crimson/emerald button fills.

---

## 3. Typography & Offline Fallbacks

Same crisp font hierarchy without remote blocking `@import`:
- `--font-display`: `'Barlow Condensed', 'Oswald', 'Arial Narrow', 'Roboto Condensed', system-ui, sans-serif`
- `--font-sans`: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`
- `--font-mono`: `'JetBrains Mono', 'Fira Code', ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace` (`tabular-nums` on all counters & issue codes).

Optional Google Fonts `<link>` snippet is documented in [`src/styles/tokens.css`](../../src/styles/tokens.css).

Type ramp: `--text-display` (`clamp(1.75rem, 3vw, 2.35rem)`), `--text-era` (`1.5rem`), `--text-lane` (`1.125rem`), `--text-title` (`1.0625rem`), `--text-body` (`0.9375rem`), `--text-ui` (`0.875rem`), `--text-meta` (`0.8125rem`), `--text-code` (`0.75rem`), `--text-eyebrow` (`0.6875rem`).

---

## 4. Poster Timeline Tokens, Spacing & Radii

- **Spacing Grid:** 4px base (`--space-1: 4px` through `--space-16: 64px`).
- **Poster Geometry Tokens:** `--track-width: 3px` (vertical track spine & card left accent rail), `--node-size: 28px` (major era/milestone node badge), `--node-size-sm: 14px` (minor timeline dot).
- **Radii:** `--radius-xs: 2px`, `--radius-sm: 4px` (checkboxes), `--radius-md: 8px` (buttons, inputs, alerts), `--radius-lg: 12px` (comic reading block cards, modals, drawers), `--radius-pill: 999px` (badges, chips, progress tracks), `--radius-full: 9999px` (circular nodes & track dots).
- **Elevation:** `--shadow-none: none`, `--shadow-card: 0 2px 10px rgba(0, 0, 0, 0.28)` (quiet lift on cards), `--shadow-overlay: 0 18px 44px rgba(0, 0, 0, 0.58)` (drawers/modals/toasts only).
- **Progress Bars:** `6px` height (`4px` thin variant in sidebar/rail), rounded pill track (`--surface-3`) and fill (`--state-progress` slate-chalk or `--state-completed` emerald).

---

## 5. Breakpoints, Motion & Z-Index

- **Breakpoints:** Base `360–639px` (ref `390×844`) · `640px` · `768px` · `1024px` (sticky sidebar + 3-column poster swimlanes) · `1280px` · `1440px` shell cap. Use `overflow-x: clip` on `html`/`body` to preserve `position: sticky` with zero horizontal overflow.
- **Motion:** `--ease-standard: cubic-bezier(0.2, 0, 0, 1)` · `120ms` fast / `200ms` base / `240ms` overlay · zero idle animations · full `prefers-reduced-motion: reduce` collapse.
- **Z-Index:** base `0` · sticky `20` · header `30` · backdrop `50` · drawer `60` · modal `70` · toast `80` · skip `100`.

---

## 6. Accessibility Standards (WCAG 2.1 AA)

1. **Touch Targets:** Minimum `44px × 44px` on all mobile interactive controls (`.btn`, `.btn--icon`, `.chip--interactive`, `.chip--dep`, `.input`, `.select`, `.check-control`, era rail chips, segmented tabs).
2. **Focus Rings:** `2px solid #7EC4F8` (`--focus-ring`) with `2px` offset on `:focus-visible`.
3. **Landmarks & Keyboard:** Single `<h1>`, semantic `<header>`/`<nav>`/`<main>`/`<aside>`/`<section>`, `Escape` closes drawers/modals and restores focus, `aria-live="polite"` toasts, `role="alert"` invalid import errors, `role="alertdialog"` destructive resets.
4. **Non-Color Encoding:** Shape + color + label on tracks; icon + color + label on states; solid vs. dashed border + text on Required vs. Optional crossover chapters.

---

## 7. Archival Print Reference

[`src/styles/print.css`](../../src/styles/print.css) and [`docs/design/print-spec.md`](./print-spec.md) remain unchanged: pure `#FFFFFF` ground, `#111111` ink (`18.88:1`), zero chrome, live `[x]` / `[ ]` / `[–]` markers, `break-inside: avoid` rules.

---

## 8. Spoiler-Safe UI Copy Rules

Every user-facing string describes **structure, publishing metadata, or reading order role** — never narrative twists, character fates, hidden affiliations, or story endings.

| Use (Neutral Copy) | Avoid (Spoiler Risk) |
| :--- | :--- |
| `"Up Next · Recommended next chapter in Era 04"` | Naming plot outcomes, character fates, or future reveals. |
| `"Editorial tie-in adjacent to Secret Invasion"` | Explaining which twist affects a team or character. |
| `"Series continuation"` | Summarizing team breakups or hidden reveals. |
| `"Bounded trunk block (Hickman core sequence)"` | Hinting at final outcomes of the saga. |

---

## 9. v3.0 — Visual Comic-Book Layer

Refines the obsidian comic-ink ground (`--surface-canvas: #0B0E14`, `--surface-recessed: #0E121A`, `--surface-1: #131822`, `--surface-2: #1A2230`, `--surface-3: #222C3D`) to evoke a tactile graphic-novel reader companion while preserving every v2.0 token name, track/state encoding, and AA contrast floor:

- **v3.0 Surface Contrast Floors:** `--ink-primary #F4F6F8` (`12.96–17.83:1`) · `--ink-secondary #A4B0C2` (`6.40–8.80:1`) · `--ink-tertiary #8B98AB` (`4.80–6.60:1`) · `--border-control #69778C` (`3.09–4.25:1`, SC 1.4.11) · `--focus-ring #7EC4F8` (`7.45–10.25:1`). All 14% tinted track/state badges clear `5.33–8.36:1` even on `--surface-3` (`#222C3D`).
- **Cover Anatomy (`--cover-radius: 10px`, `--cover-shadow`, `.comic-cover`):** Rounded comic-book cover frames cast layered ambient print depth (`0 10px 26px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.35)`) with a subtle `2px` hover/focus lift (disabled under `prefers-reduced-motion`). Typographic or fallback covers layer `.comic-halftone` (`radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)` at `7px 7px`) for faint print-grain texture without a harsh grid mesh.
- **Corner Box (`--corner-box-bg: rgba(11, 14, 20, 0.9)`):** High-contrast top-left issue/era index badge echoing classic comic trade corner boxes (`14.01:1` worst-case `#F4F6F8` over `#FFFFFF`).
- **Hero & Act Banners (`--hero-scrim`, `--act-scrim`):** Directional dark scrims keep typography legible over illustrated art (`--hero-scrim` holds `#F4F6F8` at `9.14–14.85:1` and `#A4B0C2` at `4.51–7.33:1` in the left `0–55%` copy zone; keep display copy out of the brighter `55–100%` artwork reveal). `--act-scrim` holds `13.11:1` (`#F4F6F8`) / `6.47:1` (`#A4B0C2`) at the bottom band.
- **Mobile Bottom Glass Dock (`--bottom-nav-height: 64px`, `--bottom-nav-bg: rgba(15, 20, 29, 0.94)`):** Fixed bottom mobile navigation bar (`>= 44px` tap targets, `padding-bottom: env(safe-area-inset-bottom)`, `15.72:1` worst-case `#F4F6F8` contrast). Always hidden in `@media print`.

