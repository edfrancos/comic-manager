/**
 * Versioned client-side persistence, corrupt-data recovery, legacy v0 migration,
 * ID-alias remapping, unknown-ID preservation, and lossless JSON export/import.
 * Pure TypeScript module with zero React or direct DOM dependency.
 */

import type {
  ChronologyDataset,
  ProgressImportResult,
  ProgressLoadResult,
  ProgressSaveFailureReason,
  ProgressSaveResult,
  StorageLike,
  UserProgress,
} from './types';

export const PROGRESS_STORAGE_KEY = 'comic-manager:progress:v1';
export const PROGRESS_SCHEMA_VERSION = '1.0.0' as const;
export const LEGACY_STORAGE_KEYS: readonly string[] = [
  'comic-manager:progress:v0',
  'comic-manager:progress',
  'comic-manager-progress',
];

const RECOGNIZED_OBJECT_KEYS = [
  'readIssueIds',
  'readIssues',
  'read',
  'skippedBlockIds',
  'skippedBlocks',
  'activeEraId',
  'activeEra',
  'preservedUnknownIds',
  'unknownIds',
] as const;

const MAX_ALIAS_HOPS = 16;

function uniqueOrdered(values: Iterable<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    if (!seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
  }
  return result;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getDefaultStorage(): { storage: StorageLike | null; error?: string } {
  try {
    const candidate = (globalThis as { localStorage?: unknown }).localStorage;
    if (
      candidate !== undefined &&
      candidate !== null &&
      typeof (candidate as StorageLike).getItem === 'function' &&
      typeof (candidate as StorageLike).setItem === 'function'
    ) {
      return { storage: candidate as StorageLike };
    }
    return { storage: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Storage access blocked by browser policy.';
    return { storage: null, error: message };
  }
}

function classifyStorageError(err: unknown): {
  reason: ProgressSaveFailureReason;
  error: string;
} {
  if (err && typeof err === 'object') {
    const maybeErr = err as { name?: unknown; code?: unknown; message?: unknown };
    const name = typeof maybeErr.name === 'string' ? maybeErr.name : '';
    const code = typeof maybeErr.code === 'number' ? maybeErr.code : -1;
    const message =
      typeof maybeErr.message === 'string' && maybeErr.message.length > 0
        ? maybeErr.message
        : 'Failed to persist progress in storage.';

    if (
      name === 'QuotaExceededError' ||
      name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      code === 22 ||
      code === 1014
    ) {
      return { reason: 'quota-exceeded', error: message };
    }
    if (name === 'SecurityError') {
      return { reason: 'security-error', error: message };
    }
    return { reason: 'unknown', error: message };
  }

  return { reason: 'unknown', error: 'Unknown storage error.' };
}

/**
 * Resolves an ID through dataset.idAliases transitively with cycle protection.
 */
export function resolveAlias(
  id: string,
  idAliases: Readonly<Record<string, string>>,
): string {
  let current = id;
  const visited = new Set<string>();
  let hops = 0;

  while (hops < MAX_ALIAS_HOPS && !visited.has(current)) {
    visited.add(current);
    const next = Object.prototype.hasOwnProperty.call(idAliases, current)
      ? idAliases[current]
      : undefined;
    if (typeof next !== 'string' || next.length === 0 || next === current) {
      break;
    }
    current = next;
    hops += 1;
  }

  return current;
}

/**
 * Builds the default UserProgress envelope matching the dataset's exact baseline.
 */
export function createDefaultProgress(dataset: ChronologyDataset): UserProgress {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    datasetVersion: dataset.datasetVersion,
    exportedAt: new Date().toISOString(),
    activeEraId: dataset.defaultUserProgress.activeEraId,
    readIssueIds: uniqueOrdered(dataset.defaultUserProgress.readIssueIds),
    skippedBlockIds: uniqueOrdered(dataset.defaultUserProgress.skippedBlockIds),
    preservedUnknownIds: [],
  };
}

function readStringArrayField(
  obj: Record<string, unknown>,
  keys: readonly string[],
  label: string,
  warnings: string[],
): { ok: true; values: string[]; found: boolean } | { ok: false; error: string } {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(obj, key) || obj[key] === undefined) {
      continue;
    }
    const value = obj[key];
    if (!Array.isArray(value)) {
      return { ok: false, error: `Invalid "${label}" field: expected an array of IDs.` };
    }
    const strings: string[] = [];
    let droppedCount = 0;
    for (const item of value) {
      if (typeof item === 'string' && item.trim().length > 0) {
        strings.push(item.trim());
      } else {
        droppedCount += 1;
      }
    }
    if (droppedCount > 0) {
      warnings.push(
        `Ignored ${droppedCount} non-string or empty entr${droppedCount === 1 ? 'y' : 'ies'} in "${key}".`,
      );
    }
    return { ok: true, values: strings, found: true };
  }

  return { ok: true, values: [], found: false };
}

