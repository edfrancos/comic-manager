# Comic Manager

An interactive, mobile-first, **zero-spoiler** Marvel chronological reading guide fusing:

1. **The Brian Michael Bendis Avengers Era (2004–2013)**
2. **Jonathan Hickman's Secret Wars Saga (2009–2016)**

Built with **React**, **TypeScript**, **Vite**, and **Vanilla CSS** (zero backend, zero remote database, zero authentication), engineered end-to-end through an 8-agent, 30-skill, 7-hook multi-agent architecture.

**Live App (GitHub Pages):** https://edfrancos.github.io/comic-manager/

## Key Features

- **4-Act / 16-Chapter Visual Saga (`v2.0.0`)**
  - **Saga View:** 4 artwork-backed Act banners (`ACT I`–`ACT IV`), chapter pill strip (`00`–`15`), tactile `2:3` halftone Comic Cover Cards, and a slide-over/bottom **Volume Reader Sheet** with `>= 44px` checklists.
  - **Timeline View:** Infographic **Single Track** reading order and adaptive **Parallel Tracks** (`Origins & Supporting` | `Bendis / Avengers` | `Hickman / Secret Wars`) with `Chapter`, `Act`, and `All 16` scopes plus **Crossover Point** bridges.
  - **Level 3 — Issue-by-Issue Crossover Orders:** **10** sequences — 4 required (*Secret Invasion*, *Siege*, *Infinity*, *Time Runs Out*) and 6 optional (*Civil War*, *Fear Itself*, *Avengers vs. X-Men*, *Fantastic Four / FF*, *Avengers World*, *The Incursions*) — synced live with canonical issues.
  - **Up Next Hero & Mobile Bottom Dock:** Highlights the exact next unread issue (auto-skipping read issues), backed by a fixed mobile bottom navigation bar (`Continue | Saga | Timeline | Search | More`).
