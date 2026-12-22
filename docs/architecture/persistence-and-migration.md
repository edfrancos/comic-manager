# Progress Persistence & Migration Contract

## 1. Storage Key & Baseline

- **Primary `localStorage` key:** `comic-manager:progress:v1` (`PROGRESS_STORAGE_KEY`)
- **Schema version:** `1.0.0` (`PROGRESS_SCHEMA_VERSION`)
- **Legacy fallback keys checked on read:** `comic-manager:progress:v0`, `comic-manager:progress`, `comic-manager-progress`
- **Default baseline (`defaultUserProgress`):** Exactly **25 unique canonical issue IDs**:
  - `shield-2010-1` through `shield-2010-6` (6 issues)
  - `mighty-avengers-2007-1` through `mighty-avengers-2007-19` (19 issues)
  - Earlier eras (`Origins`, `Disassembled & House of M`, `Civil War`, `The Initiative`, etc.) are never auto-marked as read.

## 2. Backup JSON Schema (`schemas/progress.schema.json`)

```json
{
  "schemaVersion": "1.0.0",
  "datasetVersion": "1.0.0",
  "exportedAt": "2026-12-22T22:30:00.000Z",
  "activeEraId": "secret-invasion",
  "readIssueIds": ["shield-2010-1", "mighty-avengers-2007-1"],
  "skippedBlockIds": [],
  "preservedUnknownIds": []
}
```

- `additionalProperties: false` ensures backup payloads stay strictly scoped to reading state.
- `readIssueIds` and `skippedBlockIds` contain unique canonical kebab-case IDs (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
- `preservedUnknownIds` accepts any unique non-empty strings so legacy, renamed, or future-dataset IDs survive without data loss.

## 3. Corrupt-Data & Restricted-Browser Recovery

- `loadProgress(dataset, storage?)` accepts an optional `StorageLike` adapter so domain logic stays decoupled from `window.localStorage` and runs cleanly in Node or Vitest.
- When `localStorage` is missing, blocked (`SecurityError`), contains malformed JSON, or holds an unrecognized shape, `loadProgress` never throws. It returns `createDefaultProgress(dataset)` with `source: 'recovered'` (or `'default'`) and user-facing `warnings`.
- `loadProgress` never silently overwrites corrupt raw storage on read.
- `saveProgress(progress, storage?)` catches `QuotaExceededError` (including legacy codes `22` / `1014`) and `SecurityError`, returning a structured `{ ok: false, reason, error }` result so the UI can keep running in memory and prompt the reader to export a backup.

## 4. Legacy v0 Migration

`migrateProgress(raw, dataset)` accepts three payload shapes non-destructively:

1. **Current v1 object:** Validated and deduplicated; `exportedAt` is preserved for lossless round-trips.
2. **Legacy v0 / partial object:** Maps legacy field aliases automatically:
   - `readIssues` / `read` -> `readIssueIds`
   - `skippedBlocks` -> `skippedBlockIds`
   - `activeEra` -> `activeEraId`
   - `unknownIds` -> `preservedUnknownIds`
3. **Legacy raw string array:** Treated as a v0 list of `readIssueIds`; missing `activeEraId` defaults to `dataset.defaultUserProgress.activeEraId`.

Any non-string or empty array items are skipped with explicit warnings rather than crashing migration. Unrecognized object structures or non-array fields fail safely with `{ ok: false, error }`.

## 5. `idAliases` Remapping & Unknown ID Preservation

During both `loadProgress` and `importProgressJson`:

1. Every candidate ID in `readIssueIds`, `skippedBlockIds`, `preservedUnknownIds`, and `activeEraId` is resolved transitively through `dataset.idAliases` with cycle protection (`resolveAlias`, capped at 16 hops).
2. If the resolved ID exists in `dataset.issues[]` (or `dataset.blocks[]` for skipped/preserved blocks), it is stored deduplicated in the active field. If it came from `preservedUnknownIds`, it is **promoted back** automatically with a warning message.
3. If the resolved ID is **not** present in the current dataset (e.g., from a newer dataset version imported into an older build), it is retained deduplicated in `preservedUnknownIds` instead of being dropped.
4. Unknown IDs in `preservedUnknownIds` are excluded from completion percentages so progress ratios remain strictly grounded in `dataset.issues[]`.

## 6. Lossless Export / Import Round-Trip

- `exportProgressJson(progress)` normalizes and deduplicates arrays while retaining `datasetVersion`, `exportedAt`, `activeEraId`, `readIssueIds`, `skippedBlockIds`, and `preservedUnknownIds`.
- `importProgressJson(jsonText, dataset)` rejects empty text or invalid JSON with `{ ok: false, error }` before mutating live state, and delegates valid JSON to `migrateProgress`.
- Re-importing an exported backup into the same or newer dataset preserves every read issue, skipped block, unknown future ID, and timestamp without loss.

## 7. Recommended `data/id-registry.json` Shape

`scripts/check-progress-compat.mjs` compares current dataset IDs against `data/id-registry.json` (supporting categorized, flat, `collections`, `entries`, or `snapshots` layouts). The recommended structure is:

```json
{
  "registryVersion": "1.0.0",
  "datasetVersion": "1.0.0",
  "eraIds": ["origins"],
  "laneIds": ["bendis-avengers", "hickman", "origins-extras"],
  "seriesIds": ["shield-2010"],
  "issueIds": ["shield-2010-1"],
  "blockIds": ["block-shield-2010"]
}
```
