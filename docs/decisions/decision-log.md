# Architecture & Editorial Decision Log

All non-obvious architectural (ADR) and editorial (EDR) decisions are tracked here. Public descriptions stay strictly spoiler-free.

## ADR-001 — Client-Side Only Architecture (Zero Backend)
- **Date:** 2026-12-22
- **Status:** Accepted
- **Owner:** `project-orchestrator`, `software-data-architect`
- **Context:** The reading guide tracks a single reader's chronological progress with exportable backups and printable checklists.
- **Decision:** Build a static Vite + React + TypeScript SPA with zero backend, zero remote database, and zero authentication. Persist progress in `localStorage` under a versioned schema with JSON import/export and ID-alias migrations.
- **Consequences:** Instant offline-friendly UX, minimal hosting footprint, deterministic reproducible builds, and guaranteed user data ownership via portable JSON files.

## ADR-002 — Vanilla CSS Design Tokens (No TailwindCSS)
- **Date:** 2026-12-22
- **Status:** Accepted
- **Owner:** `ui-ux-information-designer`
- **Context:** Project standards specify Vanilla CSS for maximum control over dark-editorial typography, responsive swimlanes, and `@media print` PDF checklists.
- **Decision:** Author modular Vanilla CSS files (`tokens.css`, `base.css`, `print.css`, component styles) using semantic CSS custom properties.
- **Consequences:** Zero utility bloat, exact control over WCAG AA contrast and print ink-stripping rules, clean separation from React JSX.

## ADR-003 — Two-Layer Data Separation (Internal Research vs. Public Dataset)
- **Date:** 2026-12-22
- **Status:** Accepted
- **Owner:** `project-orchestrator`, `editorial-integrity-auditor`
- **Context:** Editorial auditing requires detailed continuity reasoning and source notes that could spoil plot points if shipped to the browser.
- **Decision:** Keep all raw transcripts, source evidence, errata logs, and internal continuity justifications inside `research/`. Only strictly neutral, schema-validated metadata enters `data/chronology.json`, enforced with `additionalProperties: false` and `hooks/spoiler-review.mjs`.
- **Consequences:** Auditable decisions without risking spoiler leakage in `dist/` or `public/`.

## ADR-004 — Canonical Unique Issue Identity & DAG Partial Ordering
- **Date:** 2026-12-22
- **Status:** Accepted
- **Owner:** `software-data-architect`, `marvel-continuity-architect`
- **Context:** Issues such as *Mighty Avengers (2007) #13* and *#18* and *Secret War (2004) #1–5* belong to multiple reading contexts.
- **Decision:** Store every issue exactly once inside `data/chronology.json` (`issues[]`) keyed by deterministic `<series-slug>-<year>-<issue-num>`. Model cross-lane relevance via `secondaryLaneIds` / `sharedLaneRefs` and order dependencies via a Directed Acyclic Graph (`dependencies[]`), using Kahn's algorithm for the optional linear reading view.
- **Consequences:** Shared issues are never double-counted in progress totals; future chronology adjustments preserve stable user progress IDs.

## EDR-001 — Native Repository Rename & English Standardization
- **Date:** 2026-12-22
- **Status:** Accepted
- **Owner:** `project-orchestrator`
- **Context:** User requested renaming `edfrancos/Comic-Manager-` to `comic-manager`, English output across all artifacts, and structured commit prefixes (`Docs:`, `Core:`, etc.).
- **Decision:** Renamed GitHub repo to `edfrancos/comic-manager`, updated `origin` URL, standardized all UI copy/data/docs/skills/hooks/commits in English while keeping immutable verbatim user inputs inside `research/sources/`.
- **Consequences:** Clean repository naming and consistent internationalized codebase with intact source traceability.