- **Canonical Issue Identity & Deduplicated Progress:** All **713 unique issues** across **77 series** and **81 complete reading blocks** exist exactly once in [data/chronology.json](./data/chronology.json). Shared cross-lane issues (*Mighty Avengers #13/#18*, *Secret War #1–5*) count exactly **once** in global totals.
- **Exact Reading Baseline:** Pre-loads only **25 unique read issues** (`S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`); earlier eras are never auto-marked.
- **Strict Zero-Spoiler Separation:** Internal continuity rationale lives strictly in `research/`. Public dataset strings, generated `public/art/` banners, and UI copy pass both deterministic scanning (`hooks/spoiler-review.mjs`) and independent semantic/visual audits.
- **Client-Side Persistence & Portability:** Versioned `localStorage` persistence with legacy migration, ID-alias remapping (`v1→v2` safe), unknown-ID preservation, lossless JSON export/import, and accessible inline reset confirmations.
- **Search, Faceted Filters & Stats:** Instant tokenized search across all 16 chapters returning clickable comic covers with track, status, classification, priority, shared-issue, and crossover facets plus a deduplicated Stats modal (4 Acts, 3 Tracks, 16 Chapters).
- **Archival Print / PDF Export:** Dedicated `@media print` black-on-white stylesheet outputting all 4 Acts / 16 Chapters and 4 required fine crossover checklists with live `[x]` / `[ ]` / `[–]` status markers and zero UI chrome.
- **WCAG 2.1 AA Verified:** `0` critical/serious/contrast `axe-core` violations across desktop (`1440×900`) and mobile (`390×844`), `0` horizontal overflow, and `>= 44×44px` mobile touch targets.

## Quickstart

```bash
npm install
npm run dev           # Start local Vite dev server
npm run build         # Typecheck + production bundle -> dist/
npm run preview       # Serve production build locally
```

## Verification & Quality Gates

```bash
npm run lint          # ESLint (TypeScript, React Hooks, jsx-a11y)
npm run typecheck     # Strict tsc --noEmit
npm run test:unit     # Vitest unit, domain, storage, and dataset-integrity suites
npm run test:e2e      # Playwright E2E, responsive, axe-core, and print checks
```

Deterministic lifecycle hooks under `hooks/`:

```bash
npm run hook:dataset      # Ajv Draft 2020-12 + acts/uniqueness/refs + Ultimate cap
npm run hook:chronology   # Kahn DAG cycle check + convergence & fine-order invariants
npm run hook:spoilers     # Spoiler lexicon + research-layer leak scan
npm run hook:progress     # Exact 25-issue baseline + ID registry & alias compatibility
npm run hook:quality      # Lint + typecheck + unit tests + build
npm run hook:pre-commit   # Selective staged-file gate (wired via .githooks/pre-commit)
npm run hook:pre-release  # Full blocking release gate + dist/ hygiene + auditor sign-offs
```

## Repository Structure

```text
├── AGENTS.md                 # Multi-agent rules, ownership, spoiler policy & commit prefixes
├── .agents/                  # Native Antigravity discovery (skills.json, hooks.json)
├── .githooks/pre-commit      # Git pre-commit hook entrypoint
├── agents/                   # 8 agent manifests, machine-readable registry & contracts
├── skills/                   # 30 consolidated reusable workspace skills
├── hooks/                    # 7 deterministic validation hooks + native hook bridge
├── schemas/                  # Draft 2020-12 JSON Schemas (chronology, progress, catalog)
├── scripts/                  # Deterministic Node validators called by hooks
├── research/                 # Internal-only immutable sources, catalog & audit evidence
├── data/                     # Canonical spoiler-free chronology dataset & ID registry
├── public/art/               # Optimized copyright-free, text-free Act banner WebP assets
├── src/
│   ├── domain/               # Pure TypeScript domain logic (DAG, progress, storage, filter)
│   ├── state/                # React Context state & memoized selectors
│   ├── components/           # Visual comic-book components (Saga, Timeline, Search, Sheets, Print)
│   └── styles/               # Modular Vanilla CSS (tokens, base, app, print)
├── tests/                    # Vitest unit/integrity suites & Playwright E2E/a11y/print specs
└── docs/                     # Planning, ADRs, architecture, design, audits, QA, maintenance
```

## Multi-Agent Architecture

Executed across three domains (registry: [agents/registry.json](./agents/registry.json), contracts: [agents/contracts.md](./agents/contracts.md)):

- **Orchestration:** `project-orchestrator`
- **Editorial:** `marvel-bibliographic-researcher`, `marvel-continuity-architect`
- **Technology:** `software-data-architect`, `ui-ux-information-designer`, `frontend-engineer`
- **Quality Assurance:** `editorial-integrity-auditor`, `qa-engineer`

## Editorial & Maintenance Guides

- [Updating the Chronology](./docs/maintenance/updating-chronology.md)
- [Persistence & Migrations](./docs/maintenance/persistence-and-migrations.md)
- [Project Plan](./docs/planning/project-plan.md)
- [Requirements Traceability Matrix](./docs/planning/requirements-traceability.md)
- [Editorial Audit Final](./docs/audits/editorial-audit-final.md)
- [QA Report](./docs/qa/qa-report.md)

## Editorial Summary (`v2.0.0`)

| Metric | Count |
| :--- | ---: |
| Acts (`I`–`IV`) | 4 |
| Chapters / Eras (`00`–`15`) | 16 |
| Parallel Lanes | 3 |
| Canonical Series | 77 |
| Unique Canonical Issues | 713 |
| Complete Reading Blocks | 81 |
| Fine Crossover Orders | 10 (4 required, 6 optional) |
| Convergence Bridges | 5 |
| DAG Dependencies | 108 (0 cycles) |
| Backward-Compat `idAliases` (`v1→v2`) | 6 |
| Bounded Ultimate Core Trunk | 26 / 26 issues |
| Initial Pre-Loaded Read Baseline | 25 unique issues |
