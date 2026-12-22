---
name: state-management
description: >-
  Manage synchronized UI and reading-progress state cleanly across Level 1 eras,
  Level 2 blocks, Level 3 fine crossover orders, search/filters, and modals
  using React hooks and memoized domain selectors.
---

# State Management

## Purpose
Ensure toggling an issue anywhere (block checklist, fine crossover drawer, or linear view) instantaneously updates all counts, badges, and bars without redundant renders.

## Activation Conditions
- Implementing `src/state/` hooks/providers and interactive controls.

## Required Inputs
- Pure domain functions from `src/domain/` and canonical `ChronologyDataset`.

## Operating Procedure
1. Keep a single source of truth for `readIssueIds` (Set/normalized array) and `skippedBlockIds`.
2. Derive all block statuses, era percentages, lane percentages, and global unique-issue totals via `useMemo` selectors calling `src/domain/progress.ts`.
3. Persist state changes cleanly through `src/domain/storage.ts` inside an effect with error handling for quota or private-browsing failures.
4. Keep ephemeral UI state (active search, filters, expanded block IDs, open drawers/modals) separate from persisted reading progress.

## Required Tools
- React hooks/context, Vitest, React Testing Library.

## Constraints
- Never store duplicate progress copies per lane or per view.

## Output Format
Typed React context/hook module under `src/state/`.

## Acceptance Criteria
- Toggling a shared issue updates every lane and fine order referencing it while incrementing global progress by exactly 1.
