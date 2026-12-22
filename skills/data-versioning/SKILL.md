---
name: data-versioning
description: >-
  Manage dataset schema versions, persistent canonical ID registries, alias
  maps, and non-destructive progress migrations. Use whenever modifying IDs,
  schemas, or export formats.
---

# Data Versioning

## Purpose
Guarantee that future updates, insertions, or reorderings in the chronology never wipe or corrupt a reader's saved progress.

## Activation Conditions
- Modifying `data/chronology.json`, `schemas/progress.schema.json`, or `src/domain/storage.ts`.

## Required Inputs
- `data/id-registry.json`, `schemas/progress.schema.json`, legacy/alias mappings.

## Operating Procedure
1. Maintain semantic `datasetVersion` and `schemaVersion` fields.
2. Snapshot every published canonical ID in `data/id-registry.json`.
3. Never delete or repurpose an existing ID; record renames inside `idAliases` and apply them automatically during load/import migration.
4. Preserve unrecognized issue IDs in `preservedUnknownIds` so forward/backward compatibility never drops user history.
5. Run `node hooks/progress-compatibility.mjs` before committing schema or ID changes.

## Required Tools
- `hooks/progress-compatibility.mjs`, Vitest migration suite.

## Constraints
- Never break lossless JSON export/import round-trips.

## Output Format
Updated version metadata, alias registry, and passing migration tests.

## Acceptance Criteria
- Legacy v0 fixtures, renamed-alias fixtures, and unknown-future-ID fixtures all migrate cleanly without data loss.
