# Maintenance Guide: Persistence & Migrations

All reading progress persists strictly client-side with zero backend dependencies.

## 1. Storage Key & Envelope Format

- **Active `localStorage` key:** `comic-manager:progress:v1`
- **Legacy fallback key:** `comic-manager:progress:v0` (migrated automatically on read)
- **Schema contract:** [schemas/progress.schema.json](../../schemas/progress.schema.json)

```json
{
  "schemaVersion": "1.0.0",
  "datasetVersion": "1.0.0",
  "exportedAt": "2026-12-22T00:00:00.000Z",
  "activeEraId": "era-04-secret-invasion",
  "readIssueIds": ["mighty-avengers-2007-1", "..."],
  "skippedBlockIds": [],
  "preservedUnknownIds": []
}
```

## 2. How Compatibility Is Preserved Across Dataset Updates

Implemented in [src/domain/storage.ts](../../src/domain/storage.ts):

1. **ID Alias Resolution (`idAliases`):** When a previously published issue or block ID is renamed in `data/chronology.json`, `resolveAlias()` follows chains safely (with cycle protection) and maps old user progress seamlessly to the new canonical ID.
2. **Preserved Unknown IDs:** If a backup or stored state contains unrecognized IDs (for example, from a newer dataset version opened in an older build), those IDs are stored in `preservedUnknownIds` instead of being dropped. When a matching ID later appears (or is aliased), migration promotes it back automatically.
3. **Legacy v0 Migration:** Raw JSON arrays (`string[]`) and alternate v0 field names (`readIssues`, `skippedBlocks`, `activeEra`, `unknownIds`) upgrade automatically to the v1 envelope with informational warnings.
4. **Resilience to Browser Restrictions:** Corrupt `localStorage` JSON falls back cleanly to the 25-issue baseline without crashing or silently overwriting raw data; `QuotaExceededError` and `SecurityError` emit structured failure results surfaced via a non-blocking banner.

## 3. User Backup & Restore

- Use **Backup → Export JSON** inside the header modal to download `comic-manager-progress-v1-<YYYY-MM-DD>.json` (or copy the JSON payload).
- Use **Backup → Import JSON** via file picker or pasted JSON. Invalid payloads display an accessible `role="alert"` error and never overwrite current live state.
- **Reset to Baseline (25 issues)** restores `S.H.I.E.L.D. (2010) #1–6` and `Mighty Avengers (2007) #1–19`; **Clear All Progress (0 issues)** clears all checkmarks behind an inline `role="alertdialog"` confirmation.

## 4. Changing the Progress Schema

If a future version requires a breaking `schemaVersion` bump (e.g., `2.0.0`):
1. Keep a migration branch in `migrateProgress()` inside `src/domain/storage.ts` handling `1.0.0` payloads losslessly.
2. Update `schemas/progress.schema.json` and `PROGRESS_SCHEMA_VERSION`.
3. Add migration fixtures in `tests/unit/storage-migration.test.ts`.
4. Verify `npm run hook:progress` and `npm run hook:pre-release` exit `0`.
