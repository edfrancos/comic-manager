---
name: domain-modeling
description: >-
  Model Marvel chronology entities (eras, lanes, series, canonical issues,
  reading blocks, fine crossover orders, dependencies, convergences, and user
  progress) decoupled from UI components.
---

# Domain Modeling

## Purpose
Establish clean, immutable TypeScript domain entities and invariants that allow chronology updates without rewriting interface code.

## Activation Conditions
- Designing or modifying `src/domain/types.ts` or pure domain calculators.

## Required Inputs
- Functional requirements, editorial principles, and schema specifications.

## Operating Procedure
1. Model `ChronologyDataset` with separate normalized tables: `eras`, `lanes`, `series`, `issues`, `blocks`, `fineOrderGroups`, `dependencies`, `convergences`, and `defaultUserProgress`.
2. Represent cross-lane membership via `laneIds` / `secondaryLaneIds` references rather than duplicating `issues`.
3. Define `UserProgressState` keyed by stable canonical `issueId` with `readIssueIds`, `skippedBlockIds`, `activeEraId`, `datasetVersion`, `schemaVersion`, and `updatedAt`.
4. Keep every domain function pure (no DOM, no `localStorage` side effects inside pure calculators).

## Required Tools
- TypeScript compiler (`tsc --noEmit`), Vitest.

## Constraints
- Zero UI framework imports inside `src/domain/`.

## Output Format
Typed interfaces and pure functions in `src/domain/*.ts`.

## Acceptance Criteria
- TypeScript compiles cleanly in strict mode with zero `any` leaks.
