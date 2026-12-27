# Editorial Decisions & Continuity Architecture Log

> **Internal Editorial Record — `marvel-continuity-architect` (`2026-12-22`)**  
> Scope: Architecture of [`data/chronology.json`](../../data/chronology.json) and [`data/id-registry.json`](../../data/id-registry.json) (`datasetVersion: "1.0.0"`), derived from [`research/catalog/bibliographic-catalog.json`](../catalog/bibliographic-catalog.json) (77 series, 713 unique canonical issues).  
> This document is internal-only under `research/evidence/` and MUST NEVER be bundled into `data/`, `src/`, `public/`, or `dist/`.

---

## 1. Dataset Summary & Baseline Verification

| Metric | Value | Notes |
| :--- | :---: | :--- |
| **Eras (Level 1)** | `12` | `era-00-origins` (`"00"`) through `era-11-secret-wars` (`"11"`) |
| **Parallel Lanes (Level 2)** | `3` | `lane-origins-extras` (cerulean / circle), `lane-bendis` (crimson / square), `lane-hickman` (gold / diamond) |
| **Canonical Series** | `77` | Exact 1:1 mirror of `bibliographic-catalog.json` |
| **Unique Canonical Issues** | `713` | Every catalog issue exists exactly once in `issues[]` and belongs to one primary home block |
| **Reading Blocks (Level 2)** | `72` | Cohesive complete-run blocks; zero partial-cameo fragmentation outside `fineOrderGroups[]` |
| **Fine-Order Groups (Level 3)** | `8` | 4 required (`fine-secret-invasion`, `fine-siege`, `fine-infinity`, `fine-time-runs-out`) + 4 optional (`fine-civil-war`, `fine-fear-itself`, `fine-avx`, `fine-ff-bridge`) |
| **DAG Dependencies** | `96` | Acyclic graph using `mandatory`, `recommended`, `series-continuation`, and `convergence` edges |
| **Multi-Lane Convergences** | `5` | `conv-origins-to-bendis`, `conv-secret-invasion`, `conv-dark-reign`, `conv-siege`, `conv-marvel-now-handoff` |
| **Ultimate Core Trunk Issues** | `26` | Strictly bounded to Hickman's 4 core Ultimate blocks (`<= 26` limit) |
| **Default Pre-Loaded Read Issues** | `25` | `shield-2010-1..6` (6) + `mighty-avengers-2007-1..19` (19); `activeEraId: "era-04-secret-invasion"` |

### Era-by-Era Issue Allocation & Initial Read State

| Code | Era ID | Period | Blocks | Unique Issues | Default Read | Active Focus |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| `00` | `era-00-origins` | 2000–2006 | 4 | 20 | `0` | — |
| `01` | `era-01-disassembled-house-of-m` | 2004–2005 | 6 | 50 | `0` | — |
| `02` | `era-02-civil-war` | 2005–2007 | 5 | 35 | `0` | — |
| `03` | `era-03-the-initiative` | 2007–2008 | 5 | 48 | `11` (`Mighty Avengers #1–11`) | — |
| `04` | `era-04-secret-invasion` | 2008 | 6 | 46 | `14` (`Mighty Avengers #12–19`, `S.H.I.E.L.D. (2010) #1–6`) | **Yes** |
| `05` | `era-05-dark-reign` | 2008–2009 | 7 | 70 | `0` | — |
| `06` | `era-06-siege` | 2009–2010 | 7 | 67 | `0` | — |
| `07` | `era-07-heroic-age` | 2010–2011 | 7 | 70 | `0` | — |
| `08` | `era-08-fear-itself` | 2011–2012 | 8 | 91 | `0` | — |
| `09` | `era-09-avx` | 2012 | 9 | 71 | `0` | — |
| `10` | `era-10-marvel-now-hickman` | 2012–2015 | 7 | 135 | `0` | — |
| `11` | `era-11-secret-wars` | 2015–2016 | 1 | 10 | `0` | — |
| **Total** | | | **72** | **713** | **25** | |

---

## 2. Core Editorial Decisions (EDR)

### EDR-01: Classification Mapping (`catalog.schema.json` -> `chronology.schema.json`)