/**
 * Migrates v1, legacy v0 object, or raw array progress payloads non-destructively.
 * Remaps retired IDs via dataset.idAliases and retains unrecognized IDs in preservedUnknownIds.
 */
export function migrateProgress(raw: unknown, dataset: ChronologyDataset): ProgressImportResult {
  const warnings: string[] = [];
  const knownIssueIds = new Set(dataset.issues.map((issue) => issue.id));
  const knownBlockIds = new Set(dataset.blocks.map((block) => block.id));
  const knownEraIds = new Set(dataset.eras.map((era) => era.id));

  let rawReadIds: string[] = [];
  let rawSkippedIds: string[] = [];
  let rawUnknownIds: string[] = [];
  let rawActiveEraId: string | undefined;
  let exportedAt = new Date().toISOString();

  if (Array.isArray(raw)) {
    warnings.push('Migrated legacy v0 array progress format to schema 1.0.0.');
    let dropped = 0;
    for (const item of raw) {
      if (typeof item === 'string' && item.trim().length > 0) {
        rawReadIds.push(item.trim());
      } else {
        dropped += 1;
      }
    }
    if (dropped > 0) {
      warnings.push(`Ignored ${dropped} invalid item(s) in legacy progress array.`);
    }
  } else if (isPlainObject(raw)) {
    const hasRecognizedKey = RECOGNIZED_OBJECT_KEYS.some((key) =>
      Object.prototype.hasOwnProperty.call(raw, key),
    );
    if (!hasRecognizedKey) {
      return {
        ok: false,
        error: 'Unrecognized progress payload: missing expected progress fields.',
      };
    }

    const version = raw.schemaVersion;
    if (typeof version === 'string' && version !== PROGRESS_SCHEMA_VERSION) {
      warnings.push(
        `Migrated progress payload from schemaVersion "${version}" to "${PROGRESS_SCHEMA_VERSION}".`,
      );
    } else if (version === undefined) {
      warnings.push(`Migrated legacy unversioned progress payload to schema "${PROGRESS_SCHEMA_VERSION}".`);
    }

    const readResult = readStringArrayField(
      raw,
      ['readIssueIds', 'readIssues', 'read'],
      'readIssueIds',
      warnings,
    );
    if (!readResult.ok) return readResult;
    rawReadIds = readResult.values;

    const skippedResult = readStringArrayField(
      raw,
      ['skippedBlockIds', 'skippedBlocks'],
      'skippedBlockIds',
      warnings,
    );
    if (!skippedResult.ok) return skippedResult;
    rawSkippedIds = skippedResult.values;

    const unknownResult = readStringArrayField(
      raw,
      ['preservedUnknownIds', 'unknownIds'],
      'preservedUnknownIds',
      warnings,
    );
    if (!unknownResult.ok) return unknownResult;
    rawUnknownIds = unknownResult.values;

    if (typeof raw.activeEraId === 'string' && raw.activeEraId.trim().length > 0) {
      rawActiveEraId = raw.activeEraId.trim();
    } else if (typeof raw.activeEra === 'string' && raw.activeEra.trim().length > 0) {
      rawActiveEraId = raw.activeEra.trim();
    } else if (raw.activeEraId !== undefined && typeof raw.activeEraId !== 'string') {
      return { ok: false, error: 'Invalid "activeEraId" field: expected a string.' };
    }

    if (typeof raw.exportedAt === 'string' && raw.exportedAt.trim().length > 0) {
      exportedAt = raw.exportedAt.trim();
    }
  } else {
    return {
      ok: false,
      error: 'Invalid progress payload: expected a JSON object or array of issue IDs.',
    };
  }

  const readIssueIds: string[] = [];
  const readSet = new Set<string>();
  const skippedBlockIds: string[] = [];
  const skippedSet = new Set<string>();
  const preservedUnknownIds: string[] = [];
  const unknownSet = new Set<string>();

  const remappedPairs: string[] = [];
  const promotedCountRef = { count: 0 };

  const registerIssueCandidate = (id: string, fromPreserved: boolean): void => {
    const resolved = resolveAlias(id, dataset.idAliases);
    if (resolved !== id) {
      remappedPairs.push(`${id} -> ${resolved}`);
    }

    if (knownIssueIds.has(resolved)) {
      if (!readSet.has(resolved)) {
        readSet.add(resolved);
        readIssueIds.push(resolved);
        if (fromPreserved) {
          promotedCountRef.count += 1;
        }
      }
      return;
    }

    // Also handle previously unknown block IDs that now exist in dataset.blocks
    if (fromPreserved && knownBlockIds.has(resolved)) {
      if (!skippedSet.has(resolved)) {
        skippedSet.add(resolved);
        skippedBlockIds.push(resolved);
        promotedCountRef.count += 1;
      }
      return;
    }

    const preserved = resolved !== id ? resolved : id;
    if (!unknownSet.has(preserved)) {
      unknownSet.add(preserved);
      preservedUnknownIds.push(preserved);
    }
  };

  for (const id of rawReadIds) {
    registerIssueCandidate(id, false);
  }
  for (const id of rawUnknownIds) {
    registerIssueCandidate(id, true);
  }

  for (const id of rawSkippedIds) {
    const resolved = resolveAlias(id, dataset.idAliases);
    if (resolved !== id) {
      remappedPairs.push(`${id} -> ${resolved}`);
    }
    if (knownBlockIds.has(resolved)) {
      if (!skippedSet.has(resolved)) {
        skippedSet.add(resolved);
        skippedBlockIds.push(resolved);
      }
    } else {
      const preserved = resolved !== id ? resolved : id;
      if (!unknownSet.has(preserved)) {
        unknownSet.add(preserved);
        preservedUnknownIds.push(preserved);
      }
    }
  }

  if (remappedPairs.length > 0) {
    const uniquePairs = uniqueOrdered(remappedPairs);
    warnings.push(
      `Remapped ${uniquePairs.length} retired ID(s) using idAliases: ${uniquePairs.slice(0, 5).join(', ')}${uniquePairs.length > 5 ? ', ...' : ''}.`,
    );
  }
  if (promotedCountRef.count > 0) {
    warnings.push(
      `Restored ${promotedCountRef.count} previously preserved ID(s) now recognized by dataset ${dataset.datasetVersion}.`,
    );
  }
  if (preservedUnknownIds.length > 0) {
    warnings.push(
      `Preserved ${preservedUnknownIds.length} unrecognized ID(s) in preservedUnknownIds for forward/backward compatibility.`,
    );
  }

  let activeEraId = dataset.defaultUserProgress.activeEraId;
  if (rawActiveEraId !== undefined) {
    const resolvedEra = resolveAlias(rawActiveEraId, dataset.idAliases);
    if (knownEraIds.has(resolvedEra)) {
      activeEraId = resolvedEra;
      if (resolvedEra !== rawActiveEraId) {
        warnings.push(`Remapped activeEraId "${rawActiveEraId}" -> "${resolvedEra}".`);
      }
    } else {
      warnings.push(
        `Unknown activeEraId "${rawActiveEraId}"; defaulted active era to "${activeEraId}".`,
      );
    }
  }

  const progress: UserProgress = {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    datasetVersion: dataset.datasetVersion,
    exportedAt,
    activeEraId,
    readIssueIds,
    skippedBlockIds,
    preservedUnknownIds,
  };

  return { ok: true, progress, warnings };
}

