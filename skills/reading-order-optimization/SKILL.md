---
name: reading-order-optimization
description: >-
  Optimize the merged reading order across six competing objectives: narrative
  coherence, block integrity, minimal series switching, mandatory dependency
  satisfaction, zero spoilers, and strict user scope.
---

# Reading Order Optimization

## Purpose
Derive a smooth, enjoyable recommended reading sequence from the DAG without breaking series momentum or forcing artificial ordering between parallel lanes.

## Activation Conditions
- Ordering reading blocks within each of the 12 eras.
- Resolving conflicts between strict publication chronology and complete-volume reading comfort.

## Required Inputs
- Verified catalog, continuity dependencies, and user preference weights.

## Operating Procedure
1. Assign explicit `orderIndex` values within each era/lane honoring all `mandatory` and `series-continuation` edges.
2. Minimize back-and-forth switching between series outside true crossovers.
3. Preserve complete reading blocks whenever interleaving yields only minor cameo value (e.g., `Mighty Avengers (2007) #1–19` stays intact rather than pulling `#13` and `#18` out as isolated snippets).
4. Verify deterministic topological linearization produces a sensible single-path reading route via `computeRecommendedLinearOrder`.

## Required Tools
- `hooks/chronology-validation.mjs`, `src/domain/dag.ts`.

## Constraints
- Never impose a hard dependency where two blocks are narratively independent.
- Preserve exact user baseline (`S.H.I.E.L.D. (2010) #1–6`, `Mighty Avengers (2007) #1–19`).

## Output Format
Ordered blocks, typed DAG edges, and deterministic tie-breaker `orderIndex` fields in `data/chronology.json`.

## Acceptance Criteria
- Topological sort completes with zero cycles and zero violated precedence constraints.
- Non-crossover blocks maximize uninterrupted consecutive issue runs.