The internal bibliographic catalog uses research-oriented classifications; these map deterministically to the public schema enum:

| Catalog Classification | Public Chronology Classification | Count | Editorial Scope |
| :--- | :--- | :---: | :--- |
| `core-series` | `core` | 524 | Main ongoing, limited, and event series from Guide A and Guide B |
| `necessary-tie-in` | `necessary-tie-in` | 164 | Direct crossover companions, one-shots, annuals, and verified omission `avengers-2010-29` |
| `pre-approved-addition` | `essential-precursor` | 24 | *The Sentry (2000) #1–5*, 5 Sentry 2001 one-shots, *Ares (2006) #1–5*, *The Sentry (2005) #1–8*, *Giant-Size Spider-Woman (2005) #1* |
| `volume-completion-candidate` | `volume-completion` | 1 | `ultimate-fallout-2011-1` (Rule 2 vs. Rule 4 decision; see EDR-05) |

---

### EDR-02: Canonical Single-Identity Cross-Lane Issues

Zero issues are duplicated inside `data/chronology.json` (`issues[]`). Cross-lane relevance is expressed solely through `laneIds[]`, `secondaryLaneIds[]`, `sharedLaneRefs[]`, and `convergences[]`:

1. **`secret-war-2004-1..5` (DUP-02)**
   - **Primary home:** `block-secret-war-2004` under `era-00-origins` / `lane-origins-extras`.
   - **Cross-lane linkage:** Carries `laneIds: ["lane-origins-extras", "lane-bendis"]`; block carries `secondaryLaneIds: ["lane-bendis"]` and `sharedLaneRefs` targeting `lane-bendis`.
   - **Continuity rationale:** Although Guide A Section 1 lists *Secret War #1–5* inside *Disassembled & House of M*, the pre-audit places it as a foundational dossier in Column 0 (*Origins*). Storing it canonically in Era 00 and connecting it to `block-new-avengers-1-10` via convergence node `conv-origins-to-bendis` and DAG edge `dep-003` (`type: "convergence"`) preserves both historical context and Bendis-lane discovery without duplication.

2. **`mighty-avengers-2007-13` and `mighty-avengers-2007-18` (DUP-01)**
   - **Primary home:** `block-mighty-avengers-12-19` under `era-04-secret-invasion` / `lane-bendis`.
   - **Cross-lane linkage:** Both issues carry `laneIds: ["lane-bendis", "lane-hickman"]`.
     - `block-mighty-avengers-12-19` declares `secondaryLaneIds: ["lane-hickman"]` and lists both issues in `sharedLaneRefs` targeting `lane-hickman`.
     - Hickman's setup block `block-secret-warriors-1-9` (`era-05-dark-reign` / `lane-hickman`) declares `secondaryLaneIds: ["lane-bendis"]` and lists both issues in `sharedLaneRefs` targeting `lane-bendis` — intentionally **without** duplicating them inside `block-secret-warriors-1-9.issueIds[]`.
     - Note on validator warnings: `scripts/validate-dataset.mjs` emits 2 informational `WARN` lines noting that `mighty-avengers-2007-13` and `#18` in `block-secret-warriors-1-9.sharedLaneRefs` are absent from `block-secret-warriors-1-9.issueIds[]`. This is intentional so Hickman's *Secret Warriors* block checklist remains strictly its 11 owned issues while still surfacing the cross-lane bridge back to the canonical Era 04 records.
   - **Continuity rationale:** Guide B Section 2 calls out only Nick Fury scenes from *Mighty Avengers #13* and `#18` to foreshadow *Secret Warriors* (specifically the Secret Warriors' recruitment and Nick Fury's hidden command structure against Hydra/Skrull infiltration). Rule 2 prohibits isolated cameo reads, and the reader already completed *Mighty Avengers (2007) #1–19* in full. Connecting `block-mighty-avengers-12-19` -> `block-secret-warriors-1-9` via `dep-038` (`type: "convergence"`) honors both the reader's full-volume baseline and Hickman's setup beat.

---

### EDR-03: Block Boundary Strategy & Complete-Block Rule (Rule 2)