/**
 * Loads progress from versioned localStorage (or injected StorageLike).
 * Recovers gracefully to dataset.defaultUserProgress on missing or corrupted payloads.
 */
export function loadProgress(
  dataset: ChronologyDataset,
  storage?: StorageLike | null,
): ProgressLoadResult {
  const resolved = storage !== undefined ? { storage } : getDefaultStorage();
  if (!resolved.storage) {
    return {
      progress: createDefaultProgress(dataset),
      source: 'default',
      warnings: [
        resolved.error
          ? `localStorage unavailable (${resolved.error}); progress will stay in memory.`
          : 'localStorage is unavailable; progress will stay in memory.',
      ],
    };
  }

  const target = resolved.storage;
  let rawText: string | null = null;
  let foundLegacyKey: string | null = null;

  try {
    rawText = target.getItem(PROGRESS_STORAGE_KEY);
    if (rawText === null) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyValue = target.getItem(legacyKey);
        if (legacyValue !== null) {
          rawText = legacyValue;
          foundLegacyKey = legacyKey;
          break;
        }
      }
    }
  } catch (err) {
    const failure = classifyStorageError(err);
    return {
      progress: createDefaultProgress(dataset),
      source: 'recovered',
      warnings: [`Failed to read localStorage (${failure.error}); using default baseline.`],
    };
  }

  if (rawText === null) {
    return {
      progress: createDefaultProgress(dataset),
      source: 'default',
      warnings: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      progress: createDefaultProgress(dataset),
      source: 'recovered',
      warnings: ['Stored reading progress contained invalid JSON; recovered with default baseline.'],
    };
  }

  const migrated = migrateProgress(parsed, dataset);
  if (!migrated.ok) {
    return {
      progress: createDefaultProgress(dataset),
      source: 'recovered',
      warnings: [`Stored reading progress could not be migrated (${migrated.error}); recovered with default baseline.`],
    };
  }

  if (foundLegacyKey !== null) {
    return {
      progress: migrated.progress,
      source: 'migrated',
      warnings: [`Migrated stored progress from legacy key "${foundLegacyKey}".`, ...migrated.warnings],
    };
  }

  const wasMigrated =
    !isPlainObject(parsed) ||
    parsed.schemaVersion !== PROGRESS_SCHEMA_VERSION ||
    parsed.datasetVersion !== dataset.datasetVersion ||
    migrated.warnings.length > 0;

  return {
    progress: migrated.progress,
    source: wasMigrated ? 'migrated' : 'storage',
    warnings: migrated.warnings,
  };
}

