---
name: requirements-traceability
description: >-
  Maintain an end-to-end traceability matrix linking every user requirement,
  raw guide section, and DoD item to owning agents, concrete artifacts, hooks,
  and passing tests.
---

# Requirements Traceability

## Purpose
Guarantee zero forgotten user preferences, errata fixes, or product features across phases.

## Activation Conditions
- Phase 0 setup, editorial/QA audits, and Phase 8 final sign-off.

## Required Inputs
- Immutable user spec, raw guides, audit results, test outcomes.

## Operating Procedure
1. Assign stable requirement IDs (`REQ-ED-*`, `REQ-UI-*`, `REQ-TE-*`, `REQ-QA-*`).
2. Record owning agent, implementing file path(s), verifying hook/test, and status (`pending`, `in-progress`, `verified`).
3. Update statuses only after deterministic command or audit evidence confirms completion.

## Required Tools
- File read/write tools.

## Constraints
- Do not mark any requirement `verified` based on plans or assumptions.

## Output Format
Updated Markdown matrix in `docs/planning/requirements-traceability.md`.

## Acceptance Criteria
- 100% of requirements in the matrix reach `verified` with concrete file and test links before final release.