Ongoing runs are grouped into cohesive, momentum-preserving blocks rather than fragmented into raw infographic snippets:

- **`The Pulse #1–10` (Era 01)** — Guide A splits `#1–5`, `#6–9`, and `#10` around *Secret War*, *New Avengers*, and *House of M*. Kept intact as `block-the-pulse-1-10` with a neutral note on `#10` indicating its parallel *House of M* timing.
- **`Young Avengers #1–8 + Special #1` (Era 01)** — Guide A splits `#1–6` and `#7–8, Special #1`. Combined into `block-young-avengers-1-8`.
- **`New Avengers #1–10` (Era 01)** — Guide A splits `#1–6` and `#7–10`. Combined into `block-new-avengers-1-10`, with `block-the-sentry-2005` (`#1–8`, *Reborn*) explicitly ordered right after `#10` via `recommended` dependency edge `dep-008`.
- **`New Avengers #16–25 + Annual #1` (Era 02)** — Kept as one cohesive block rather than splitting `#16–20`, `#21–23`, `#24`, `#25`. Issue-by-issue *Civil War* interleaving lives inside optional `fine-civil-war`.
- **`Avengers: The Initiative #1–13 + Annual #1` (Era 03)** — Guide A interleaves `#1–3`, `#4`, `#5`, and `#6–13` around *World War Hulk*. Kept intact as `block-initiative-1-13` alongside standalone `block-world-war-hulk`.
- **`New Avengers #26–37 + Annual #2` (Era 03) & `Mighty Avengers #1–11` (Era 03)** — Guide A interleaves these in 2–3 issue chunks. Grouped as complete blocks for Era 03 momentum.
- **`Mighty Avengers #20–31`, `New Avengers #48–60`, `Dark Avengers #1–12`, `Initiative #20–30 + Special #1` (Era 05)** — Grouped into cohesive *Dark Reign* run blocks rather than single-issue hops (`#20`, `#48–49`, `#1`, `#50–54`, etc.).
- **`Secret Warriors #10–28 + Siege: Secret Warriors #1` (Era 06)** — Kept intact inside `lane-hickman`, slotting `siege-secret-warriors-2010-1` between `#16` and `#17` inside the block array and adding a neutral placement note on that issue. Keeping *Siege: Secret Warriors #1* out of `fine-siege` keeps `fine-siege` strictly faithful to Guide A's core *Siege* crossover sequence.
- **`Avengers (2010) #1–12 + #12.1`, `New Avengers (2010) #1–13`, `Secret Avengers #1–12 + #12.1` (Era 07)** — Kept intact rather than splitting `#1–6` and `#7–12` around *Chaos War*.
- **`Avengers (2012) #1–44 + #34.1–34.2`, `New Avengers (2013) #1–33 + Annual #1`, `Avengers World #1–21` (Era 10)** — Kept as complete cohesive Hickman flagship blocks in Level 2, delegating issue-by-issue interleaving to required Level 3 sequences `fine-infinity` and `fine-time-runs-out`.

---

### EDR-04: Verified Gap Inclusion — `Avengers (2010) #29` (GAP-01)