/**
 * Persists a normalized progress snapshot to versioned localStorage.
 * Handles QuotaExceededError and SecurityError cleanly without throwing.
 */
export function saveProgress(
  progress: UserProgress,
  storage?: StorageLike | null,
): ProgressSaveResult {
  const resolved = storage !== undefined ? { storage } : getDefaultStorage();
  if (!resolved.storage) {
    return {
      ok: false,
      reason: resolved.error ? 'security-error' : 'unavailable',
      error: resolved.error ?? 'localStorage is unavailable.',
    };
  }

  try {
    const serialized = exportProgressJson(progress);
    resolved.storage.setItem(PROGRESS_STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const classified = classifyStorageError(err);
    return {
      ok: false,
      reason: classified.reason,
      error: classified.error,
    };
  }
}

/**
 * Removes saved progress from the versioned storage key.
 */
export function clearProgress(storage?: StorageLike | null): ProgressSaveResult {
  const resolved = storage !== undefined ? { storage } : getDefaultStorage();
  if (!resolved.storage || typeof resolved.storage.removeItem !== 'function') {
    return {
      ok: false,
      reason: 'unavailable',
      error: 'localStorage removeItem is unavailable.',
    };
  }

  try {
    resolved.storage.removeItem(PROGRESS_STORAGE_KEY);
    return { ok: true };
  } catch (err) {
    const classified = classifyStorageError(err);
    return {
      ok: false,
      reason: classified.reason,
      error: classified.error,
    };
  }
}

/**
 * Serializes UserProgress to a pretty-printed, deduplicated, schema-compliant JSON backup.
 */
export function exportProgressJson(progress: UserProgress): string {
  const normalized: UserProgress = {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    datasetVersion: progress.datasetVersion,
    exportedAt: progress.exportedAt,
    activeEraId: progress.activeEraId,
    readIssueIds: uniqueOrdered(progress.readIssueIds),
    skippedBlockIds: uniqueOrdered(progress.skippedBlockIds),
    preservedUnknownIds: uniqueOrdered(progress.preservedUnknownIds),
  };

  return JSON.stringify(normalized, null, 2);
}

/**
 * Parses, validates, and migrates an imported JSON backup string against the current dataset.
 */
export function importProgressJson(
  jsonText: string,
  dataset: ChronologyDataset,
): ProgressImportResult {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'Import file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Import file is not valid JSON.' };
  }

  return migrateProgress(parsed, dataset);
}
