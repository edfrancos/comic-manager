# Comic Manager — Multi-Agent Workspace Rules

This repository implements an interactive, mobile-first, **zero-spoiler** Marvel chronological reading guide fusing the **Brian Michael Bendis Avengers Era (2004–2013)** and **Jonathan Hickman's Secret Wars Saga (2009–2016)**.

## 1. Three-Domain Multi-Agent Architecture

All work is executed through eight specialized agents across three domains (machine-readable registry: [agents/registry.json](./agents/registry.json), contracts: [agents/contracts.md](./agents/contracts.md)):

| Domain | Agent ID | Exclusive Artifact Ownership |
| :--- | :--- | :--- |
| Orchestration | `project-orchestrator` | `docs/planning/`, `docs/decisions/`, `agents/`, `skills/`, `hooks/`, `.agents/`, `AGENTS.md`, `README.md` |
| Editorial | `marvel-bibliographic-researcher` | `research/catalog/`, `research/evidence/sources.json`, `research/evidence/anomalies-and-additions.md`, `research/evidence/traceability-map.json` |
| Editorial | `marvel-continuity-architect` | `data/chronology.json`, `data/id-registry.json`, `research/evidence/editorial-decisions.md` |
| Quality Assurance | `editorial-integrity-auditor` | `docs/audits/` (read-only on `data/`, `research/`, `src/`) |
| Technology | `software-data-architect` | `schemas/`, `scripts/`, `docs/architecture/`, `src/domain/` |
| Technology | `ui-ux-information-designer` | `docs/design/`, `src/styles/` |
| Technology | `frontend-engineer` | `src/` (excluding `src/domain/` and `src/styles/` unless coordinated), `public/`, `index.html` |
| Quality Assurance | `qa-engineer` | `tests/`, `docs/qa/`, `playwright.config.ts`, `vitest.config.ts` |

## 2. Strict Non-Negotiable Rules

1. **Artifact Ownership**: Agents must NOT unilaterally edit artifacts owned by another agent. When a defect is detected, issue a structured correction request to the owning agent and verify the fix after re-submission.
2. **Two-Layer Zero-Spoiler Separation**:
   - **Internal editorial evidence** lives strictly under `research/` and is NEVER bundled into `public/`, `data/`, `src/`, or `dist/`.
   - **Public metadata** in `data/chronology.json` and visible UI strings in `src/` must contain zero explicit or implicit spoilers — use neutral phrases only (e.g., "Recommended precursor", "Editorial tie-in", "Series continuation", "Required crossover chapter").
3. **Immutable Sources**: Files inside `research/sources/` are read-only reference records. Never edit or delete them.
4. **Canonical Issue Identity**: Every comic issue exists ONCE in `data/chronology.json` (`issues[]`), regardless of how many lanes, blocks, or fine orders reference it. Global progress counts unique canonical issue IDs only.
5. **Exact User Reading Baseline**: Initial `defaultUserProgress` contains ONLY **25 unique issues**: `S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`. Never auto-mark earlier eras as read.
6. **Complete-Block Rule & Bounded Ultimate Scope**: Group ongoing series into complete reading blocks; interleave issue-by-issue only in true crossovers. Keep Ultimate Universe coverage limited to Hickman's core trunk.
7. **Language**: All code, UI copy, public metadata, docs, agent/skill/hook definitions, and commit messages MUST be in **English** (immutable verbatim raw transcripts in `research/sources/` preserve the original input).
8. **No Backend**: Zero backend services, databases, or authentication. All progress persists client-side in `localStorage` with versioned JSON import/export.
9. **Vanilla CSS Only**: No TailwindCSS; use modular CSS custom properties defined in `src/styles/tokens.css`.

## 3. Structured Commit Prefix Convention

Every git commit must begin with a capitalized domain prefix followed by a colon and space:

- `Agents:` — agent manifests, registry, contracts, skills, hooks, `.agents/`
- `Chore:` — build configuration, dependencies, tooling, repo metadata
- `Docs:` — planning, ADRs, architecture docs, design specs, audits, QA reports, README, maintenance guides
- `Research:` — bibliographic catalog, source registry, traceability map, anomalies
- `Data:` — canonical chronology dataset, ID registry
- `Core:` — JSON schemas, validators, domain logic (`src/domain/`), persistence/migration
- `UI:` — visual design system CSS, React components, state, accessibility, print styles
- `Tests:` — unit, integration, data integrity, E2E, accessibility, and print tests

## 4. Blocking Quality Gates

Before committing or releasing, run the relevant deterministic hooks under `hooks/`:

- `node hooks/dataset-validation.mjs`
- `node hooks/chronology-validation.mjs`
- `node hooks/spoiler-review.mjs`
- `node hooks/progress-compatibility.mjs`
- `node hooks/code-quality-check.mjs`
- `node hooks/pre-release-audit.mjs` (mandatory before final release)

## 5. Native Discovery

- Skills are registered in `.agents/skills.json` pointing to `skills/`.
- Lifecycle hooks are wired in `.agents/hooks.json` and `.githooks/pre-commit`.
