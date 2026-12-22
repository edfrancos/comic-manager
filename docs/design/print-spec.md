# Archival Print & PDF Export Specification

> **Owner:** `ui-ux-information-designer` · **Status:** v1.0
> **Implementation:** [`src/styles/print.css`](../../src/styles/print.css)
> **Goal:** Convert the interactive dark-editorial web guide into a crisp, ink-friendly, spoiler-free **black-on-white archival checklist PDF** preserving live reading progress with zero UI chrome.

---

## 1. Visual Rules & Ink Contrast

Print styles activate strictly inside `@media print` and override every dark-mode token so output remains crisp even when the user disables **"Background graphics"** in their browser print dialog.

| Surface / Role | Value | Contrast vs `#FFFFFF` | Notes |
| :--- | :---: | :---: | :--- |
| Page background | `#FFFFFF` | — | Force white on `html`, `body`, and all containers. |
| Primary ink | `#111111` | `18.88:1` | Headings, series titles, issue names, markers. |
| Secondary / muted ink | `#4A4A4A` | `8.86:1` | Years, notes, classifications, cross-references. |
| Heavy section rule | `#111111` (`1pt–1.5pt`) | `18.88:1` | Era top borders, masthead bottom rule. |
| Hairline divider | `#999999` (`0.5pt`) | `2.85:1` | Non-text decorative row dividers only (never text!). |
| Block outline | `#333333` (`0.75pt`) | `12.63:1` | Clean reading block framing (replaces dark card fills). |

**Stripped Effects:** `box-shadow: none`, `text-shadow: none`, `backdrop-filter: none`, `background-image: none`, rounded corners flattened to `0`, sticky/fixed positioning reset to `static`, scrollable panes (`overflow: auto`, `max-height`) expanded to full document height.

---

## 2. Page Setup & Typography (US Letter + A4 Safe)

```css
@page {
  size: auto;
  margin: 14mm 12mm 16mm 12mm;
}
```

- Using `size: auto` allows readers on both **US Letter** (8.5 × 11 in) and **A4** (210 × 297 mm) to print without awkward clipping or scaling.
- **Typography Ramp (Print Points):**
  - Archival Masthead: `18pt` Barlow Condensed Bold, uppercase tracking `0.02em`.
  - Era Heading: `13pt` Barlow Condensed Bold, bottom `1pt solid #111111` rule.
  - Lane Subheading: `8.5pt` Inter Bold, uppercase tracking `0.06em`.
  - Block Title + `displayRange`: `9.5pt` Inter SemiBold + `8pt` JetBrains Mono.
  - Issue Checklist Row: `8pt` Inter Regular, `1.35` line-height, `tabular-nums`.
  - Print Metadata / Legend: `7.5pt` JetBrains Mono, `#4A4A4A`.

---

## 3. Hidden Chrome vs. Print-Only Elements

### 3.1 Always Hidden in Print (`display: none !important`)

- Skip link (`.skip-link`)
- Navigation rails & sidebars (`.era-rail`, `.era-sidebar`, `nav`, `aside.sidebar`)
- Interactive header actions (`.app-header__actions`, search trigger, backup trigger, print trigger, continue link)
- View toggles & lane filter tabs (`.view-toggle`, `.lane-tabs`)
- Search & faceted filter panels (`.filter-bar`, `.search-bar`, `[role="search"]`)
- Block/card buttons (`Mark Block Read`, `Skip optional`, `Expand Issues`, `Open Fine Order`) via `.no-print` / `[data-print="hide"]`
- Modals, backdrop scrims, drawers (`.modal`, `.drawer`, `.backdrop`), and toast region (`.toast-region`, `[aria-live="polite"]` transient notifications)
- Screen-only decorative icons/SVGs (`.screen-only`) and raw HTML checkboxes (`input[type="checkbox"]`) when replaced by archival text markers.

### 3.2 Shown Only in Print (`.print-only { display: block !important; }`)

1. **Archival Cover Masthead** at the top of Page 1:
   - Title: `Comic Manager — Marvel Chronological Reading Guide`
   - Subtitle: `Bendis Avengers Era (2004–2013) & Hickman Secret Wars Saga (2009–2016) · Zero-Spoiler Archival Checklist`
   - Live Metadata Line: `Exported: YYYY-MM-DD · Progress: <read> / <total> unique issues (<pct>%) · <skipped> skipped`
   - Active Filter Line (only if printed while filtered): `Filter scope: ...`
   - Legend: `[x] Completed   [ ] Unread (or partial block with count)   [–] Skipped`
2. **Expanded Full Hierarchy:** Every Era (1–12), Lane group, Reading Block, issue checklist, and Fine Crossover interleaved sequence renders expanded even if collapsed on screen. (Single-column stacked flow guarantees clean legibility on both A4 and Letter without cramming three narrow columns onto ~186mm printable width.)
3. **Optional Running Footer / Notes:** Static neutral footer line (`Zero-spoiler canonical checklist · Progress counts unique issue IDs once.`).

---

## 4. Live Reading Status Markers (`[x]` / `[ ]` / `[–]`)

Exactly three monospace archival markers represent live reading status across both blocks and individual issues:

