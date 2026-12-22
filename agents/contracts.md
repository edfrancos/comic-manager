# Inter-Agent Contracts & Handoff Protocol

All agents communicate through structured repository artifacts rather than full conversation transcripts. No agent edits files outside its owned paths listed in [registry.json](./registry.json).

## 1. Handoff Artifacts

| Producer | Consumer(s) | Artifact Path | Contract / Schema |
| :--- | :--- | :--- | :--- |
| User / Orchestrator | Bibliographic Researcher, Continuity Architect, Auditor | `research/sources/*` | Immutable verbatim raw transcripts & user preferences |
| `project-orchestrator` | All agents | `docs/planning/project-plan.md`, `docs/planning/requirements-traceability.md`, `docs/decisions/decision-log.md` | Phase gates, dependencies, ADR IDs, requirement IDs |
| `marvel-bibliographic-researcher` | Continuity Architect, Editorial Auditor | `research/catalog/bibliographic-catalog.json` | `schemas/catalog.schema.json` |
| `marvel-bibliographic-researcher` | Continuity Architect, Editorial Auditor | `research/evidence/sources.json`, `research/evidence/anomalies-and-additions.md`, `research/evidence/traceability-map.json` | Structured source tiers, errata log, 1-to-1 raw-entry map |
| `software-data-architect` | Continuity Architect, Frontend Engineer, QA Engineer | `schemas/chronology.schema.json`, `schemas/progress.schema.json`, `schemas/catalog.schema.json` | JSON Schema Draft 2020-12 |
| `software-data-architect` | Frontend Engineer, QA Engineer | `src/domain/*.ts`, `scripts/*.mjs` | Typed pure domain API + deterministic CLI validators |
| `marvel-continuity-architect` | Editorial Auditor, Frontend Engineer, QA Engineer | `data/chronology.json`, `data/id-registry.json` | `schemas/chronology.schema.json`, zero spoilers |
| `marvel-continuity-architect` | Editorial Auditor | `research/evidence/editorial-decisions.md` | Internal continuity rationale (never exposed publicly) |
| `ui-ux-information-designer` | Frontend Engineer, QA Engineer | `docs/design/*.md`, `src/styles/*.css` | Token spec, wireframes, responsive & print contracts |
| `editorial-integrity-auditor` | Orchestrator, Researcher, Continuity Architect, Frontend Engineer | `docs/audits/editorial-audit-v1.md`, `docs/audits/editorial-audit-final.md`, `docs/audits/correction-requests.json` | Status: `APPROVED` or `CHANGES_REQUESTED` with severity |
| `frontend-engineer` | QA Engineer, Editorial Auditor | `src/components/*`, `src/state/*`, `src/App.tsx`, `index.html`, `public/` | Decoupled React app rendering strictly from `data/chronology.json` |
| `qa-engineer` | Orchestrator, Frontend Engineer, Data Architect | `tests/**`, `docs/qa/qa-report.md` | Status: `APPROVED` or `CHANGES_REQUESTED` with failing specs |

## 2. Correction Request Schema (`docs/audits/correction-requests.json`)

```json
{
  "auditVersion": "v1",
  "status": "APPROVED",
  "requests": [
    {
      "id": "CR-001",
      "severity": "critical",
      "ownerAgent": "marvel-continuity-architect",
      "targetFile": "data/chronology.json",
      "targetId": "issue-or-block-id",
      "category": "spoiler | duplicate | omission | scope | dag | metadata | baseline | accessibility | functional",
      "description": "Concrete defect description without adding new spoilers.",
      "expectedResolution": "Exact measurable fix required.",
      "status": "open"
    }
  ]
}
```

## 3. Escalation & Resolution Loop

1. Auditor records defects with severity (`critical`, `major`, `minor`) and assigns `ownerAgent`.
2. Orchestrator dispatches the correction ticket strictly to `ownerAgent`.
3. `ownerAgent` applies the minimal fix and re-runs deterministic validators (`hooks/*.mjs`).
4. Orchestrator re-invokes the issuing auditor to verify resolution and update status to `resolved` / `APPROVED`.
5. No phase transition or final release proceeds while any `critical` ticket remains open.
