# Technical Architecture

## 1. Overview & Zero-Backend Rationale

Comic Manager is a static client-side single-page application (Vite + React + TypeScript + Vanilla CSS) with **zero backend services**, **zero remote database**, and **zero authentication**.

This decision (`ADR-001`) prioritizes:
- **Reader data ownership:** All progress lives in the reader's browser (`localStorage`) and exports losslessly to portable JSON files.
- **Instant offline-friendly execution:** No API latency, server credentials, or runtime external dependencies beyond React and ReactDOM.
- **Deterministic builds & verification:** Structural, DAG, zero-spoiler, and compatibility invariants run as offline Node ESM gates before commits and releases.

## 2. Three-Layer Decoupled Architecture

```mermaid
flowchart TD
  R["research/ (Internal Only - Never Bundled)"] -.->|"Neutral editorial curation"| D["data/chronology.json & data/id-registry.json"]
  S["schemas/*.schema.json (Draft 2020-12)"] --> V["scripts/*.mjs + hooks/*.mjs (Offline Gates)"]
  D --> V
  D --> DM["src/domain/ (Pure TypeScript, Zero React/DOM)"]
  DM --> ST["src/state/ (React State & Effects)"]
  ST --> UI["src/components/ & src/styles/ (Vanilla CSS UI)"]
  DM --> LS["Browser localStorage & JSON Export/Import"]
```

- **Data Layer (`schemas/`, `data/`):**
  - `schemas/chronology.schema.json` enforces the strict public contract with `additionalProperties: false` on every public object so accidental internal notes or spoiler fields cannot pass validation.
  - `schemas/progress.schema.json` governs versioned `localStorage` persistence and JSON backups.
  - `schemas/catalog.schema.json` governs internal `research/catalog/bibliographic-catalog.json` independently and is never bundled into `src/`, `public/`, or `dist/`.
- **Pure Domain Layer (`src/domain/`):**
  - Zero React, Vite, or direct DOM imports. Every module is pure, deterministic, and strictly typed (`noUncheckedIndexedAccess`, zero `any`).
  - `types.ts`: Canonical dataset, progress, DAG, filter, and view-model contracts.
  - `dag.ts`: Kahn's topological sort, cycle extraction, direct neighbor lookup, and era convergence lookup.
  - `progress.ts`: Deduplicated canonical-issue calculators (global, era, lane, priority, classification, block) and immutable updaters.
  - `storage.ts`: Versioned persistence, corrupt-JSON recovery, legacy v0 migration, alias remapping, unknown-ID preservation, and JSON import/export.
  - `filter.ts`: Tokenized multi-field search and multi-facet filtering returning matching block IDs, deduplicated issue IDs, per-block issue subsets, and era counts.
- **Presentation Layer (`src/state/`, `src/components/`, `src/styles/`):**
  - Consumes `data/chronology.json` exclusively through `src/domain/` helpers.
  - Styled via modular Vanilla CSS custom properties (`ADR-002`) with no TailwindCSS.

## 3. Canonical Issue Identity & Deduplication

Every comic issue appears **exactly once** in `data/chronology.json` (`issues[]`), keyed by a deterministic slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`, e.g. `mighty-avengers-2007-13`, `secret-war-2004-1`).

Cross-lane relevance (such as *Mighty Avengers (2007) #13/#18* or *Secret War (2004) #1–5*) is expressed via `issue.laneIds`, `block.secondaryLaneIds`, and `block.sharedLaneRefs` rather than duplicating issue objects.

Progress calculators enforce deduplication at every aggregation level:
- **Global progress** counts unique canonical IDs across `dataset.issues[]` only (excluding any `preservedUnknownIds`).
- **Era, lane, priority, and block progress** deduplicate issue IDs via sets before counting, so cross-lane references never inflate completion totals.

## 4. DAG Ordering Design

Reading blocks form vertices and `dependencies[]` form directed edges (`mandatory`, `recommended`, `series-continuation`, `convergence`):
- `computeRecommendedLinearOrder(dataset)` executes **Kahn's algorithm** using a deterministic tie-breaker tuple: `(era.order, block.orderIndex, block.id)`.
- `detectCycles(blocks, dependencies)` prunes acyclic vertices via Kahn's algorithm and extracts explicit closed cycle paths (`a -> b -> ... -> a`) and dependency IDs from the residual graph (including self-loops).
- `getBlockNeighbors(blockId, dependencies)` returns direct incoming prerequisite edges and outgoing dependent edges without double-listing block IDs.
- `scripts/validate-chronology.mjs` enforces zero cycles, zero self-loops, non-backward cross-era edges for `mandatory` and `convergence` links, `>= 2` participating lanes per convergence, and strictly sequential unique-issue `fineOrderGroups[].steps`.

## 5. ID Stability Contract

Published IDs are permanent API surface for user backups:
1. Canonical IDs follow lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
2. Published IDs are snapshotted in `data/id-registry.json`.
3. Existing IDs are never deleted or repurposed; renames require an entry in `dataset.idAliases` resolving to an active canonical ID without cycles.
4. `scripts/check-progress-compat.mjs` enforces backward compatibility on every change to `data/chronology.json` or `data/id-registry.json`.

## 6. Automated Quality Gates

| Script | Hook Wrapper | Enforced Contract |
| :--- | :--- | :--- |
| `scripts/validate-dataset.mjs` | `hooks/dataset-validation.mjs` | Draft 2020-12 schema, unique IDs, zero dangling refs, full block coverage, pinned single-identity issues, bounded Ultimate scope (`<= 26` issues) |
| `scripts/validate-chronology.mjs` | `hooks/chronology-validation.mjs` | Kahn acyclicity, cycle path tracing, cross-era `mandatory`/`convergence` direction, convergence lane counts, sequential fine-order steps |
| `scripts/scan-spoilers.mjs` | `hooks/spoiler-review.mjs` | Zero plot-reveal phrases in public dataset/UI/HTML/public assets and zero `research/` path leaks |
| `scripts/check-progress-compat.mjs` | `hooks/progress-compatibility.mjs` | Exact 25-issue baseline, `progress.schema.json` envelope validity, `idAliases` integrity, `id-registry.json` retention |
