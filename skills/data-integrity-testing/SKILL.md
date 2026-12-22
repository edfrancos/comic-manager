---
name: data-integrity-testing
description: >-
  Write deterministic automated validators and unit tests checking JSON Schema
  compliance, duplicate IDs, dangling references, DAG acyclicity, raw-source
  coverage, and exact user baseline invariants.
---

# Data Integrity Testing

## Purpose
Catch structural, bibliographic, graph, or baseline regressions automatically before they reach the UI or repository history.

## Activation Conditions
- Running dataset/chronology hooks or writing `tests/unit/dataset-integrity.test.ts`.

## Required Inputs
- `data/chronology.json`, `data/id-registry.json`, `schemas/*.schema.json`, `research/evidence/traceability-map.json`.

## Operating Procedure
1. Validate dataset JSON against `schemas/chronology.schema.json` using Ajv 2020-12.
2. Assert uniqueness of `era.id`, `lane.id`, `series.id`, `issue.id`, `block.id`, `fineOrderGroup.id`, and `convergence.id`.
3. Assert zero dangling references across blocks, fine orders, dependencies, convergences, and `defaultUserProgress`.
4. Assert DAG acyclicity via Kahn's algorithm and verify exact 25-issue baseline (0 issues in Eras 0–2).
5. Assert Ultimate block contains strictly Hickman's core trunk.

## Required Tools
- `ajv`, `ajv-formats`, Vitest, `scripts/validate-*.mjs`.

## Constraints
- Tests must fail loudly with exact offending IDs, never silently skip invalid entries.

## Output Format
Deterministic Node validators and Vitest integrity suite.

## Acceptance Criteria
- Zero errors on canonical dataset and verified detection of synthetic bad fixtures.
