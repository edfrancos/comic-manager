# Wireframes & Interaction Flows — Comic Manager (Infographic Comic Map)

> **Owner:** `ui-ux-information-designer` · **Status:** v2.0 (Obsidian Poster + Up Next)
> **Viewports:** Mobile `390×844` (mobile-first base) · Desktop `1440×900` (3-column poster swimlanes).
> **Baseline:** Exact initial baseline is **25 unique issues** (`S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`), resuming inside **Era 04: Secret Invasion**.
> **Spoiler Policy:** Zero plot descriptions appear in any label, wireframe, or status message.

---

## 1. Three-Level Chronological Hierarchy (12 Eras)

| Index | Era Name | Span | Convergence Node (`⇄`) | Baseline Status |
| :---: | :--- | :---: | :---: | :--- |
| `00` | Origins & Prior Dossiers | 2000–2006 | — | Saved to read later |
| `01` | Disassembled & House of M | 2004–2006 | — | Saved to read later |
| `02` | Civil War | 2006–2007 | `⇄` | Saved to read later |
| `03` | The Initiative | 2007–2008 | — | Partial (*Mighty Avengers* baseline) |
| `04` | **Secret Invasion** | 2008 | `⇄` | **Active Focus & Up Next anchor** |
| `05` | Dark Reign | 2008–2009 | `⇄` | Upcoming parallel hub |
| `06` | Siege | 2010 | `⇄` | Fine Crossover |
| `07` | Heroic Age | 2010–2011 | — | Contains *S.H.I.E.L.D. (2010) #1–6* |
| `08` | Fear Itself | 2011 | `⇄` | Upcoming |
| `09` | Avengers vs. X-Men | 2012 | `⇄` | Upcoming |
| `10` | Marvel NOW! / Hickman | 2012–2015 | `⇄` | Fine Crossovers (*Infinity*, *Time Runs Out*) |
| `11` | Secret Wars | 2015–2016 | `⇄` | Saga conclusion |

---

## 2. Obsidian Header & Up Next Focus Strip

### 2.1 Mobile (`390px`)

```text
+------------------------------------------+  <- #12171F surface-1 + subtle hairline
| COMIC MANAGER          [Search] [≡ More] |     icons inherit currentColor (>= 44x44)
|------------------------------------------|
| 25 / N read (P%)    [Resume: Secret Inv.]|  <- crimson pill CTA (#C9342D / #FFFFFF)
| (======>...............................) |  <- 6px rounded pill progress track
+------------------------------------------+
```

### 2.2 Desktop (`1440px`)

```text
+----------------------------------------------------------------------------------------------------+
| COMIC MANAGER · Bendis & Hickman Map     25 / N unique (P%)  (======>....................)          |
|                                   [Active Focus: Secret Invasion] [Search] [Analytics] [Backup] [Print]
+----------------------------------------------------------------------------------------------------+
```

- **Up Next Spotlight Card (Top of Active Era):** Compact obsidian `#161D27` card with `3px` active track rail, circular `28px` milestone node, neutral metadata (`Era 04 · Up Next · X issues remaining`), single crimson primary CTA (`Continue Reading →` or `Open Fine Order →`), and secondary slate button (`Mark Next Read`). Never uses glaring white rectangles.

---

## 3. Level 1 — Era Map Navigation

### 3.1 Mobile (`390px`) — Horizontal Snap Rail

Only `.snap-rail` scrolls horizontally; `document.documentElement.scrollWidth <= 390`.

```text
+------------------------------------------+
|  (02) Civil War   (03) Init.  *(04) SI⇄  |  <- circular node badge (28px) + pill chip
|   0/N             11/N         14/N      |     min-height >= 44px
+------------------------------------------+
```

### 3.2 Desktop (`1440px`) — Sticky Left Track Sidebar (`268px`)

```text
+--------------------------+
| ERAS (12)                |  <- #12171F sticky rail
|--------------------------|
|  (00) Origins       0/N  |  <- subtle vertical spine connecting era nodes
|   |   (====.............)|
|  (01) Disassembled  0/N  |
|   |                      |
|  (03) Initiative   11/N  |
|   |                      |
| ▌(04) Secret Inv.⇄ 14/N  |  <- active: crimson/track dot + #1E2735 fill
|   |   (========>........)|
|  (05) Dark Reign ⇄  0/N  |
|  ...                     |
|  (11) Secret Wars⇄  0/N  |
|--------------------------|
| TRACK KEY                |
| ● Origins & Extras       |  <- #3B9AE1 / #7EC4F8
| ■ Bendis / Avengers      |  <- #E0463E / #FF938D
| ◆ Hickman / Secret Wars  |  <- #E0A82E / #F5CB69
| ⇄ Convergence bridge     |  <- neutral #F4F6F8
+--------------------------+
```

---

## 4. Level 2 — Poster Swimlanes vs. Linear Order

### 4.1 Mobile (`390px`) — Lane Filter Pills + Stacked Spine

```text
+------------------------------------------+
| ERA 04 · 2008                            |
| SECRET INVASION                          |  <- <h1> Barlow Condensed
|                                          |
| +--------------------------------------+ |
| | (▶) UP NEXT · Secret Invasion #1–8   | |  <- Up Next spotlight card (12px radius)
| | [Open Fine Order]  [Mark Block Read] | |     crimson primary + slate secondary
| +--------------------------------------+ |
|                                          |
| View: (• Swimlanes) (  Linear )          |  <- >= 44px segmented toggle
| (All) (● Orig) (■ Bendis) (◆ Hickman)    |  <- rounded pill filter chips (>= 44px)
|                                          |
| (⇄) Secret Invasion Convergence Bridge   |  <- clean poster milestone connector
|                                          |
| ●─── [ Comic Block Card (12px radius) ]  |  <- 3px track spine + 14px node dot
| |                                        |
| ■─── [ Comic Block Card (12px radius) ]  |
+------------------------------------------+
```

