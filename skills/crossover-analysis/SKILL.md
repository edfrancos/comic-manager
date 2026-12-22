---
name: crossover-analysis
description: >-
  Evaluate Marvel events to distinguish mandatory issue-by-issue interleaved
  crossovers from optional interleaved views and standalone block arcs.
  Use when designing Level 3 fine reading order groups.
---

# Crossover Analysis

## Purpose
Provide granular issue-by-issue checklists ONLY where interleaving protects narrative flow, keeping non-essential tie-ins grouped cleanly in Level 2 blocks.

## Activation Conditions
- Defining `fineOrderGroups[]` for major events across Guide A and Guide B.

## Required Inputs
- Event-tagged issues from `research/catalog/bibliographic-catalog.json` and continuity dependencies.

## Operating Procedure
1. Mark core mandatory fine orders: *Secret Invasion*, *Siege*, *Infinity*, *Time Runs Out* (`required: true`).
2. Mark helpful optional interleaved sequences: *Civil War*, *Fear Itself*, *Avengers vs. X-Men*, *Fantastic Four / FF (#600–611 & #12–23)* (`required: false`).
3. Map every step in `fineOrderGroups[].steps` to an existing canonical `issueId` — never duplicate issue records.
4. Label each step with a neutral role (`core-event`, `tie-in`, `prologue`, `epilogue`, `parallel-chapter`).

## Required Tools
- Catalog reader, `hooks/chronology-validation.mjs`.

## Constraints
- Never duplicate an issue inside `issues[]` just to list it in a fine crossover order.
- Step notes must stay spoiler-free.

## Output Format
Valid `fineOrderGroups[]` entries referencing canonical `issueId`s.

## Acceptance Criteria
- Mandatory crossovers cover exact interleaved sequence from source guides (with errata fixed).
- Zero dangling or duplicate steps within a fine order group.
