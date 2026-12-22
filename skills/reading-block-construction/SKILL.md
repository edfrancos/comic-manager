---
name: reading-block-construction
description: >-
  Group normalized issues into cohesive, complete reading blocks honoring the
  user's no-partial-reading preference across eras and parallel lanes.
---

# Reading Block Construction

## Purpose
Build Level 2 reading blocks that deliver uninterrupted story runs rather than fragmented cameo checklists.

## Activation Conditions
- Partitioning normalized issues into `blocks[]` within each era and lane.

## Required Inputs
- Normalized catalog, era definitions, lane definitions, and editorial classifications.

## Operating Procedure
1. Group contiguous arcs/runs of a series into a single named block (e.g., `Mighty Avengers #1–19`, `Secret Warriors #1–28` or logical volumes, `S.H.I.E.L.D. (2010) #1–6`).
2. Assign each block one primary `laneId`, optional `secondaryLaneIds` for cross-lane relevance, and an `editorialClassification` (`core`, `essential-precursor`, `volume-completion`, `necessary-tie-in`, `optional`).
3. Reference canonical `issueIds[]`; allow shared issues to appear visually across lanes via `secondaryLaneIds` or `sharedLaneRefs` without duplicating `issues[]` rows.
4. Supply concise, spoiler-free `displayRange`, `rationale`, and `priority`.

## Required Tools
- `hooks/dataset-validation.mjs`, `hooks/chronology-validation.mjs`.

## Constraints
- Do not split an issue out for a single-panel cameo; document cross-lane scenes via shared-issue references instead.
- Do not expand ongoing series beyond their scope in the project.

## Output Format
`blocks[]` conforming to `schemas/chronology.schema.json`.

## Acceptance Criteria
- Every non-excluded canonical issue belongs to at least one primary reading block.
- Block titles and rationales contain zero spoilers.
