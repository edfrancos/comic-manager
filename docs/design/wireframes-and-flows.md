# Wireframes & Interaction Flows — Comic Manager

> **Owner:** `ui-ux-information-designer` · **Status:** v1.0
> **Viewports:** Mobile `390×844` (base mobile-first) · Desktop `1440×900` (3-column parallel swimlanes).
> **Data Placeholders:** Final issue counts come dynamically from `data/chronology.json` (rendered as `N` in structural diagrams). Initial baseline is **exact**: **25 unique issues** (`S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`), resuming at **Secret Invasion**.
> **Spoiler Policy:** Zero plot descriptions appear in any wireframe label, example note, or state message.

---

## 1. Three-Level Chronological Hierarchy & Era Roster

| Index | Era Name | Span | Convergence Milestone Marker | Default Role |
| :---: | :--- | :---: | :---: | :--- |
| `00` | Origins & Prior Dossiers | 2000–2006 | — | Saved to read later |
| `01` | Disassembled & House of M | 2004–2006 | — | Saved to read later |
| `02` | Civil War | 2006–2007 | `⇄` | Saved to read later |
| `03` | The Initiative | 2007–2008 | — | Partially completed (*Mighty Avengers* baseline) |
| `04` | **Secret Invasion** | 2008 | `⇄` | **Active resume anchor (Fine Crossover)** |
| `05` | Dark Reign | 2008–2009 | `⇄` | Upcoming parallel hub |
| `06` | Siege | 2010 | `⇄` | Fine Crossover |
| `07` | Heroic Age | 2010–2011 | — | Contains *S.H.I.E.L.D. (2010) #1–6* baseline |
| `08` | Fear Itself | 2011 | `⇄` | Upcoming |
| `09` | Avengers vs. X-Men | 2012 | `⇄` | Upcoming |
| `10` | Marvel NOW! / Hickman | 2012–2015 | `⇄` | Fine Crossovers (*Infinity*, *Time Runs Out*) |
| `11` | Secret Wars | 2015–2016 | `⇄` | Saga conclusion |

*Note on convergence marker:* Always render the neutral inline SVG `⇄` icon (`--ink-primary`) on eras that link parallel lanes, keeping the bare diamond `◆` strictly exclusive to the Hickman lane.

---

## 2. Shell & Global Header (Progress Strip)

### 2.1 Mobile (`390px`)

```text
+------------------------------------------+
| COMIC MANAGER          [Search] [≡ More] |  <- 56px min height; icons >= 44x44
|------------------------------------------|
| 25 / N read (P%)       [Continue → SI]   |  <- tabular-nums + jump link >= 44px
| [====>.................................] |  <- 4px global progress bar (sage/chalk)
+------------------------------------------+
```

*`[≡ More]` opens a compact action sheet containing:* `Backup / JSON Import & Export`, `Print / PDF Export`, `View Legend`, `Reset / Clear Progress` (keeps the 390px top bar calm and prevents header wrapping/overflow).

### 2.2 Desktop (`1440px`)

```text
+---------------------------------------------------------------------------------------------------+
| COMIC MANAGER · Bendis & Hickman Archive    25 / N unique issues (P%) [====>.........]            |
|                                  [Continue: Secret Invasion →] [Search / Filter] [Backup] [Print] |
+---------------------------------------------------------------------------------------------------+
```