- **Source discrepancy:** Guide A Section 9 (*Avengers vs. X-Men*) skips from `Avengers #28` directly to `Avengers #30`.
- **Verification:** `bibliographic-catalog.json` verifies *Avengers (2010) #29* (Bendis / Simonson, Aug 2012) is an official *AvX* tie-in issue.
- **Editorial resolution:**
  - Included canonically in `block-avengers-2010-25-30` (`#25–30`, `lane-bendis`, `era-09-avx`) with `classification: "necessary-tie-in"`.
  - Placed in `fine-avx` at step **33** (immediately after `new-avengers-2010-29` at step 32 and before `avengers-vs-x-men-2012-9` at step 34), respecting its real-world release/narrative position late in Act 2/Act 3 of *Avengers vs. X-Men*. (Narrative note: the issue depicts the Avengers' regrouping and internal tension around Hope Summers / Scarlet Witch in the later stretch of the conflict; kept strictly neutral in public metadata.)

---

### EDR-05: Rule 2 vs. Rule 4 Trade-Off — `Ultimate Fallout (2011) #1` (GAP-03)

- **Conflicting rules:**
  - **Rule 4 (Bounded Ultimate Scope):** Guide B Section 4 lists only `Ultimate Fallout #2–6 (partes de Hickman)`, deliberately bounding Ultimate Universe reading strictly to Hickman's Maker / Ultimate Republic / Ultimates trunk.
  - **Rule 2 (Complete Volumes / No Partial Reads):** Avoid asking the reader to skip issue `#1` of a 6-issue limited series, preserving cohesive volume reading.
- **Editorial resolution:** **Included `ultimate-fallout-2011-1` inside `block-ultimate-fallout` (`#1–6`) with `classification: "volume-completion"`.**
- **Scope impact check:**
  - *Ultimate Thor* (`4`) + *Ultimate Fallout* (`6`) + *Ultimate Comics: Hawkeye* (`4`) + *Ultimate Comics: Ultimates* (`12`) = **26 unique Ultimate issues total** — still strictly within the `MAX_ULTIMATE_ISSUES = 26` hard bound enforced by `scripts/validate-dataset.mjs`.
  - Zero peripheral Ultimate titles (*Ultimate Spider-Man*, *Ultimate X-Men*, *Cataclysm*, *Hunger*) were added.
  - *Rationale for keeping `#1`*: In continuity terms, *Ultimate Fallout #1* (Bendis / Bagley) establishes the immediate funeral aftermath of *Death of Spider-Man* that sets the emotional backdrop of `#2–6`, while marking it `volume-completion` lets completionist-averse readers distinguish it cleanly from Hickman's core `#2–6` chapters without leaking any plot details in the public UI.

---

### EDR-06: Placement of `S.H.I.E.L.D. (2010) #1–6` and `S.H.I.E.L.D. (2011) #1–6`

- **Placement decision:** Placed in `lane-hickman` under **`era-04-secret-invasion`** as two standalone blocks (`block-shield-2010` and `block-shield-2011`), linked only to each other via `series-continuation` (`dep-031`) with **no** artificial dependency edges gating *Secret Invasion*, *Secret Warriors*, or *Fantastic Four*.
- **Why Era 04 (instead of Era 00 `Origins`):**
  1. Keeps `era-00-origins`, `era-01-disassembled-house-of-m`, and `era-02-civil-war` strictly at **0 read issues** (`0%`), honoring the rule never to auto-mark earlier eras read.
  2. Displays the reader's completed Hickman foundation (`S.H.I.E.L.D. (2010) #1–6`, 6/6 read) directly beside their active *Secret Invasion* focus era alongside *Mighty Avengers #12–19* (8/8 read).
  3. Documents the real-world 2018 completion of `S.H.I.E.L.D. (2011) #5–6` via neutral issue notes (`"Published in 2018 to conclude the 2011 volume."`).

---

### EDR-07: Infographic Errata & Disambiguation Verification

| Ref | Source Issue | Applied Fix in `data/chronology.json` |
| :--- | :--- | :--- |
| **ERR-01** | `World War Hulk #2.5` | Atomic issues `world-war-hulk-2007-1` through `world-war-hulk-2007-5` in `block-world-war-hulk` |
| **ERR-02** | Repeated `New Avengers #51–54` | Single canonical occurrence inside `block-new-avengers-48-60` (`#48–60`, 13 issues) |
| **ERR-03** | Overlapping `Initiative #33–35` | Clean block `block-initiative-31-35` (`#31–35`, 5 issues) and deduplicated `fine-siege` order (`#33`, `#34`, then `#35`) |
| **GAP-02** | Shorthand `Dark Reign: The List #1` | Disambiguated to `dark-reign-the-list-avengers-2009-1` inside `block-siege-preludes` and `fine-siege` step 1 |
| **ANO-02** | `FCBD: Secret Wars #0` | Normalized to `fcbd-secret-wars-2015-0` (`sortNumber: 0`) opening `block-secret-wars-2015` |

---

### EDR-08: Level 3 `fineOrderGroups[]` Inventory

| ID | Era | Required | Steps | Source Faithfulness |
| :--- | :--- | :---: | :---: | :--- |
| `fine-secret-invasion` | `era-04-secret-invasion` | `true` | `34` | Exact Guide A §4 order |
| `fine-siege` | `era-06-siege` | `true` | `28` | Exact Guide A §6 order (ERR-03 deduped `#33–34` then `#35`) |
| `fine-infinity` | `era-10-marvel-now-hickman` | `true` | `21` | Exact Guide B §6 order |
| `fine-time-runs-out` | `era-10-marvel-now-hickman` | `true` | `25` | Exact Guide B §8 order |
| `fine-civil-war` | `era-02-civil-war` | `false` | `21` | Exact Guide A §2 order |
| `fine-fear-itself` | `era-08-fear-itself` | `false` | `67` | Exact Guide A §8 order |
| `fine-avx` | `era-09-avx` | `false` | `45` | Exact Guide A §9 order + verified `avengers-2010-29` at step 33 |
| `fine-ff-bridge` | `era-08-fear-itself` | `false` | `24` | Exact Guide B §3 interleaved `FF #600–611` / `FF (2011) #12–23` |

---

### EDR-09: Lane Assignment Principles (`lane-origins-extras` vs. `lane-bendis` vs. `lane-hickman`)

- **`lane-origins-extras`** hosts pre-era dossiers (*The Sentry 2000/2001*, *Secret War*, *Ares*), ongoing supporting ensembles (*The Pulse*, *Young Avengers*, *Avengers: The Initiative*, *Secret Avengers*), and parallel standalone events (*The Sentry 2005*, *World War Hulk*, *Chaos War*, *Children's Crusade*, *Fear Itself: The Fearless*). Keeping supporting runs in `lane-origins-extras` prevents cluttering Bendis's main flagship swimlane and makes parallel reading choices visually scannable.
- **`lane-bendis`** hosts the main Avengers line (*Avengers Disassembled*, *New Avengers*, *House of M*, *Civil War*, *Mighty Avengers*, *New Avengers: Illuminati*, *Secret Invasion*, *Dark Avengers*, *New Avengers: The Reunion*, *Siege*, *Enter the Heroic Age / Avengers Prime*, *Avengers (2010)*, *New Avengers (2010)*, *Fear Itself*, *Avengers Assemble*, *Avengers vs. X-Men*, *Marvel NOW! Point One*, and *Age of Ultron*).
- **`lane-hickman`** hosts Hickman's cohesive saga (*S.H.I.E.L.D. 2010–2011*, *Secret Warriors*, *Dark Reign: Fantastic Four / The Cabal*, *Fantastic Four*, *FF*, bounded *Ultimate* core trunk, *Avengers (2012)*, *New Avengers (2013)*, *Infinity*, *Avengers World*, and *Secret Wars*).

---

### EDR-10: DAG Independence & Zero-Spoiler Verification

- **DAG invariants:**
  - 96 directed edges (`mandatory`: 22, `recommended`: 38, `series-continuation`: 31, `convergence`: 5), 0 cycles, 0 self-loops, 0 backward cross-era `mandatory` or `convergence` edges.
  - Independent parallel streams have **no** artificial prerequisites (e.g., *S.H.I.E.L.D. (2010–2011)* does not gate *Secret Invasion* or *Secret Warriors*; *Avengers vs. X-Men* does not gate the *Ultimate* core trunk; *World War Hulk*, *Chaos War*, and *Children's Crusade* do not block flagship runs).
- **Pre-loaded baseline (`defaultUserProgress`):**
  - `activeEraId`: `"era-04-secret-invasion"`
  - `readIssueIds`: exact 25 unique canonical IDs (`mighty-avengers-2007-1`..`19`, `shield-2010-1`..`6`) sorted lexicographically.
  - `skippedBlockIds`: `[]`
  - Verified against `schemas/progress.schema.json` and `data/id-registry.json` via `hooks/progress-compatibility.mjs`.
- **Two-layer zero-spoiler compliance:**
  - Public strings in `data/chronology.json` use neutral structural labels only (`"Recommended precursor"`, `"Series continuation"`, `"Crossover tie-in chapter"`, `"Parallel reading block"`, `"Event milestone connecting Bendis and Hickman lanes"`).
  - Verified by `hooks/spoiler-review.mjs` (0 violations, 0 `research/` path leaks across `data/`).

---

## 3. Phase C Upgrade (`datasetVersion: "2.0.0"`, `2026-12-23`)

### EDR-11: Unified 4-Act / 16-Chapter Hierarchy (`acts[]` & Split Era `10–15`)

To align the interactive chronology with the narrative pacing of published reading guides and omnibus collections — including **Comic Book Herald** (*Modern Marvel Reading Order* / *Jonathan Hickman Reading Order*), **Continuity Guide** (*Dark Reign → Siege → Heroic Age → Marvel NOW!*), **Crushing Krisis** (*Avengers & Fantastic Four*), and the **Hickman Avengers / Secret Wars Omnibus** arc structure — the flat 12-era v1.0.0 dataset was elevated to a **4-Act, 16-Chapter** hierarchy (`schemaVersion: "1.0.0"`, `datasetVersion: "2.0.0"`), preserving **100% identical canonical identities** across all **77 series** and **713 unique issues**.

| Act | Roman | Title | Period | Artwork Asset | Chapters (`code`) |
| :--- | :---: | :--- | :--- | :--- | :--- |
| `act-1-fractured` | I | The Avengers Fractured | 2000–2008 | `./art/act-1-fractured.webp` | `era-00-origins` (`00`), `era-01-disassembled-house-of-m` (`01`), `era-02-civil-war` (`02`), `era-03-the-initiative` (`03`) |
| `act-2-shadows` | II | Infiltration, Dark Reign & Siege | 2008–2010 | `./art/act-2-shadows.webp` | `era-04-secret-invasion` (`04`, active focus), `era-05-dark-reign` (`05`), `era-06-siege` (`06`) |
| `act-3-new-age` | III | Heroic Age, Fear Itself & AvX | 2010–2013 | `./art/act-3-new-age.webp` | `era-07-heroic-age` (`07`), `era-08-fear-itself` (`08`), `era-09-avx` (`09`), `era-10-bendis-finale` (`10`) |
| `act-4-secret-wars` | IV | Jonathan Hickman’s Secret Wars Epic | 2012–2016 | `./art/act-4-secret-wars.webp` | `era-11-avengers-world` (`11`), `era-12-infinity` (`12`), `era-13-the-incursions` (`13`), `era-14-time-runs-out` (`14`), `era-15-secret-wars` (`15`) |

- Bidirectional references (`act.eraIds[]` ↔ `era.actId`) are strictly enforced by `scripts/validate-dataset.mjs`.
- All 2026-12-22 CR-002/CR-004/CR-005 fixes (zero wiki markup, 152 unique normalized creators, aligned `dep-043` `"Required event prelude"` and `dep-046` `"Required pre-event continuation"`) remain preserved intact.

---

### EDR-12: Chronological Refinements (`S.H.I.E.L.D.`, `Secret Warriors`, `Fantastic Four`, and Act IV Arcs)

1. **Pure *Secret Invasion* Chapter (`era-04-secret-invasion`, 34 issues, `8/34` read):**
   - Moved `block-shield-2010` (`6/6` read) and `block-shield-2011` (`0/6` read) out of Chapter 04 into **Chapter 07 (`era-07-heroic-age`)**, matching real-world 2010–2011 publication timing (Comic Book Herald / Continuity Guide) while keeping `era-04-secret-invasion` purely focused on the *Secret Invasion* event cycle (`Mighty Avengers #12–19` = 8/8 read; `#13/#18` still shared canonically with `lane-hickman`).
   - Updated Chapter 03 (`11/48` read), Chapter 04 (`8/34` read), and Chapter 07 (`6/113` read) via `issue.primaryEraId` — total default read remains **exact 25 unique issues** (`shield-2010-1..6` + `mighty-avengers-2007-1..19`).

2. **Split *Secret Warriors* & Shifted *Fantastic Four #570–588*:**
   - Split retired `block-secret-warriors-10-28` into `block-secret-warriors-10-16` (Ch 06 `era-06-siege`: `#10–16` + `Siege: Secret Warriors #1`, keeping Ch 06 at **36 issues**) and `block-secret-warriors-17-28` (Ch 07 `era-07-heroic-age`: concluding `#17–28`), aligned with *Siege* vs. post-*Siege* Heroic Age publication windows (Comic Book Herald & Crushing Krisis).
   - Moved `block-fantastic-four-570-588` (19 issues) from Ch 06 to **Ch 07 (`era-07-heroic-age`, 113 issues)** directly ahead of `block-ff-1-11`, preserving continuous momentum across Hickman's Fantastic Four/FF era without interrupting *Siege*.
   - Kept `sharedLaneRefs` on `block-secret-warriors-1-9` pointing to canonical `mighty-avengers-2007-13` and `#18` without duplicating issue rows (same 2 intentional informational validator warnings noted in EDR-02).

3. **Decomposed Act IV (*Avengers World*, *Infinity*, *The Incursions*, *Time Runs Out*, *Secret Wars*):**
   - Split v1.0.0's single 135-issue `era-10-marvel-now-hickman` chapter into **Ch 10 (`era-10-bendis-finale`, 28 issues)** plus **five distinct Hickman Act IV chapters** matching Guide B §§5–9 and the Hickman Avengers Omnibus sequence:
     - `era-11-avengers-world` (20 issues): `block-avengers-2012-1-13`, `block-new-avengers-2013-1-7` + optional **`fine-avengers-world`** (20 steps, exact Guide B §5 order).
     - `era-12-infinity` (21 issues): `block-avengers-2012-14-23`, `block-new-avengers-2013-8-12`, `block-infinity-event` + required **`fine-infinity`** (21 steps, exact Guide B §6 order).
     - `era-13-the-incursions` (41 issues): `block-avengers-world-1-14`, `block-avengers-2012-24-34` (incl. `#34.1–34.2`), `block-new-avengers-2013-13-23` (incl. `Annual #1`), `block-avengers-world-15-16` + optional **`fine-incursions`** (41 steps, exact Guide B §7 order).
     - `era-14-time-runs-out` (25 issues): `block-avengers-2012-35-44`, `block-new-avengers-2013-24-33`, `block-avengers-world-17-21` + required **`fine-time-runs-out`** (25 steps, exact Guide B §8 order).
     - `era-15-secret-wars` (10 issues): `block-secret-wars-2015` (`FCBD #0`, `#1–9`).
   - Total Level 3 `fineOrderGroups[]`: **10** (4 required + 6 optional).
   - Total reading blocks: **81** (`72` v1 blocks − `4` split + `13` replacement blocks).
   - Total DAG edges: **108** (`mandatory`: 24, `recommended`: 39, `series-continuation`: 40, `convergence`: 5; **0 cycles**, **0 backward `mandatory`/`convergence` edges**).

---

### EDR-13: Non-Destructive ID Aliases & Historical Registry Retention

To protect any saved user progress JSON backups created against `datasetVersion: "1.0.0"`:

- **All retired v1.0.0 IDs remain retained** inside [`data/id-registry.json`](../../data/id-registry.json) (`registryVersion: "2.0.0"`, `datasetVersion: "2.0.0"`: 4 `actIds`, 18 `eraIds`, 3 `laneIds`, 77 `seriesIds`, 713 `issueIds`, 85 `blockIds`, 10 `fineOrderGroupIds`, 5 `convergenceIds`).
- **6 non-destructive `idAliases` entries** in `data/chronology.json` migrate every retired era or split block ID deterministically without cycles:
  - `era-10-marvel-now-hickman` → `era-11-avengers-world`
  - `era-11-secret-wars` → `era-15-secret-wars`
  - `block-secret-warriors-10-28` → `block-secret-warriors-10-16`
  - `block-avengers-2012-1-44` → `block-avengers-2012-1-13`
  - `block-new-avengers-2013-1-33` → `block-new-avengers-2013-1-7`
  - `block-avengers-world-1-21` → `block-avengers-world-1-14`
- Verified via `node hooks/progress-compatibility.mjs` (`6 alias(es) checked`, exit 0).

