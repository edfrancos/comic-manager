---
name: decision-management
description: >-
  Record significant architectural, tooling, persistence, and editorial trade-off
  decisions as concise, dated ADRs/EDRs so future contributors understand why
  constraints were chosen.
---

# Decision Management

## Purpose
Maintain a single centralized record of non-obvious technical and editorial decisions across the multi-agent team.

## Activation Conditions
- Selecting tech stack, canonical ID rules, DAG linearization policy, Ultimate block boundaries, or resolving Rule 2 vs Rule 4 trade-offs.

## Required Inputs
- Problem context, options evaluated, selected option, trade-offs, and affected artifacts.

## Operating Procedure
1. Append numbered entries (`ADR-001`, `EDR-001`) to `docs/decisions/decision-log.md`.
2. State Status (`Accepted`, `Superseded`), Date, Owner Agent, Context, Decision, and Consequences.
3. Keep public-facing summaries spoiler-free if referenced outside `research/`.

## Required Tools
- File read/write tools.

## Constraints
- Do not overwrite accepted decisions silently; supersede them with a new entry.

## Output Format
Structured ADR/EDR records in `docs/decisions/decision-log.md`.

## Acceptance Criteria
- Key architectural and editorial trade-offs are recorded and linked from the traceability matrix.
