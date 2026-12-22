---
name: local-storage-management
description: >-
  Implement resilient client-side localStorage persistence, schema validation,
  version migration, and lossless JSON backup export/import for reading
  progress. Use when working on storage utilities or backup UI.
---

# Local Storage Management

## Purpose
Keep user reading progress reliably persisted across reloads and browser sessions without any backend server.

## Activation Conditions
- Implementing or modifying `src/domain/storage.ts` or the Import/Export modal.

## Required Inputs
- `schemas/progress.schema.json`, `ChronologyDataset.defaultUserProgress`, `idAliases`.

## Operating Procedure
1. Read from a versioned key (`comic-manager:progress:v1`); fall back gracefully to `defaultUserProgress` on missing or corrupted data.
2. Validate imported JSON strictly before overwriting live state; report clear error messages for invalid payloads.
3. Apply legacy migration (v0 array/object formats) and `idAliases` remapping while keeping unknown future IDs intact in `preservedUnknownIds`.
4. Catch `QuotaExceededError` and `SecurityError` so restricted browser modes still function in memory.

## Required Tools
- `src/domain/storage.ts`, Vitest (`jsdom`), Playwright reload tests.

## Constraints
- Never overwrite existing user progress automatically when a newer dataset loads.

## Output Format
Pure storage serialization/migration functions and validated UI import/export handlers.

## Acceptance Criteria
- Reload survival, corrupt-storage recovery, alias migration, and export-clear-import round-trip tests all pass.
