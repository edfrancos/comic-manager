# Editorial Integrity & Zero-Spoiler Audit Report — v1 (Phase 3)

**Status:** APPROVED  
**Auditor:** `editorial-integrity-auditor`  
**Audit Date:** `2026-12-22` (re-verified post-fix `2026-12-22`)  
**Scope:** `research/sources/*`, `research/catalog/bibliographic-catalog.json`, `research/evidence/*`, `data/chronology.json`, `data/id-registry.json`  
**Structured Tickets:** [`docs/audits/correction-requests.json`](./correction-requests.json) (`6` resolved: `0` critical, `2` major, `4` minor — `0` open)

---

## Executive Summary

The Phase 1 bibliographic catalog (`77` series, `713` unique canonical issues) and Phase 2 chronology dataset (`12` eras, `3` lanes, `72` blocks, `8` fine-order groups, `96` DAG edges, `5` convergences) are structurally sound, **100% covered against all three raw source transcripts**, **strictly bounded** on Ultimate Universe scope (`26/26` issues), **exact** on the 25-issue initial reading baseline, **isolated** from internal `research/` artifacts, and **completely free of explicit and implicit spoilers** across all `355` unique narrative strings inspected manually.

All `6` defects discovered in the initial v1 pass (`2` `major`, `4` `minor`) have been remediated by their owning agents and **independently re-verified** (see [Re-Verification Addendum](#re-verification-addendum-2026-12-22)). Zero critical issues, zero open correction requests, zero wiki-markup leaks, zero duplicate/variant creator names, zero ID changes, and zero explicit or implicit spoilers remain. Phase 3 is **APPROVED** to advance.

---

## Independent Verification Gates

| Hook / Script | Exit Code | Result Summary |
| :--- | :---: | :--- |
| `node hooks/dataset-validation.mjs` | `0` | `OK`: 12 eras, 3 lanes, 77 series, 713 unique issues, 72 blocks, 26/26 Ultimate core issues. `2` intentional `WARN` lines on `block-secret-warriors-1-9.sharedLaneRefs` (see §2). |
| `node hooks/chronology-validation.mjs` | `0` | `OK`: 12 eras, 72 blocks, 96 dependencies, 5 convergences, 8 fine-order groups, `0` cycles, `0` warnings. |
| `node hooks/progress-compatibility.mjs` | `0` | `OK`: exact 25-issue baseline verified, envelope valid against `schemas/progress.schema.json`, `0` aliases. |
| `node hooks/spoiler-review.mjs` | `0` | `OK`: `0` spoiler or research-leak violations across `10` scanned files. |
| Independent Node Cross-Check + Full Manual String Audit | — | Read every narrative string (`355` unique strings across top-level, eras, lanes, convergences, blocks, sharedLaneRefs, dependencies, fine-order groups, and issue subtitles/notes) + cross-checked raw source lines, `id-registry.json`, `creators[]`, DAG edges, and catalog fields. Caught **6 defects** missed by automated hooks. |

---

## 1. Raw Source Coverage (`100%` — PASS)

Independently parsed `|`-delimited entries directly from the immutable raw transcripts and compared 1-to-1 against `research/evidence/traceability-map.json`, `research/catalog/bibliographic-catalog.json`, and `data/chronology.json`:

- **`research/sources/guide-a-bendis-raw.txt`:** `160` raw tokens parsed -> `160` matching entries in `traceability-map.json` (`0` section or text mismatches, `0` missing in catalog, `0` missing in chronology).
- **`research/sources/guide-b-hickman-raw.txt`:** `86` raw tokens parsed -> `86` matching entries in `traceability-map.json` (`0` section or text mismatches, `0` missing in catalog, `0` missing in chronology).
- **`research/sources/user-preferences-and-audits-raw.md`:** `16` entries mapped in `traceability-map.json` (`10` pre-approved additions including shared `Secret War`, `2` user baseline items, `3` errata items, `1` Rule 4 scope boundary).
- **`verifiedGaps` (`2` entries):** `avengers-2010-29` (`verified-gap-addition`) and `ultimate-fallout-2011-1` (`verified-gap-candidate`). Note: these two entries use singular key `issueId` rather than `canonicalIssueIds[]`, which accounts for all `2` issues not returned by array-only lookup.
- **Total Canonical Coverage:** `713 / 713` catalog issues = `713 / 713` chronology issues (`0` catalog-vs-chronology issue field diffs on `seriesId`, `issueNumber`, `sortNumber`, `coverYear`, `format`; `0` series-vs-issue `seriesTitle` diffs; `0` issues with empty writers/artists in catalog; `713 / 713` `confidence: "verified"`).

---

## 2. Duplicate IDs, Single-Identity Rules & Registry Sync (`PASS`)

- **Top-level uniqueness & `data/id-registry.json` exact parity:**
  - `eras`: `12` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `lanes`: `3` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `series`: `77` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `issues`: `713` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `blocks`: `72` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `fineOrderGroups`: `8` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `convergences`: `5` unique (`onlyChrono: 0`, `onlyReg: 0`)
  - `dependencies`: `96` unique (`0` duplicate IDs, `0` parallel duplicate `from->to` pairs)
- **Single-block ownership:** Every one of the `713` canonical issues appears in **exact 1** block's `issueIds[]` (`0` unassigned, `0` duplicated across blocks).
- **Pinned singletons verified:**
  - `mighty-avengers-2007-13` & `mighty-avengers-2007-18`: `1` entry each in `issues[]`, primary block `block-mighty-avengers-12-19`, `laneIds: ["lane-bendis", "lane-hickman"]`.
  - `secret-war-2004-1` through `secret-war-2004-5`: `1` entry each in `issues[]`, primary block `block-secret-war-2004`, `laneIds: ["lane-origins-extras", "lane-bendis"]`.
- **Guide A ∩ Guide B overlap:** Only `["mighty-avengers-2007-13", "mighty-avengers-2007-18"]` — deduplicated cleanly.
- **Note on the 2 validator warnings (`validate-dataset.mjs`):** `block-secret-warriors-1-9.sharedLaneRefs` references `mighty-avengers-2007-13` and `mighty-avengers-2007-18` without repeating them inside `block-secret-warriors-1-9.issueIds[]`. Verified intentional per EDR-02 so single-block ownership and unique-issue counts remain exact.

---

## 3. Errata, Pre-Approved Additions & Verified Omissions (`PASS` — 1 minor doc typo)

- **ERR-01 (`World War Hulk #2.5`):** Corrected to atomic issues `world-war-hulk-2007-1` through `world-war-hulk-2007-5` (`0` `#2.5` issue).
- **ERR-02 (`New Avengers #51–54` duplicate):** Deduplicated; `new-avengers-2004-50` through `55` each appear once (`block-new-avengers-48-60`).
- **ERR-03 (`Initiative #33–35` overlap):** Deduplicated into `#31–35` in `block-initiative-31-35` and sequential `#33`, `#34`, `#35` in `fine-siege`.
- **Pre-approved additions (all 10 verified):** `the-sentry-2000` (`5`), `sentry-fantastic-four-2001` (`1`), `sentry-hulk-2001` (`1`), `sentry-spider-man-2001` (`1`), `sentry-x-men-2001` (`1`), `sentry-vs-the-void-2001` (`1`), `secret-war-2004` (`5`), `ares-2006` (`5`), `the-sentry-2005` (`8`), `giant-size-spider-woman-2005` (`1`).
- **Verified omissions & anomalies:**
  - `avengers-2010-29`: Present in `block-avengers-2010-25-30`, `classification: "necessary-tie-in"`, placed at `fine-avx` step `33` (aligned with Aug 15, 2012 release between `new-avengers-2010-29` and `avengers-2010-30`).
  - `dark-reign-the-list-avengers-2009-1`: Shorthand `"Dark Reign: The List #1"` disambiguated cleanly in `block-siege-preludes` and `fine-siege` step `1`.
  - `ultimate-fallout-2011-1`: Included with `classification: "volume-completion"`; Rule 2 vs. Rule 4 trade-off documented transparently in `research/evidence/editorial-decisions.md` (EDR-05).
  - `shield-2011-5` and `shield-2011-6`: `coverYear: 2018` with neutral note `"Published in 2018 to conclude the 2011 volume."`.
  - `fcbd-secret-wars-2015-0`: Normalized with `sortNumber: 0` opening `block-secret-wars-2015`.
- **Minor typo (`CR-006`):** `research/evidence/anomalies-and-additions.md` line 44 contains `` `#6* `` instead of `*#6*`.

---

## 4. Bounded Ultimate Universe Scope (`PASS`)

- Total series matching `/ultimate/i`: **`4`** (`ultimate-thor-2010`, `ultimate-fallout-2011`, `ultimate-comics-hawkeye-2011`, `ultimate-comics-ultimates-2011`).
- Total issues matching `/ultimate/i` anywhere in `data/chronology.json`: **`26`**.
- `isUltimateCoreTrunk: true` blocks: `4` blocks totaling **`26`** issues (`4 + 6 + 4 + 12 = 26`).
- Ultimate issues outside `isUltimateCoreTrunk` blocks: **`0`**. Zero extraneous Ultimate titles exist anywhere in the dataset.

---

## 5. Complete-Block Rule & Fine-Order Groups (`PASS`)

- **Block sizes (`72` blocks):** min `3`, max `46`, average `9.9` issues per block.
- **No isolated cameo reads:** The single 3-issue block (`block-secret-avengers-26-28`) is a coherent *Avengers vs. X-Men* crossover tie-in arc participating in `fine-avx` (`#1–12+#12.1`, `#13–25`, `#26–28`, `#29–37`). All other `71` blocks contain `4–46` issues.
- **Cohesive run preservation:** Multi-part ongoing series (`The Pulse #1–10`, `Young Avengers #1–8 + Special`, `New Avengers #1–10`, `New Avengers #16–25 + Annual #1`, `Initiative #1–13 + Annual #1`, `Secret Warriors #10–28 + Siege one-shot`, `Avengers (2012) #1–44`, `New Avengers (2013) #1–33`, `Avengers World #1–21`) are properly grouped.
- **All `8` `fineOrderGroups[]` cross-checked step-by-step against raw guides:**
  - `fine-civil-war` (`21` steps): **exact match** to Guide A §2 crossover sequence.
  - `fine-secret-invasion` (`34` steps): **exact match** to Guide A §4.
  - `fine-siege` (`28` steps): **exact match** to Guide A §6 (ERR-03 deduplicated).
  - `fine-fear-itself` (`67` steps): **exact match** to Guide A §8.
  - `fine-avx` (`45` steps): **exact match** to Guide A §9 plus verified `avengers-2010-29` at step `33`.
  - `fine-ff-bridge` (`24` steps): **exact match** to Guide B §3 (`FF #600–611` / `FF (2011) #12–23`).
  - `fine-infinity` (`21` steps): **exact match** to Guide B §6.
  - `fine-time-runs-out` (`25` steps): **exact match** to Guide B §8.
- **Bidirectional integrity:** `era.convergenceIds`, `era.fineOrderGroupIds`, `block.fineOrderGroupIds`, and `fineOrderGroup.participatingLaneIds` all match actual member issues with `0` mismatches.
- **Priority / skip consistency:** `0` essential blocks permit optional skipping; `0` optional blocks forbid skipping; `0` blocks have an `editorialClassification` absent from their member issues; `block.orderIndex` is contiguous `0..N-1` in every era.

---

## 6. DAG & Convergence Audit (`PASS` — 1 minor label mismatch)

- **Edge breakdown (`96` total):** `mandatory: 22`, `recommended: 38`, `series-continuation: 31`, `convergence: 5`.
- **Acyclicity & direction:** `0` cycles, `0` self-loops, `0` backward cross-era edges of any type, `0` duplicate `from->to` pairs.
- **Independence of parallel runs:** Verified `block-shield-2010/2011` only link to each other (`dep-031`), `block-world-war-hulk`, `block-chaos-war`, and `block-childrens-crusade` gate nothing (`0` outgoing edges), and `block-ultimate-thor` has `0` incoming prerequisites (so `AvX` does NOT gate the Ultimate core trunk).
- **Cross-lane handoff:** `block-avengers-2012-1-44` and `block-new-avengers-2013-1-33` receive `recommended` continuation edges from `FF`/`Ultimate` and `convergence` edges (`dep-089`, `dep-090`) from `block-marvel-now-handoff`.
- **Minor defect (`CR-005`):** `dep-043` (`block-dark-avengers-1-12` -> `block-siege-preludes`) is typed `"mandatory"` but carries the contradictory label `"Recommended event prelude"`. Similarly, `dep-046` (`mandatory`) uses `"Series continuation"` (non-blocking wording observation). Non-blocking observation: `dep-080` (`block-ultimate-hawkeye` -> `block-ultimate-ultimates`) is `"mandatory"` whereas `dep-078` and `dep-079` are `"recommended"`; consider whether `"recommended"` is more uniform across the Ultimate sequence.

---

## 7. Exact Initial Reading Baseline (`PASS`)

- `defaultUserProgress.activeEraId`: **`"era-04-secret-invasion"`**
- `defaultUserProgress.readIssueIds`: **`25`** total, **`25`** unique — exact sorted set of `mighty-avengers-2007-1`..`19` (`19`) and `shield-2010-1`..`6` (`6`).
- `defaultUserProgress.skippedBlockIds`: `[]`.
- Per-era read counts verified:
  - Era `00` (`era-00-origins`): `0 / 20`
  - Era `01` (`era-01-disassembled-house-of-m`): `0 / 50`
  - Era `02` (`era-02-civil-war`): `0 / 35`
  - Era `03` (`era-03-the-initiative`): `11 / 48` (`Mighty Avengers #1–11`)
  - Era `04` (`era-04-secret-invasion`) **[ACTIVE]**: `14 / 46` (`Mighty Avengers #12–19`, `S.H.I.E.L.D. (2010) #1–6`)
  - Eras `05`–`11`: **`0`** read issues across all `7` future eras (`70`, `67`, `70`, `91`, `71`, `135`, `10`).

---

## 8. Deep Semantic Zero-Spoiler Audit (`PASS` — 0 spoilers)

In addition to `hooks/spoiler-review.mjs` (which only applies regex rules), all **`355` unique narrative strings** in `data/chronology.json` (top-level title/subtitle/baseline note, `12` era titles/shortTitles/summaries, `3` lane titles/shortTitles/descriptions, `5` convergence titles/handoffLabels/summaries, `72` block titles/displayRanges/rationales/sharedLaneRef labels, `96` dependency labels, `8` fine-order group titles/summaries/step notes, and all `21` populated issue subtitles/notes) were extracted and **read manually line by line**, and additionally scanned with a broadened implicit-spoiler keyword filter.

- **Result:** **`0` explicit spoilers and `0` implicit spoilers.**
- **Broad keyword filter hits (`9`):** Strictly official comic titles/subtitles (`Cabal`, `Illuminati`, `Age of Ultron`, `Captain America`).
- **Sensitive plot points verified clean:** `The Sentry (2000/2001/2005)` (no character/twist reveals, omits subtitle `"Reborn"`), `Secret War (2004)` (neutral dossier framing), `Mighty Avengers #13/#18` (omits `"Fury scenes"` and team/plot notes), `Secret Warriors` (neutral opening/concluding labels), `Ultimate Fallout #1` (neutral `"Volume-completion precursor issue"`), `Avengers (2010) #29` (neutral placement note), `Avengers (2012)` / `New Avengers (2013)` / `Time Runs Out` / `Secret Wars (2015)` (zero ending, incursion-outcome, or endgame reveals).

---

## 9. Public Metadata Quality Defects Found (`CHANGES_REQUESTED`)

While auditing `series[].primaryCreators` and `issues[].creators` in both `research/catalog/bibliographic-catalog.json` and `data/chronology.json`, the following non-spoiler metadata defects were caught (automated validators did not test creator string hygiene):

1. **`CR-001` (`major`, `marvel-bibliographic-researcher`) & `CR-002` (`major`, `marvel-continuity-architect`) — Scraped Wiki Template Markup Leak:**
   - Exact strings `"| Inker2_1            ="` and `"| Inker2_1                ="` appear in `series[id="avengers-2010"].primaryCreators[2]` and in **`12` issues**:
     - `avengers-2010-6`, `avengers-2010-7`, `avengers-2010-8`, `avengers-2010-11`, `avengers-2010-12`
     - `new-avengers-2010-4`, `new-avengers-2010-5`, `new-avengers-2010-6`, `new-avengers-2010-7`, `new-avengers-2010-8`, `new-avengers-2010-10`, `new-avengers-2010-11`
   - Because `data/chronology.json` feeds the public UI directly, leaving raw MediaWiki template markup in creator arrays would visibly corrupt series/issue cards and print sheets.
2. **`CR-003` (`minor`, `marvel-bibliographic-researcher`) & `CR-004` (`minor`, `marvel-continuity-architect`) — Duplicate / Unnormalized Creator Spellings:**
   - Same-array duplicates in `series[].primaryCreators`:
     - `secret-invasion-2008`: `["Brian Michael Bendis", "Leinil Francis Yu", "Leinil Yu"]`
     - `the-sentry-2005`: `["Paul Jenkins", "John Romita, Jr.", "John Romita Jr."]`
   - Cross-dataset spelling variants (count shown as series `s`, issues `i` in `data/chronology.json`):
     - `"Daniel Acuna"` (`s=1, i=6`) vs `"Daniel Acuña"` (`s=0, i=3`)
     - `"Esad Ribic"` (`s=0, i=1`) vs `"Esad Ribić"` (`s=2, i=18`)
     - `"Harvey Talibao"` (`s=0, i=3`) vs `"Harvey Tolibao"` (`s=0, i=1`)
     - `"John Romita, Jr."` (`s=1, i=7`) vs `"John Romita Jr."` (`s=4, i=27`)
     - `"Leinil Yu"` (`s=2, i=13`) vs `"Leinil Francis Yu"` (`s=2, i=20`)
     - `"Michael Avon Oeming"` (`s=0, i=1`) vs `"Mike Oeming"` (`s=1, i=5`)
     - `"Mike Deodato Jr"` (`s=0, i=1`) / `"Mike Deodato Jr."` (`s=2, i=31`) vs `"Mike Deodato"` (`s=3, i=36`)
     - `"Walter Simonson"` (`s=0, i=1`) vs `"Walt Simonson"` (`s=1, i=5`)

---

## 10. Two-Layer Research Isolation (`PASS`)

- Broadened regex scan of `data/chronology.json` and `data/id-registry.json` for `research/`, `editorial-decisions`, `traceability`, `bibliographic-catalog`, `anomalies-and-additions`, `guide-a`, `guide-b`, `raw.txt`, `raw.md`, `EDR-*`, `ERR-*`, `DUP-*`, `GAP-*`, `ANO-*`, `ADD-*`, `pre-audit`, `src-mf`, `src-wiki`, `fandom`, and `wikipedia`: **`0` matches**.
- `public/` is currently empty (`0` files); `dist/` does not yet exist; `src/` currently contains only `src/domain/*` and `src/styles/*` (`index.html` and UI components are scheduled for Phase 5 and will be audited in Phase 7).

---

## Re-Verification Addendum (`2026-12-22`)

Independently re-verified all `6` fixes directly against `research/catalog/bibliographic-catalog.json`, `research/evidence/anomalies-and-additions.md`, `data/chronology.json`, and `data/id-registry.json`:

| Ticket | Owner | Result | Independent Evidence |
| :--- | :--- | :---: | :--- |
| **CR-001** | `marvel-bibliographic-researcher` | `resolved` | `0` markup/whitespace hits across `research/catalog/bibliographic-catalog.json`; `series[id="avengers-2010"].primaryCreators` and all `12` previously affected issues contain clean verified human creator names (`0` empty writers/artists). |
| **CR-002** | `marvel-continuity-architect` | `resolved` | `0` markup/whitespace hits across `data/chronology.json`; `series[id="avengers-2010"].primaryCreators` and all `12` affected issues match the catalog cleanly (`0` empty creator arrays). |
| **CR-003** | `marvel-bibliographic-researcher` | `resolved` | `152` unique normalized creators across catalog (`0` same-array duplicates; canonicalized to `Daniel Acuña`, `Esad Ribić`, `Harvey Tolibao`, `John Romita Jr.`, `Leinil Francis Yu`, `Michael Avon Oeming`, `Mike Deodato Jr.`, `Walt Simonson`). |
| **CR-004** | `marvel-continuity-architect` | `resolved` | `152` unique normalized creators in `data/chronology.json`; `0` same-array duplicates; `0` series creator parity diffs and `0` issue creator parity diffs vs. catalog. |
| **CR-005** | `marvel-continuity-architect` | `resolved` | `dep-043` (`mandatory`) updated to `"Required event prelude"`; `dep-046` (`mandatory`) updated to `"Required pre-event continuation"`; `0` DAG type/label mismatches; both labels remain spoiler-free. |
| **CR-006** | `marvel-bibliographic-researcher` | `resolved` | Line 44 of `research/evidence/anomalies-and-additions.md` corrected to `*#6* (Jun 13, 2018)`. |

**Regression & Blocking Hook Re-Check:**
- `node hooks/dataset-validation.mjs` -> exit `0` (`12` eras, `3` lanes, `77` series, `713` unique issues, `72` blocks, `26/26` Ultimate core issues; only the `2` intentional `sharedLaneRefs` warnings per EDR-02).
- `node hooks/chronology-validation.mjs` -> exit `0` (`96` dependencies, `5` convergences, `8` fine-order groups, `0` cycles).
- `node hooks/progress-compatibility.mjs` -> exit `0` (exact `25`-issue baseline, `activeEraId: "era-04-secret-invasion"`).
- `node hooks/spoiler-review.mjs` -> exit `0` (`0` violations across `10` scanned files).
- `git diff data/chronology.json`: only creator arrays plus `dep-043` and `dep-046` labels changed; `0` ID changes against `data/id-registry.json` (`eras`, `lanes`, `series`, `issues`, `blocks`, `fineOrderGroups`, `convergences` all exact match); `0` research-layer leaks.

**Final Phase 3 Verdict:** **`APPROVED`** (`0` open tickets, `0` spoilers).