### 4.2 Desktop (`1440px`) — 3-Column Poster Track Swimlanes

Vertical `3px` track spines (`--track-width`) tie each lane's rounded `12px` comic cards together into an instantly scannable infographic map, interrupted only by full-width Convergence Bridge banners (`grid-column: 1 / -1`) at shared milestones.

```text
+-----------------------+-------------------------------------------------------------------------------+
| [Sticky Era Rail]     | ERA 04 · 2008                         [Swimlanes | Linear]  [Search / Filter] |
|                       | SECRET INVASION                       14 / 46 unique read  (=====>........)   |
|                       | [ UP NEXT spotlight strip: series, range, remaining, [Open Fine Order →] ]    |
|                       |                                                                               |
|                       |  ● ORIGINS & EXTRAS      ■ BENDIS / AVENGERS      ◆ HICKMAN / SECRET WARS     |
|                       |   |                       |                        |                          |
|                       |  (o) [ Block Card 12px ] (■) [ Block Card 12px ]  (·) Quiet empty track slot  |
|                       |   |                       |                        |                          |
|                       |   |                      (■) [ Block Card 12px ]   |                          |
|                       |  +-------------------------------------------------------------------------+  |
|                       |  | (⇄) CONVERGENCE BRIDGE · Secret Invasion                                |  |
|                       |  | Links ● Origins, ■ Bendis   ·   [Open Fine Issue-by-Issue Order →]      |  |
|                       |  +-------------------------------------------------------------------------+  |
|                       |  (o) [ Block Card 12px ] (■) [ Block Card 12px ]   |                          |
+-----------------------+-------------------------------------------------------------------------------+
```

### 4.3 Recommended Linear Order View

Single centered column (`max-width: 780px`) connected by one vertical reading spine, numbering each step (`01`, `02`, ...) with its track-colored circular node badge (`28px`), classification pill, dependency hint (`After: ...`), and live actions.

---

## 5. Comic Reading Block Card Anatomy (12px Radius, Max Depth 2)

```text
+▌-------------------------------------------------------+  <- #161D27, 12px radius,
|▌ (■ Bendis / Avengers) (Core)         (◐ In Progress)  |     3px colored left rail,
|▌                                                       |     subtle 0 2px 10px shadow
|▌ Secret Invasion                                       |  <- #F4F6F8 17px SemiBold
|▌ 2008 · #1–8                                           |  <- JetBrains Mono #8B98AB
|▌                                                       |
|▌ (⇄ Shared with ◆ Hickman · counted once)              |  <- dashed pill xref chip
|▌ (==========>............................)  2 / 8 read |  <- 6px rounded pill track
|▌                                                       |
|▌ Neutral 1–2 line publishing/structure note.           |  <- #A4B0C2
|▌ Precursor: (New Avengers #38–39 →)                    |  <- rounded pill dep chips
|▌                                                       |
|▌ [Mark Block Read]  [Skip optional]  [▾ Issues (8)]    |  <- crimson primary (#C9342D)
|▌ [Open Fine Order: Secret Invasion →]                  |     slate secondary (#212B3A)
|▌ ----------------------------------------------------- |  <- subtle hairline divider
|▌ [x] #1  Secret Invasion #1              (Also ◆)      |  <- 44px touch row
|▌ [ ] #2  Secret Invasion #2                            |
+▌-------------------------------------------------------+
```

**Button State Treatment:**
- Unread / In Progress → Primary **crimson** `.btn--primary` (`Mark Block Read`, `#C9342D` / `#FFFFFF`).
- Completed → Subtle **emerald** `.btn--completed` (`✓ Completed`, `rgba(52, 179, 123, 0.14)` / `#66DAA5`), clicking offers revert/unread.
- Skipped → Recessed `#10151C` dashed card, `#8B98AB` strikethrough title (AA `6.26:1`), slate `.btn--secondary` (`Restore Block`).

---

## 6. Level 3 Drawer, Search/Filters, Backup Modal & Feedback States

All structural flows remain identical to v1 with updated Obsidian Poster styling (`#161D27` surfaces, `12px` radii, `#C9342D` primary confirm, `#212B3A` secondary actions, `#7EC4F8` focus rings, `#69778C` form borders):

- **Level 3 Fine Crossover Drawer:** Full-height mobile slide-over / `500px` desktop right drawer with `All steps` vs `Required only` segmented pills, numbered circular node steps, `Required` (solid) vs `Optional` (dashed) pills, and live sync with Level 2 + global totals.
- **Search & Faceted Filter Bar:** Multi-token text search + track/status/classification/flag pill chips (`>= 44px` on mobile) + scope toggle (`This Era` / `All 12 Eras`).
- **Backup / Import / Export / Reset Modal:** Export JSON, validate-before-apply Import preview (matched, alias-migrated, preserved unknown IDs), `Reset to Initial Baseline (25 issues)`, and `Clear All Progress (0 issues)` with `role="alertdialog"` confirmation (`#B93A33` / `#FFFFFF`).
- **Empty / Error / Warning / Toast States:** Quiet `#161D27` empty filter panel with `Clear Filters`, `#FF938D` inline `role="alert"` error banner, `#F5CB69` storage warning banner, and `aria-live="polite"` toast with `Undo` + `×` (`>= 44px`).
