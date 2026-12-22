# Skill Consolidation Matrix

To eliminate duplication across the 8 agent role descriptions while preserving full coverage of all 30 critical skills required across Editorial (12), Technology (12), and Transversal (6) domains, overlapping role-level skill aliases were consolidated into the canonical skills registered in [`.agents/skills.json`](../../.agents/skills.json).

| Consolidated Canonical Skill | Domain | Absorbed Role-Level Aliases | Primary Agent(s) |
| :--- | :--- | :--- | :--- |
| `source-research` | Editorial | `source-reliability-assessment` | `marvel-bibliographic-researcher` |
| `bibliographic-verification` | Editorial | `source-cross-verification` | `marvel-bibliographic-researcher`, `editorial-integrity-auditor` |
| `issue-normalization` | Editorial | — | `marvel-bibliographic-researcher` |
| `evidence-management` | Editorial | — | `marvel-bibliographic-researcher` |
| `marvel-continuity-analysis` | Editorial | `chronological-consistency-audit` | `marvel-continuity-architect` |
| `reading-order-optimization` | Editorial | `dependency-graph-design` | `marvel-continuity-architect` |
| `crossover-analysis` | Editorial | — | `marvel-continuity-architect` |
| `reading-block-construction` | Editorial | — | `marvel-continuity-architect` |
| `spoiler-safe-writing` | Editorial | — | `marvel-continuity-architect` |
| `spoiler-detection` | Editorial | — | `editorial-integrity-auditor` |
| `editorial-audit` | Editorial | `source-cross-verification`, `chronological-consistency-audit` | `editorial-integrity-auditor` |
| `scope-validation` | Editorial | `scope-analysis` | `marvel-continuity-architect`, `editorial-integrity-auditor` |
| `domain-modeling` | Technology | `software-architecture` | `software-data-architect` |
| `schema-design` | Technology | `data-validation` | `software-data-architect` |
| `graph-data-modeling` | Technology | `dependency-graph-design` | `software-data-architect` |
| `data-versioning` | Technology | `persistence-design` | `software-data-architect` |
| `timeline-visualization` | Technology | `interactive-visualization`, `information-architecture` | `ui-ux-information-designer`, `frontend-engineer` |
| `mobile-first-design` | Technology | `responsive-design`, `responsive-development`, `design-system-creation`, `interaction-design` | `ui-ux-information-designer`, `frontend-engineer` |
| `state-management` | Technology | `frontend-development`, `performance-optimization` | `frontend-engineer` |
| `local-storage-management` | Technology | `persistence-design`, `persistence-testing` | `software-data-architect`, `frontend-engineer` |
| `data-integrity-testing` | Technology | `automated-testing`, `data-validation` | `software-data-architect`, `qa-engineer` |
| `end-to-end-testing` | Technology | `automated-testing`, `responsive-testing`, `persistence-testing`, `performance-testing` | `qa-engineer` |
| `accessibility-audit` | Technology | `accessibility-design` | `ui-ux-information-designer`, `qa-engineer` |
| `print-layout-design` | Technology | `print-stylesheet-development` | `ui-ux-information-designer`, `frontend-engineer` |
| `project-planning` | Transversal | — | `project-orchestrator` |
| `agent-orchestration` | Transversal | — | `project-orchestrator` |
| `context-management` | Transversal | — | `project-orchestrator` |
| `requirements-traceability` | Transversal | — | `project-orchestrator`, `editorial-integrity-auditor` |
| `regression-testing` | Transversal | — | `qa-engineer` |
| `decision-management` | Transversal | — | `project-orchestrator` |
