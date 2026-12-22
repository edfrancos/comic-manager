---
name: graph-data-modeling
description: >-
  Model chronological dependencies as a Directed Acyclic Graph (DAG) with
  cycle detection and deterministic topological linearization. Use when
  building `src/domain/dag.ts` or chronology validators.
---

# Graph Data Modeling

## Purpose
Support partial ordering of parallel lanes and independent blocks while generating a deterministic recommended linear reading order on demand.

## Activation Conditions
- Implementing DAG traversal, dependency highlighting, cycle detection, or linear-order sorting.

## Required Inputs
- `blocks[]`, `dependencies[]` (`fromBlockId`, `toBlockId`, `type`), and `eras[]`.

## Operating Procedure
1. Distinguish edge types: `mandatory`, `recommended`, `series-continuation`, `convergence`.
2. Build adjacency list and in-degree map keyed by block ID.
3. Implement Kahn's algorithm with deterministic priority queue tie-breaking by `(era.order, block.orderIndex, block.id)`.
4. Return explicit cycle diagnostics if `sorted.length !== blocks.length`.
5. Compute direct prerequisite/dependent lookup sets for interactive UI highlighting.

## Required Tools
- TypeScript, Vitest, `hooks/chronology-validation.mjs`.

## Constraints
- Do not fabricate artificial edges just to force a linear list; use `orderIndex` tie-breaking instead.

## Output Format
Pure DAG utilities in `src/domain/dag.ts` and CLI validator in `scripts/validate-chronology.mjs`.

## Acceptance Criteria
- Verified zero-cycle pass on real dataset and explicit failure on synthetic cyclic test fixtures.
