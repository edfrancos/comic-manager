# Project Plan — Comic Manager (`edfrancos/comic-manager`)

## 1. Objective
Deliver a mobile-first, responsive, dark-editorial, **zero-spoiler** interactive web application tracking the merged chronological reading order of:
1. **Brian Michael Bendis Avengers Era (2004–2013)** (Guide A)
2. **Jonathan Hickman's Secret Wars Saga (2009–2016)** (Guide B)

Executed end-to-end through the 8-agent, 30-skill, 7-hook infrastructure configured in this repository.

## 2. Execution Phases & Parallel Waves

| Phase | Wave | Scope | Owner(s) | Blocking Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 0** | Bootstrap | Rename repo, directory skeleton, immutable raw transcripts, `AGENTS.md`, 8 agent manifests, 30 skills, 7 hooks, toolchain scaffold | `project-orchestrator` | All manifests & native configs valid |
| **Phase 1** | Wave 1 (parallel) | Bibliographic research, disambiguation, errata fixes, pre-approved additions, source registry, 1-to-1 raw traceability map | `marvel-bibliographic-researcher` (`flash`) | Complete `bibliographic-catalog.json` & `traceability-map.json` |
| **Phase 4A** | Wave 1 (parallel) | JSON Schemas, pure TypeScript domain layer (`dag`, `progress`, `storage`, `filter`), deterministic validator scripts | `software-data-architect` (`pro`) | Schemas compile + validator scripts ready |
| **Phase 4B** | Wave 1 (parallel) | Design system tokens, typography, responsive wireframes, convergence visuals, archival print spec, base CSS | `ui-ux-information-designer` (`inherit`) | WCAG AA token palette + print spec |
| **Phase 2** | Wave 2 | Integrated 12-era, 3-lane DAG chronology (`data/chronology.json`), ID registry, internal rationale doc | `marvel-continuity-architect` (`pro`) | `dataset`, `chronology`, `spoiler`, `progress-compat` hooks exit 0 |
| **Phase 3** | Wave 3 | Independent editorial coverage, scope, DAG, baseline, and semantic zero-spoiler audit + correction loop | `editorial-integrity-auditor` (`pro`) | `docs/audits/editorial-audit-v1.md` `Status: APPROVED` |
| **Phase 5** | Wave 4 | Vertical slice using real data for **Secret Invasion** & **Dark Reign** (parallel lanes, convergence, fine order, persistence) | `frontend-engineer` + `qa-engineer` | Slice unit tests, build, and Playwright check pass |
| **Phase 6** | Wave 5 | Full 12-era dynamic app: Era rail/sidebar, Swimlanes/Linear toggle, Level 3 crossovers, search/filters, analytics, JSON import/export, Print/PDF | `frontend-engineer` (`inherit`) | Lint, typecheck, build pass |
| **Phase 7** | Wave 6 (parallel) | Independent full QA (unit, integrity, E2E, mobile/desktop overflow, `axe-core` a11y, print media) & final visible-content spoiler audit | `qa-engineer` + `editorial-integrity-auditor` | Both sign off `Status: APPROVED` |
| **Phase 8** | Wave 7 | Maintenance guides, README, completed traceability matrix, full pre-release audit hook, push `main` | `project-orchestrator` | `node hooks/pre-release-audit.mjs` exits 0 |

## 3. Non-Negotiable Acceptance Criteria (DoD Summary)
- 100% raw guide coverage + all 3 errata fixed + pre-approved additions included + verified gap additions documented.
- Zero duplicate canonical issue IDs; shared cross-lane issues counted exactly once in global progress.
- Exact pre-loaded user baseline: **25 unique read issues** (`S.H.I.E.L.D. (2010) #1–6`, `Mighty Avengers (2007) #1–19`); zero earlier eras auto-marked.
- Strictly bounded Ultimate block (Hickman trunk only).
- Zero explicit or implicit spoilers in any public dataset string, UI copy, ARIA label, tooltip, print view, or public asset.
- Internal `research/` files never copied to `public/` or `dist/`.
- Zero horizontal overflow at `390×844` and `1440×900`; zero critical/serious `axe-core` violations; clean `@media print` checklist.
- Lossless JSON export/import round-trip + version/alias migration preserving unknown IDs.
