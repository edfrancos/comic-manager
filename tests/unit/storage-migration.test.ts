import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearProgress,
  createDefaultProgress,
  exportProgressJson,
  importProgressJson,
  LEGACY_STORAGE_KEYS,
  loadProgress,
  migrateProgress,
  PROGRESS_SCHEMA_VERSION,
  PROGRESS_STORAGE_KEY,
  resolveAlias,
  saveProgress,
} from '../../src/domain/storage';
import type { ChronologyDataset, StorageLike, UserProgress } from '../../src/domain/types';

const dataset = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/chronology.json'), 'utf8'),
) as ChronologyDataset;

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

describe('Persistence, error recovery, migration & export/import (storage.ts)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('round-trips progress cleanly via mock StorageLike and jsdom localStorage', () => {
    const memory = createMemoryStorage();
    const cleanProgress: UserProgress = {
      ...createDefaultProgress(dataset),
      activeEraId: 'era-05-dark-reign',
      readIssueIds: [...dataset.defaultUserProgress.readIssueIds, 'secret-war-2004-1'],
      skippedBlockIds: ['block-ares-2006'],
      preservedUnknownIds: [],
    };

    const saveMem = saveProgress(cleanProgress, memory);
    expect(saveMem).toEqual({ ok: true });
    expect(memory.getItem(PROGRESS_STORAGE_KEY)).not.toBeNull();

    const loadMem = loadProgress(dataset, memory);
    expect(loadMem.source).toBe('storage');
    expect(loadMem.warnings).toEqual([]);
    expect(loadMem.progress.activeEraId).toBe('era-05-dark-reign');
    expect(loadMem.progress.readIssueIds).toEqual(cleanProgress.readIssueIds);
    expect(loadMem.progress.skippedBlockIds).toEqual(['block-ares-2006']);
    expect(loadMem.progress.preservedUnknownIds).toEqual([]);

    // Saved payloads with preservedUnknownIds emit a preservation warning across reload
    const withUnknown: UserProgress = {
      ...cleanProgress,
      preservedUnknownIds: ['future-issue-2099-1'],
    };
    expect(saveProgress(withUnknown, memory)).toEqual({ ok: true });
    const loadWithUnknown = loadProgress(dataset, memory);
    expect(loadWithUnknown.source).toBe('migrated');
    expect(loadWithUnknown.progress.preservedUnknownIds).toEqual(['future-issue-2099-1']);
    expect(loadWithUnknown.warnings.some((w) => w.includes('preservedUnknownIds'))).toBe(true);

    // jsdom localStorage default path (omitted storage parameter)
    expect(saveProgress(cleanProgress)).toEqual({ ok: true });
    const loadDom = loadProgress(dataset);
    expect(loadDom.source).toBe('storage');
    expect(loadDom.progress.readIssueIds).toHaveLength(26);
    expect(clearProgress()).toEqual({ ok: true });
    expect(loadProgress(dataset).source).toBe('default');
  });

  it('recovers cleanly to the default 25-issue baseline on corrupt JSON or unrecognized shapes', () => {
    const memory = createMemoryStorage();
    memory.setItem(PROGRESS_STORAGE_KEY, '{not valid json');

    const corruptResult = loadProgress(dataset, memory);
    expect(corruptResult.source).toBe('recovered');
    expect(corruptResult.progress.readIssueIds).toHaveLength(25);
    expect(corruptResult.progress.activeEraId).toBe('era-04-secret-invasion');
    expect(corruptResult.warnings.length).toBeGreaterThan(0);

    memory.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({ unrelated: true }));
    const unknownShapeResult = loadProgress(dataset, memory);
    expect(unknownShapeResult.source).toBe('recovered');
    expect(unknownShapeResult.progress.readIssueIds).toHaveLength(25);
    expect(unknownShapeResult.warnings.length).toBeGreaterThan(0);
  });

  it('handles QuotaExceededError, SecurityError, and unavailable storage without throwing', () => {
    const quotaStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        const err = new Error('Storage quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      },
    };
    const quotaCodeStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw Object.assign(new Error('Quota code 22'), { code: 22 });
      },
    };
    const securityStorage: StorageLike = {
      getItem: () => {
        const err = new Error('Blocked by security policy');
        err.name = 'SecurityError';
        throw err;
      },
      setItem: () => {
        const err = new Error('Blocked by security policy');
        err.name = 'SecurityError';
        throw err;
      },
    };

    const baseline = createDefaultProgress(dataset);
    expect(saveProgress(baseline, quotaStorage)).toMatchObject({
      ok: false,
      reason: 'quota-exceeded',
    });
    expect(saveProgress(baseline, quotaCodeStorage)).toMatchObject({
      ok: false,
      reason: 'quota-exceeded',
    });
    expect(saveProgress(baseline, securityStorage)).toMatchObject({
      ok: false,
      reason: 'security-error',
    });
    expect(loadProgress(dataset, securityStorage)).toMatchObject({
      source: 'recovered',
    });
    expect(saveProgress(baseline, null)).toMatchObject({
      ok: false,
      reason: 'unavailable',
    });
    expect(loadProgress(dataset, null)).toMatchObject({
      source: 'default',
    });
    expect(clearProgress(null)).toMatchObject({
      ok: false,
      reason: 'unavailable',
    });
  });

  it('migrates legacy v0 storage keys automatically', () => {
    const memory = createMemoryStorage();
    const legacyKey = LEGACY_STORAGE_KEYS[0] ?? 'comic-manager:progress:v0';
    memory.setItem(legacyKey, JSON.stringify(['shield-2010-1', 'shield-2010-2']));

    const result = loadProgress(dataset, memory);
    expect(result.source).toBe('migrated');
    expect(result.progress.schemaVersion).toBe(PROGRESS_SCHEMA_VERSION);
    expect(result.progress.readIssueIds).toEqual(['shield-2010-1', 'shield-2010-2']);
    expect(result.warnings.some((w) => w.includes(legacyKey))).toBe(true);
  });

  it('migrates legacy v0 arrays and objects with alternate field names', () => {
    const arrayResult = migrateProgress(
      ['shield-2010-1', '', 42, 'mighty-avengers-2007-1', 'shield-2010-1'],
      dataset,
    );
    expect(arrayResult.ok).toBe(true);
    if (!arrayResult.ok) return;
    expect(arrayResult.progress.readIssueIds).toEqual(['shield-2010-1', 'mighty-avengers-2007-1']);
    expect(arrayResult.warnings.length).toBeGreaterThanOrEqual(2);

    const objectResult = migrateProgress(
      {
        readIssues: ['shield-2010-1', 'unknown-legacy-99'],
        skippedBlocks: ['block-ares-2006'],
        activeEra: 'era-06-siege',
        unknownIds: ['future-event-1'],
      },
      dataset,
    );
    expect(objectResult.ok).toBe(true);
    if (!objectResult.ok) return;
    expect(objectResult.progress.readIssueIds).toEqual(['shield-2010-1']);
    expect(objectResult.progress.skippedBlockIds).toEqual(['block-ares-2006']);
    expect(objectResult.progress.activeEraId).toBe('era-06-siege');
    expect(objectResult.progress.preservedUnknownIds).toEqual([
      'unknown-legacy-99',
      'future-event-1',
    ]);
  });

  it('remaps chained idAliases safely and guards against alias cycles', () => {
    const datasetWithAliases: ChronologyDataset = {
      ...dataset,
      idAliases: {
        'old-issue-id': 'mid-issue-id',
        'mid-issue-id': 'mighty-avengers-2007-13',
        'old-block-id': 'mid-block-id',
        'mid-block-id': 'block-ares-2006',
        'old-era-id': 'era-05-dark-reign',
        'cycle-a': 'cycle-b',
        'cycle-b': 'cycle-a',
      },
    };

    expect(resolveAlias('old-issue-id', datasetWithAliases.idAliases)).toBe(
      'mighty-avengers-2007-13',
    );
    expect(resolveAlias('cycle-a', datasetWithAliases.idAliases)).toBe('cycle-a');

    const migrated = migrateProgress(
      {
        schemaVersion: '0.9.0',
        activeEraId: 'old-era-id',
        readIssueIds: ['old-issue-id', 'unrecognized-future-issue'],
        skippedBlockIds: ['old-block-id'],
        preservedUnknownIds: ['mid-issue-id', 'still-unknown-2030-1'],
      },
      datasetWithAliases,
    );
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;

    expect(migrated.progress.activeEraId).toBe('era-05-dark-reign');
    expect(migrated.progress.readIssueIds).toEqual(['mighty-avengers-2007-13']);
    expect(migrated.progress.skippedBlockIds).toEqual(['block-ares-2006']);
    expect(migrated.progress.preservedUnknownIds).toEqual([
      'unrecognized-future-issue',
      'still-unknown-2030-1',
    ]);
  });

  it('promotes recognized issue and block IDs out of preservedUnknownIds while keeping unknown IDs', () => {
    const migrated = migrateProgress(
      {
        schemaVersion: PROGRESS_SCHEMA_VERSION,
        datasetVersion: '0.5.0',
        activeEraId: 'non-existent-era',
        readIssueIds: ['shield-2010-1'],
        skippedBlockIds: [],
        preservedUnknownIds: [
          'avengers-2010-29',
          'block-secret-war-2004',
          'future-unreleased-2099-1',
        ],
      },
      dataset,
    );

    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    expect(migrated.progress.activeEraId).toBe('era-04-secret-invasion');
    expect(migrated.progress.readIssueIds).toEqual(['shield-2010-1', 'avengers-2010-29']);
    expect(migrated.progress.skippedBlockIds).toEqual(['block-secret-war-2004']);
    expect(migrated.progress.preservedUnknownIds).toEqual(['future-unreleased-2099-1']);
    expect(migrated.warnings.some((w) => w.includes('Restored 2'))).toBe(true);
  });

  it('performs a lossless exportProgressJson -> clear -> importProgressJson round-trip', () => {
    const memory = createMemoryStorage();
    const original: UserProgress = {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      datasetVersion: dataset.datasetVersion,
      exportedAt: '2026-12-22T12:00:00.000Z',
      activeEraId: 'era-05-dark-reign',
      readIssueIds: [
        ...dataset.defaultUserProgress.readIssueIds,
        'secret-war-2004-1',
        'secret-war-2004-1',
      ],
      skippedBlockIds: ['block-ares-2006'],
      preservedUnknownIds: ['future-issue-999'],
    };

    const json = exportProgressJson(original);
    saveProgress(original, memory);
    clearProgress(memory);
    expect(memory.getItem(PROGRESS_STORAGE_KEY)).toBeNull();

    const imported = importProgressJson(json, dataset);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.progress.schemaVersion).toBe(PROGRESS_SCHEMA_VERSION);
    expect(imported.progress.datasetVersion).toBe(dataset.datasetVersion);
    expect(imported.progress.exportedAt).toBe('2026-12-22T12:00:00.000Z');
    expect(imported.progress.activeEraId).toBe('era-05-dark-reign');
    expect(imported.progress.readIssueIds).toEqual([
      ...dataset.defaultUserProgress.readIssueIds,
      'secret-war-2004-1',
    ]);
    expect(imported.progress.skippedBlockIds).toEqual(['block-ares-2006']);
    expect(imported.progress.preservedUnknownIds).toEqual(['future-issue-999']);
  });

  it('rejects empty, invalid JSON, and invalid schema payloads with clear error messages', () => {
    expect(importProgressJson('', dataset)).toEqual({
      ok: false,
      error: 'Import file is empty.',
    });
    expect(importProgressJson('   ', dataset)).toEqual({
      ok: false,
      error: 'Import file is empty.',
    });
    expect(importProgressJson('{broken-json', dataset)).toEqual({
      ok: false,
      error: 'Import file is not valid JSON.',
    });
    expect(importProgressJson('123', dataset)).toMatchObject({
      ok: false,
      error: expect.stringContaining('Invalid progress payload'),
    });
    expect(importProgressJson(JSON.stringify({ readIssueIds: 'not-an-array' }), dataset)).toMatchObject({
      ok: false,
      error: expect.stringContaining('readIssueIds'),
    });
    expect(
      importProgressJson(
        JSON.stringify({ readIssueIds: [], activeEraId: 999 }),
        dataset,
      ),
    ).toMatchObject({
      ok: false,
      error: expect.stringContaining('activeEraId'),
    });
    expect(importProgressJson(JSON.stringify({ foo: 'bar' }), dataset)).toMatchObject({
      ok: false,
      error: expect.stringContaining('Unrecognized progress payload'),
    });
  });

  it('migrates retired v1 era and block IDs seamlessly through v2.0.0 dataset.idAliases', () => {
    const migrated = migrateProgress(
      {
        schemaVersion: PROGRESS_SCHEMA_VERSION,
        datasetVersion: '1.0.0',
        activeEraId: 'era-10-marvel-now-hickman',
        readIssueIds: [...dataset.defaultUserProgress.readIssueIds],
        skippedBlockIds: ['block-avengers-2012-1-44', 'block-secret-warriors-10-28'],
        preservedUnknownIds: [],
      },
      dataset,
    );

    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    expect(migrated.progress.datasetVersion).toBe('2.0.0');
    expect(migrated.progress.activeEraId).toBe('era-11-avengers-world');
    expect(migrated.progress.readIssueIds).toHaveLength(25);
    expect(migrated.progress.skippedBlockIds).toEqual([
      'block-avengers-2012-1-13',
      'block-secret-warriors-10-16',
    ]);
    expect(migrated.progress.preservedUnknownIds).toEqual([]);
    expect(migrated.warnings.some((w) => w.includes('Remapped'))).toBe(true);
  });
});