- **Global Count Guarantee:** Counts **unique canonical issue IDs** only. Shared cross-lane issues (e.g., *Mighty Avengers (2007) #13, #18*, *Secret War (2004) #1–5*) increment the counter exactly once.
- **`Continue: Secret Invasion →`:** Scrolls to / activates Era `04` (or the reader's earliest incomplete block in the current resume arc) and sets keyboard focus to the target era heading.

---

## 3. Level 1 — Era Navigation

### 3.1 Mobile (`390px`) — Horizontal Snap-Scroll Rail

Only this `.snap-rail` container scrolls horizontally; the document body stays locked at `390px`.

```text
+------------------------------------------+
| ‹ [02 Civil War] [03 Initiat.] [*04 SI⇄] |  <- scroll-snap-type: x proximity
|   [ 4/18       ] [ 19/32     ] [ 2/24  ] |     each chip min-height: 44px
|   Active hairline underline on *04 SI    |
+------------------------------------------+
```

- Right/left subtle fade mask hints at off-screen eras without adding extra buttons.
- Clicking an era chip updates active era state, smoothly scrolls the chip into view (`inline: center`), and switches the Era view below.

### 3.2 Desktop (`1440px`) — Sticky Left Sidebar (`268px`)

```text
+-------------------------+
| ERAS (12)               |  <- uppercase eyebrow, sticky top: header-h
|-------------------------|
|   00 Origins     0/15   |
|   [...................] |
|   01 Disassem.   0/28   |
|   [...................] |
|   02 Civil War ⇄ 0/22   |
|   ...                   |
|   03 Initiative 19/N    |  <- Mighty Avengers #1-19 counted here
|   [==========>........] |
| ▌ 04 Secret Inv.⇄ 2/N   |  <- active: 3px left bar (#F2F0EB) + surface-2
|   [==>................] |
|   05 Dark Reign⇄ 0/N    |
|   06 Siege      ⇄ 0/N   |
|   07 Heroic Age  6/N    |  <- S.H.I.E.L.D. (2010) #1-6 counted here
|   [====>..............] |
|   ...                   |
|   11 Secret Wars⇄ 0/N   |
|-------------------------|
| LANE KEY                |
| ● Origins & Supporting  |
| ■ Bendis / Avengers     |
| ◆ Hickman / Secret Wars |
| ⇄ Convergence milestone |
+-------------------------+
```

- Clicking an era loads/scrolls to that era section; if viewport height is short (e.g., `720px` laptop), the sidebar scrolls independently (`overflow-y: auto; max-height: calc(100dvh - var(--header-h));`).

---

## 4. Level 2 — Parallel Swimlanes vs. Recommended Linear Order

### 4.1 Mobile (`390px`) — Lane Filter Tabs + Stacked Sections

```text
+------------------------------------------+
| ERA 04 · 2008                            |
| SECRET INVASION                          |  <- <h1> Barlow Condensed 28px
| ⇄ Fine crossover available · 2 / N read  |
|                                          |
| View: (• Swimlanes) (  Linear )          |  <- segmented toggle >= 44px high
|                                          |
| [All (3)] [● Orig] [■ Bendis] [◆ Hickm]  |  <- lane filter tabs >= 44px high
|                                          |
| +--------------------------------------+ |
| | ⇄ CONVERGENCE BRIDGE                 | |  <- full-width inline banner
| | Secret Invasion · Shared milestone   | |
| | Participating: ● Origins  ■ Bendis   | |
| | [Open Fine Order: Secret Invasion →] | |
| +--------------------------------------+ |
|                                          |
| ■ BENDIS / AVENGERS                      |  <- lane section header
| [ Reading Block Card ]                   |
| [ Reading Block Card ]                   |
|                                          |
| ● ORIGINS & SUPPORTING                   |
| [ Reading Block Card ]                   |
+------------------------------------------+
```

### 4.2 Desktop (`1440px`) — 3-Column Aligned Swimlanes

Left-to-right column order keeps foundations on the left, the main Bendis Avengers spine in the center, and Hickman's expanding saga on the right (matching `timeline-visualization` skill).

```text
+-----------------------+-----------------------------------------------------------------------------+
| [Era Sidebar 268px]   | ERA 04 · 2008                        [Swimlanes | Linear] [Search/Filter]   |
|                       | SECRET INVASION                      2 / N unique issues read   [===>.....] |
|                       | Neutral era summary (1–2 lines, publishing period & structure only).        |
|                       |                                                                             |
|                       |  ● ORIGINS & SUPPORTING    ■ BENDIS / AVENGERS     ◆ HICKMAN / SECRET WARS  |
|                       |  -----------------------   ---------------------   -----------------------  |
|                       |  [ Reading Block Card  ]   [ Reading Block Card]   [ (Quiet empty slot:  ]  |
|                       |                            [ Reading Block Card]   [  No active Hickman  ]  |
|                       |                                                    [  blocks in Era 04)  ]  |
|                       |                                                                             |
|                       |  +-----------------------------------------------------------------------+  |
|                       |  | ⇄ CONVERGENCE BRIDGE · Secret Invasion Crossover Hub                  |  |
|                       |  | Connects ● Origins, ■ Bendis   ·   [Open Fine Issue-by-Issue Order →] |  |
|                       |  +-----------------------------------------------------------------------+  |
|                       |                                                                             |
|                       |  [ Reading Block Card  ]   [ Reading Block Card]   [ ...                 ]  |
+-----------------------+-----------------------------------------------------------------------------+
```

- **Empty Lane Slot Handling:** When a lane has no blocks in an era (e.g., Hickman in early Bendis eras), display a quiet recessed dashed note (`No active blocks in this era`) at minimum height — never collapse the 3-column alignment, so readers can visually scan the timeline axis straight down across eras.
- **Zero Spaghetti Lines:** Do **not** draw crisscrossing SVG curves between distant cards. Express block-to-block dependencies with clean clickable chip references (`After: ...` / `Next: ...`) inside cards, plus full-width Convergence Bridge rows (`grid-column: 1 / -1`) at major hubs (*Secret Invasion*, *Dark Reign*, *Siege*, *Marvel NOW!*).

### 4.3 Recommended Linear Order View (DAG Topological Sort)

Triggered seamlessly via `[Swimlanes | Linear]` toggle (persisted in URL hash or session state). Centered single column (`max-width: 780px`) reading top-to-bottom:

```text
+-------------------------------------------------------------------------+
| RECOMMENDED LINEAR ORDER · Derived from reading dependencies            |
|                                                                         |
|  01  ■ Bendis / Avengers · [Core]                        [✓ Completed]  |
|      Mighty Avengers (2007) #1–19                        19 / 19 read   |
|      [Expand Issues]  [Also referenced in ◆ Hickman]                    |
|  ---------------------------------------------------------------------  |
|      ↓ After: Mighty Avengers (2007) #1–19                              |
|  02  ■ Bendis / Avengers · [Crossover Chapter]           [◐ In Prog.]   |
|      Secret Invasion (2008) #1–8                          2 / 8 read    |
|      [Mark Block Read]  [Open Fine Order →]  [Expand Issues]            |
|  ---------------------------------------------------------------------  |
|  03  ● Origins & Supporting · [Parallel Block]           [○ Unread]     |
|      ...                                                                |
+-------------------------------------------------------------------------+
```

---

## 5. Reading Block Card Anatomy (Depth 2 — Zero Nested Cards)

Uses a `3px` left accent border for the primary lane color (`--lane-bendis` / `--lane-hickman` / `--lane-origins`), `--surface-2` (`#202329`) fill, and `1px solid var(--border-hairline)`. All interior groups separate via **hairline horizontal rules and spacing**, never nested bordered boxes.

```text
+▌-------------------------------------------------------+
|▌ [■ Bendis / Avengers]  [Core]           [◐ In Prog.]  | <- Row 1: Lane badge + class + state
|▌                                                       |
|▌ Secret Invasion                                       | <- Row 2: Series title (17px SemiBold)
|▌ 2008 · #1–8                                           | <- Row 3: Monospace displayRange
|▌                                                       |
|▌ ⇄ Shared ref: ◆ Hickman (canonical IDs counted once)  | <- Optional cross-lane xref chip
|▌                                                       |
|▌ [=========>.............................] 2 / 8 read  | <- Row 4: Progress bar + tabular-nums
|▌                                                       |
|▌ Primary crossover block. Read via Fine Order below    | <- Row 5: Neutral 1–2 line note
|▌ for interleaved tie-in placement.                     |
|▌                                                       |
|▌ Precursor: [New Avengers #38–39 →]                    | <- Row 6: Jump chips (scroll + flash)
|▌                                                       |
|▌ [ Mark Block Read ]  [Skip optional]  [▾ Issues (8)]  | <- Row 7: >= 44px controls
|▌ [ Open Fine Order: Secret Invasion → ]                | <- Row 8: Only if crossover-linked
|▌ - - - - - - - - - - - - - - - - - - - - - - - - - - - | <- Hairline rule when expanded
|▌ [x] #1  Secret Invasion #1              [Also ◆]      | <- Checklist row (44px hit target)
|▌ [x] #2  Secret Invasion #2                            |
|▌ [ ] #3  Secret Invasion #3                            |
|▌ ...                                                   |
+▌-------------------------------------------------------+
```

**State Variants:**
- **Unread:** Empty bar, `[○ Unread]` muted pill, primary button reads `Mark Block Read`.
- **In Progress:** Chalk (`#DFDAD0`) partial fill bar, `[◐ In Progress]`, primary button reads `Mark Block Read`.
- **Completed:** Settled `#181A1E` surface, sage `#4EA87C` full bar, `[✓ Completed]` badge, button turns secondary `Mark Unread`.
- **Skipped:** Recessed `#16181C` surface, dashed `#2E333E` border, title in `--ink-tertiary` (AA `5.17:1` — NO `opacity` drop), `[– Skipped]`, button reads `Restore Block`. Optional skip button appears only when `optional: true`.

---

## 6. Level 3 — Fine Issue-by-Issue Crossover Drawer

Opens on top of Level 2 (never destroys scroll position). **Mobile:** full-height slide-over (`100dvh`, `padding-bottom: env(safe-area-inset-bottom)`). **Desktop:** right-docked drawer (`500px` wide) over `--surface-scrim`. Closes via `✕`, backdrop tap, or `Escape` key (returning focus to opener).

```text
+----------------------------------------------------+
| FINE CROSSOVER ORDER                           [✕] |  <- 44x44 close button
| Secret Invasion (2008)                             |  <- Drawer <h2>
| 2 / 8 required · 3 / 18 total read                 |  <- Live synced counters
| [=====>..........................................] |
| Filter: (• All steps 18)  (  Required only 8 )     |  <- >= 44px segmented control
|----------------------------------------------------|
| 01  [x] ■ Secret Invasion #1          [Required]   |  <- Single-row 56px min height
|         Main event chapter                         |     neutral role label only
|----------------------------------------------------|
| 02  [ ] ■ Mighty Avengers #12         [Optional]   |
|         Parallel series continuation · [Also ◆]    |     shared canonical tag
|----------------------------------------------------|
| 03  [x] ■ Secret Invasion #2          [Required]   |
|         Main event chapter                         |
|----------------------------------------------------|
| 04  [ ] ● Tie-In Series #1            [Optional]   |
|         Editorial tie-in                           |
| ...                                                |
|----------------------------------------------------|
| Live-synced with Level 2 blocks & global totals.   |  <- Footer hint
| [Mark Required Read]           [Done / Close]      |
+----------------------------------------------------+
```

- Checking/unchecking any issue inside Level 3 immediately updates: (1) drawer progress, (2) parent Level 2 Reading Block card(s) and expanded checklist, (3) Era counter, and (4) Global Progress Strip.
- Same applies to *Siege*, *Infinity*, and *Time Runs Out*.

---

## 7. Search & Faceted Filter Bar / Drawer

- **Desktop:** Expandable clean horizontal panel tucked directly below the sticky header (pushes content down cleanly, no floating overlap).
- **Mobile:** Dedicated slide-down sheet / drawer keeping the phone viewport uncluttered.

```text
+---------------------------------------------------------------------------------------------------+
| Search: [ Series title, issue code, era...                      ] [×]   Showing 14 / M blocks     |
| Lane:   [● Origins] [■ Bendis] [◆ Hickman]    Status: [Unread] [In Progress] [Completed] [Skipped]|
| Type:   [Core] [Precursor] [Tie-In] [Crossover] [Optional Extra]   Flags: [Fine Order] [Shared]   |
| Active: 2 filters · [Clear all filters]                                                           |
+---------------------------------------------------------------------------------------------------+
```

- Typing updates matches immediately (`<= 16ms` pure client filter via `src/domain/filter.ts`).
- When filters are active across eras, either filter within the active era or display an inline toggle: `(• This Era) ( All 12 Eras )`.

---

## 8. Backup / Import / Export / Reset Modal

`role="dialog"`, `aria-modal="true"`, `max-width: 560px`, centered over `--surface-scrim`. Focus trapped inside; `Escape` closes unless a destructive confirmation requires an explicit cancel.

```text
+--------------------------------------------------------+
| BACKUP & READING DATA                              [✕] |
| All progress stays on this device in localStorage.     |
|--------------------------------------------------------|
| EXPORT                                                 |
| 25 unique issues read · 0 skipped · Schema v1          |
| [ Download Progress JSON ]   [ Copy JSON to clipboard ]|
|--------------------------------------------------------|
| IMPORT (Preview before applying)                       |
| [ Choose .json backup file ]  or paste JSON below:     |
| +----------------------------------------------------+ |
| | { "schemaVersion": 1, ... }                        | |
| +----------------------------------------------------+ |
| [ Validate Preview ]                                   |
| (After validation:                                     |
|  Matched: 25 · Alias-migrated: 0 · Unknown kept: 0     |
|  [ Cancel ]                   [ Apply Imported Data ]) |
|--------------------------------------------------------|
| RESET CONTROLS                                         |
| [ Reset to Initial Baseline (25 issues) ]              |
| [ Clear All Progress (0 issues) ]  <- danger text btn  |
+--------------------------------------------------------+
```

- **Two-Step Destructive Safety:** Clicking `Reset to Initial Baseline` or `Clear All Progress` switches to an inline `role="alertdialog"` confirmation panel describing exact counts affected (`25 baseline issues` vs `0 issues`) with `[Cancel]` focused by default and explicit confirm button (`--danger-solid-bg` for Clear All).
- **Unknown ID Preservation:** Import preview explicitly displays how many unknown/legacy IDs are preserved untouched for forward compatibility.

---

## 9. Empty, Error & Toast Feedback States

| State | Visual Pattern | Copy Example (Spoiler-Free) |
| :--- | :--- | :--- |
| **No filter matches** | Centered quiet block inside `--surface-1` hairline box, zero cartoons. | `"No reading blocks match the current search and filters."` + `[Clear all filters]` button. |
| **Invalid JSON import** | Inline alert (`role="alert"`) using `--danger-bg` + `--danger-text` (`5.73:1`). | `"Import could not be validated. Expected a JSON object containing schemaVersion and issue status records. Your current progress was not modified."` |
| **Storage unavailable / quota** | Slim dismissible top warning banner inside `<main>`. | `"Browser storage is unavailable in this session. Export a JSON backup before closing to keep your progress."` |
| **Bulk action toast** | Single stacked toast (`aria-live="polite"`), bottom-center on mobile (above safe area), bottom-right on desktop. Auto-dismiss 5s; pauses on hover/focus. | `"Marked 8 issues read in Secret Invasion"` · `[Undo]` · `[×]` (both `>= 44×44` tap targets). |
| **Print popup / helper notice** | Subtle status message before `window.print()`. | `"Preparing archival print layout (black-on-white checklist reflecting current progress)."` |

---

## 10. Core User Flows

1. **First Load → Resume Secret Invasion:**
   - App hydrates `defaultUserProgress` (25 unique read issues: `S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`).
   - Header displays exact deduplicated count (`25 / N`).
   - Clicking `Continue: Secret Invasion →` jumps straight to Era `04`, highlights the Convergence Bridge, and lets the reader open `Fine Order: Secret Invasion →`.
2. **Track a Block & Undo:**
   - Tapping `Mark Block Read` flips every canonical issue inside the block to `read`, animates the bar to `100%` sage (instant under reduced-motion), updates Era + Global counters, and triggers a polite toast with 1-tap `Undo`.
3. **Interleaved Crossover Tracking:**
   - Reader opens Level 3 Fine Crossover Drawer → checks off `#1` → closes via `Escape` → sees Level 2 block card, Era counter, and Global count already synchronized.
4. **Parallel ↔ Linear Switch:**
   - Reader switches `[Swimlanes | Linear]` → reads strict dependency-ordered sequence → switches back without losing selected era or scroll context.
5. **Safe Backup Round-Trip:**
   - Export JSON → test Reset to `0` → Import JSON → verify preview shows matched IDs → Apply → verify exact restoration including `skipped` flags and unknown legacy IDs.
6. **Print / PDF Archival Export:**
   - Click `Print / PDF` → triggers `window.print()` → `@media print` strips all chrome and outputs a pure black-on-white archival checklist reflecting live `[x]` / `[ ]` / `[–]` state.
