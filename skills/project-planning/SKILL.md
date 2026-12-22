---
name: project-planning
description: >-
  Decompose project goals into phased milestones, parallel execution waves,
  explicit artifact dependencies, acceptance criteria, and Definition of Done
  checklists.
---

# Project Planning

## Purpose
Give all agents a shared, traceable roadmap from initialization (Phase 0) through delivery and maintenance (Phase 8).

## Activation Conditions
- Phase 0 initialization or whenever scope/phase milestones need re-sequencing.

## Required Inputs
- Immutable user requirements (`research/sources/user-preferences-and-audits-raw.md`) and agent registry.

## Operating Procedure
1. Map requirements into phases 0–8 separating strictly sequential gates from parallelizable tracks.
2. Assign exactly one owning agent per deliverable.
3. Define measurable exit criteria and blocking hooks for every phase transition.
4. Maintain `docs/planning/project-plan.md` updated as phases finish.

## Required Tools
- File read/write tools.

## Constraints
- Never skip Phases 0–3 to jump straight to UI coding.

## Output Format
Structured Markdown roadmap in `docs/planning/project-plan.md`.

## Acceptance Criteria
- Every DoD criterion maps cleanly to a phase, owning agent, and verification gate.