| State | Marker | Example Rendering |
| :--- | :---: | :--- |
| Completed | `[x]` | `[x] Mighty Avengers (2007) #1` |
| Unread | `[ ]` | `[ ] Secret Invasion (2008) #3` |
| In Progress (block summary) | `[ ]` | `[ ] Secret Invasion (2008) #1–8  (2/8 read)` |
| Skipped | `[–]` | `[–] Optional Tie-In #1  (Skipped)` |

**No Double-Marker Contract for `frontend-engineer`:**
- **Preferred path:** Render a dedicated `<span className="print-only print-marker" aria-hidden="true">[x]</span>` (using exact string `[x]`, `[ ]`, or `[–]`) directly inside each printable block header and issue row, while placing `.screen-only` on the screen checkbox/icon wrapper.
- **Fallback CSS path (if a row carries `data-print-status` without a `.print-marker` child):** `src/styles/print.css` provides `[data-print-status="completed"]::before { content: "[x] "; }`, `[data-print-status="unread"]::before` / `in-progress` → `"[ ] "`, and `[data-print-status="skipped"]::before { content: "[–] "; }`. Use **one** approach per element so markers never render twice.

---

## 5. Document Organization & Cross-Lane Deduplication

Printed order follows strict chronological reading flow:

```text
PAGE 1
  Archival Masthead + Live Progress Summary + Legend
  Era 00: Origins & Prior Dossiers (2000–2006)
    ■ Bendis / Avengers | ● Origins & Supporting | ◆ Hickman / Secret Wars
    (only non-empty lanes printed inside each Era)
    [ ] The Sentry (2000) #1–5                        (Origin Dossier · 0/5)
        [ ] #1   [ ] #2   [ ] #3   [ ] #4   [ ] #5
    [ ] Secret War (2004–2005) #1–5                   (Precursor · 0/5)
        ...
  Era 01: Disassembled & House of M (2004–2006)
    ...
  Era 04: Secret Invasion (2008)
    Cross-Lane Convergence: Secret Invasion
    Fine Interleaved Reading Sequence (Required & Optional):
      01. [x] [Required] Secret Invasion #1           — Main event chapter
      02. [ ] [Optional] Mighty Avengers #12          — Also listed in Era 03
      ...
```

- **Lane Encoding in B&W:** Use plain Unicode geometric prefixes paired with lane label text (`● Origins & Supporting`, `■ Bendis / Avengers`, `◆ Hickman / Secret Wars`) in crisp `#111111` ink — legible on monochrome laser printers!
- **Shared Cross-Lane Issues:** Full `[x]`/`[ ]`/`[–]` issue rows print once under the canonical primary block. Secondary lane/crossover references print compactly with `→ Listed under <Primary Block>` so paper readers never check off the same canonical issue twice.
- **Dense Issue Grids:** Long ongoing blocks (`10+` issues) may print their issue list in `2` or `3` compact CSS columns inside the block (`column-count: 2` or `grid-template-columns: repeat(2, minmax(0, 1fr))`) to keep total PDF page count practical without shrinking text below `8pt`.

---

## 6. Pagination & Break Rules

| Selector | Rule | Rationale |
| :--- | :--- | :--- |
| `.era-section__header`, `.lane-section__header`, `.crossover-section__header`, `h1`, `h2`, `h3` | `break-after: avoid; page-break-after: avoid;` | Never leave an orphaned heading at the bottom of a page. |
| `.reading-block`, `.crossover-block`, `.convergence-banner`, `.print-masthead` | `break-inside: avoid; page-break-inside: avoid;` | Keep each reading block header and checklist intact together. |
| `.reading-block--long` (blocks > 24 issues) | `break-inside: auto;` (rows keep `break-inside: avoid`) | Prevents oversized blank gaps if a single block approaches a full page height. |
| `.issue-row`, `.crossover-step` | `break-inside: avoid; page-break-inside: avoid;` | Never slice a single checklist row across pages. |
| `p`, `li` | `orphans: 3; widows: 3;` | Avoid stray single-line fragments across page breaks. |
| `thead` | `display: table-header-group;` | Repeats headers cleanly if tabular layouts are used. |
| `.print-page-break` | `break-before: page;` | Optional utility if an appendix or Fine Crossover overview starts fresh. |

---

## 7. Verification Checklist (`qa-engineer`)

Using Playwright `await page.emulateMedia({ media: 'print' })`:
1. Confirm `getComputedStyle(document.body).backgroundColor` resolves to `rgb(255, 255, 255)` and text color to `rgb(17, 17, 17)`.
2. Confirm interactive chrome (`.era-rail`, `.era-sidebar`, `.view-toggle`, `.filter-bar`, `.app-header__actions`, `.toast-region`, `.modal`, `.drawer`) computes to `display: none`.
3. Confirm `.print-only` archival masthead & legend compute to `display: block` and display live deduplicated counts matching `defaultUserProgress` (`25` read baseline).
4. Confirm `[x]` appears for `S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`, `[ ]` for unread issues, and `[–]` when an optional issue/block is marked skipped.
5. Confirm all 12 eras and Fine Crossover sections are legible with zero text clipping or spoilers.
6. Generate a PDF snapshot (`page.pdf({ format: 'A4', printBackground: false })`) during final QA to verify clean margins, typography, and `break-inside: avoid` pagination.
