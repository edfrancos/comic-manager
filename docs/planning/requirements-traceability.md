# Requirements Traceability Matrix

| Req ID | Requirement | Owner Agent | Implementing Artifact(s) | Verification Gate / Test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-INF-01` | Rename repo to `edfrancos/comic-manager` and use English + structured commit prefixes | `project-orchestrator` | `origin` remote, git history | `gh repo view`, `git log` | `in-progress` |
| `REQ-INF-02` | Native multi-agent infrastructure (8 agents, 30 skills, 7 hooks, contracts) | `project-orchestrator` | `AGENTS.md`, `agents/`, `skills/`, `hooks/`, `.agents/`, `.githooks/` | Hook scripts + native config checks | `in-progress` |
| `REQ-ED-01` | Immutable raw source preservation (Guide A, Guide B, user rules) | `project-orchestrator` | `research/sources/*` | File integrity & exclusion from `dist/` | `verified` |
| `REQ-ED-02` | Complete bibliographic catalog with homonym disambiguation | `marvel-bibliographic-researcher` | `research/catalog/bibliographic-catalog.json` | `traceability-map.json`, `dataset-validation` | `pending` |
| `REQ-ED-03` | Apply all 3 Bendis infographic errata (`WWH #2-5`, `NA #51-54` dedup, `Initiative #33-35` dedup) | `marvel-bibliographic-researcher`, `marvel-continuity-architect` | `data/chronology.json`, `research/evidence/anomalies-and-additions.md` | `editorial-audit-v1.md`, `dataset-integrity.test.ts` | `pending` |
| `REQ-ED-04` | Pre-approved Origins & Era 1 additions (*Sentry* 2000/2001/2005, *Secret War*, *Ares*, *Giant-Size Spider-Woman*) | `marvel-bibliographic-researcher`, `marvel-continuity-architect` | `data/chronology.json` | `editorial-audit-v1.md`, `dataset-integrity.test.ts` | `pending` |
| `REQ-ED-05` | Verified gap detection (`Avengers (2010) #29`, `Dark Reign: The List - Avengers #1`, `Ultimate Fallout #1` resolution) | `marvel-bibliographic-researcher`, `marvel-continuity-architect` | `research/evidence/anomalies-and-additions.md`, `data/chronology.json` | `editorial-audit-v1.md` | `pending` |
| `REQ-ED-06` | Single canonical issue identity across lanes (`Mighty Avengers #13/#18`, `Secret War #1-5`) | `marvel-continuity-architect` | `data/chronology.json` | `dataset-validation`, `progress.test.ts` | `pending` |
| `REQ-ED-07` | Complete reading blocks (no partial-cameo reads outside fine crossovers) | `marvel-continuity-architect` | `data/chronology.json` | `editorial-audit-v1.md` | `pending` |
| `REQ-ED-08` | Strictly bounded Ultimate Universe block | `marvel-continuity-architect` | `data/chronology.json` | `editorial-audit-v1.md`, `dataset-integrity.test.ts` | `pending` |
| `REQ-ED-09` | Zero spoilers across public dataset, UI copy, ARIA, print, and assets | `editorial-integrity-auditor` | `data/chronology.json`, `src/`, `public/` | `spoiler-review.mjs`, `editorial-audit-final.md` | `pending` |
| `REQ-ED-10` | Exact initial reading baseline: 25 unique read issues (`S.H.I.E.L.D. (2010) #1-6`, `Mighty Avengers (2007) #1-19`) | `marvel-continuity-architect` | `data/chronology.json` | `progress-compatibility.mjs`, `app.spec.ts` | `pending` |
| `REQ-TE-01` | Decoupled JSON Schemas (Draft 2020-12) & pure domain layer | `software-data-architect` | `schemas/*.schema.json`, `src/domain/*.ts` | `tsc --noEmit`, `dataset-validation.mjs` | `pending` |
| `REQ-TE-02` | DAG dependency model with cycle detection & deterministic linear sort | `software-data-architect` | `src/domain/dag.ts`, `scripts/validate-chronology.mjs` | `chronology-validation.mjs`, `dag.test.ts` | `pending` |
| `REQ-TE-03` | Versioned `localStorage` persistence, alias migration & unknown-ID preservation | `software-data-architect` | `src/domain/storage.ts`, `data/id-registry.json` | `progress-compatibility.mjs`, `storage-migration.test.ts` | `pending` |
| `REQ-UI-01` | Mobile-first dark-editorial visual system (Vanilla CSS, no purple-on-dark/neon tropes) | `ui-ux-information-designer` | `docs/design/design-system.md`, `src/styles/*.css` | Responsive visual check + `axe-core` | `pending` |
| `REQ-UI-02` | Phase 5 vertical slice (*Secret Invasion* & *Dark Reign*) validated early | `frontend-engineer`, `qa-engineer` | `src/`, `tests/` | Vertical slice build + E2E check | `pending` |
| `REQ-UI-03` | 3-level navigation: 12 Eras -> Parallel Swimlanes / Linear Toggle & Blocks -> Fine Crossovers | `frontend-engineer` | `src/components/*`, `src/App.tsx` | `app.spec.ts` | `pending` |
| `REQ-UI-04` | Individual & block checklists + deduplicated Global/Era/Lane progress analytics | `frontend-engineer` | `src/components/*`, `src/state/*` | `progress.test.ts`, `app.spec.ts` | `pending` |
| `REQ-UI-05` | Search & faceted filters | `frontend-engineer` | `src/domain/filter.ts`, `src/components/*` | `filter.test.ts`, `app.spec.ts` | `pending` |
| `REQ-UI-06` | Lossless JSON Export / Import + reset/clear confirmations | `frontend-engineer` | `src/components/*`, `src/domain/storage.ts` | `storage-migration.test.ts`, `app.spec.ts` | `pending` |
| `REQ-UI-07` | Clean black-on-white archival Print / PDF layout | `ui-ux-information-designer`, `frontend-engineer` | `src/styles/print.css`, `docs/design/print-spec.md` | `app.spec.ts` print media check | `pending` |
| `REQ-QA-01` | Zero horizontal overflow on mobile (`390x844`) & desktop (`1440x900`), zero critical/serious axe violations | `qa-engineer` | `tests/e2e/app.spec.ts`, `docs/qa/qa-report.md` | `npm run test:e2e` | `pending` |
| `REQ-QA-02` | Blocking pre-release audit gate + maintenance docs | `project-orchestrator` | `hooks/pre-release-audit.mjs`, `README.md`, `docs/maintenance/*` | `node hooks/pre-release-audit.mjs` | `pending` |
