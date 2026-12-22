import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyFilters } from '../../src/domain/filter';
import { toggleBlockSkipped } from '../../src/domain/progress';
import { createDefaultProgress } from '../../src/domain/storage';
import type { ChronologyDataset } from '../../src/domain/types';

const dataset = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/chronology.json'), 'utf8'),
) as ChronologyDataset;

describe('Multi-facet filtering and search (filter.ts)', () => {
  it('returns all 72 blocks and 713 unique issues when no criteria are active', () => {
    const progress = createDefaultProgress(dataset);
    const result = applyFilters(dataset, progress, {});

    expect(result.totalMatchingBlocks).toBe(72);
    expect(result.totalMatchingIssues).toBe(713);
    expect(new Set(result.matchingIssueIds).size).toBe(713);
  });

  it('matches all Sentry origins and 2005 blocks accurately for query "Sentry"', () => {
    const progress = createDefaultProgress(dataset);
    const result = applyFilters(dataset, progress, { search: 'Sentry' });

    expect(result.matchingBlockIds).toContain('block-sentry-2000-origins');
    expect(result.matchingBlockIds).toContain('block-sentry-2001-oneshots');
    expect(result.matchingBlockIds).toContain('block-the-sentry-2005');
    expect(result.totalMatchingBlocks).toBeGreaterThanOrEqual(3);

    // Case-insensitive multi-token search narrows accurately
    const narrowed = applyFilters(dataset, progress, { search: 'sentry 2005' });
    expect(narrowed.matchingBlockIds).toEqual(['block-the-sentry-2005']);
  });

  it('filters by laneId including shared cross-lane blocks (lane-hickman)', () => {
    const progress = createDefaultProgress(dataset);
    const result = applyFilters(dataset, progress, { laneId: 'lane-hickman' });

    expect(result.totalMatchingBlocks).toBeGreaterThan(0);
    // Primary Hickman blocks and secondary cross-lane blocks both appear
    expect(result.matchingBlockIds).toContain('block-shield-2010');
    expect(result.matchingBlockIds).toContain('block-mighty-avengers-12-19');

    for (const blockId of result.matchingBlockIds) {
      const block = dataset.blocks.find((item) => item.id === blockId);
      expect(block).toBeDefined();
      const participatesInHickman =
        block!.laneId === 'lane-hickman' ||
        block!.secondaryLaneIds.includes('lane-hickman') ||
        (block!.sharedLaneRefs?.some((ref) => ref.laneId === 'lane-hickman') ?? false);
      expect(participatesInHickman).toBe(true);
    }
  });

  it('filters by status accurately (completed and skipped)', () => {
    const progress = createDefaultProgress(dataset);
    const completed = applyFilters(dataset, progress, { status: 'completed' });

    expect(completed.matchingBlockIds.sort()).toEqual([
      'block-mighty-avengers-1-11',
      'block-mighty-avengers-12-19',
      'block-shield-2010',
    ]);
    expect(completed.totalMatchingIssues).toBe(25);

    const withSkipped = toggleBlockSkipped(progress, 'block-ares-2006');
    const skipped = applyFilters(dataset, withSkipped, { status: 'skipped' });
    expect(skipped.matchingBlockIds).toEqual(['block-ares-2006']);
  });

  it('filters by editorialClassification "essential-precursor"', () => {
    const progress = createDefaultProgress(dataset);
    const result = applyFilters(dataset, progress, {
      editorialClassification: 'essential-precursor',
    });

    expect(result.matchingBlockIds.sort()).toEqual([
      'block-ares-2006',
      'block-new-avengers-11-15',
      'block-sentry-2000-origins',
      'block-sentry-2001-oneshots',
      'block-the-sentry-2005',
    ]);
    // Core block is included strictly because of its embedded essential-precursor issue
    expect(result.matchingBlockIssueIds['block-new-avengers-11-15']).toEqual([
      'giant-size-spider-woman-2005-1',
    ]);
  });

  it('filters sharedOnly and fineCrossoverOnly cleanly with deduplicated issue IDs', () => {
    const progress = createDefaultProgress(dataset);

    const shared = applyFilters(dataset, progress, { sharedOnly: true });
    expect(shared.matchingBlockIds.sort()).toEqual([
      'block-mighty-avengers-12-19',
      'block-secret-war-2004',
      'block-secret-warriors-1-9',
    ]);
    expect(shared.matchingBlockIssueIds['block-secret-war-2004']).toHaveLength(5);
    expect(shared.matchingIssueIds).toContain('mighty-avengers-2007-13');
    expect(shared.matchingIssueIds).toContain('mighty-avengers-2007-18');
    expect(new Set(shared.matchingIssueIds).size).toBe(shared.totalMatchingIssues);

    const fine = applyFilters(dataset, progress, { fineCrossoverOnly: true });
    expect(fine.totalMatchingBlocks).toBeGreaterThan(0);
    expect(fine.matchingBlockIds).toContain('block-secret-invasion-event');
    expect(new Set(fine.matchingIssueIds).size).toBe(fine.totalMatchingIssues);
  });

  it('combines multiple facets and handles zero-match empty states cleanly', () => {
    const progress = createDefaultProgress(dataset);

    const combined = applyFilters(dataset, progress, {
      laneId: 'lane-hickman',
      status: 'completed',
      sharedOnly: true,
    });
    expect(combined.matchingBlockIds).toEqual(['block-mighty-avengers-12-19']);

    const empty = applyFilters(dataset, progress, {
      search: 'zxqv-nonexistent-issue-token',
      laneId: 'lane-hickman',
      editorialClassification: 'essential-precursor',
    });
    expect(empty.matchingBlockIds).toEqual([]);
    expect(empty.matchingIssueIds).toEqual([]);
    expect(empty.totalMatchingBlocks).toBe(0);
    expect(empty.totalMatchingIssues).toBe(0);
    expect(Object.values(empty.matchingEraCounts).every((count) => count === 0)).toBe(true);
  });

  it('scopes eraId cleanly for vertical-slice Eras 04 and 05 and supports eraId "all"', () => {
    const progress = createDefaultProgress(dataset);

    const era04 = applyFilters(dataset, progress, { eraId: 'era-04-secret-invasion' });
    const era05 = applyFilters(dataset, progress, { eraId: 'era-05-dark-reign' });
    const expectedEra04Count = dataset.blocks.filter(
      (block) => block.eraId === 'era-04-secret-invasion',
    ).length;
    const expectedEra05Count = dataset.blocks.filter(
      (block) => block.eraId === 'era-05-dark-reign',
    ).length;

    expect(era04.totalMatchingBlocks).toBe(expectedEra04Count);
    expect(era04.matchingEraCounts['era-04-secret-invasion']).toBe(expectedEra04Count);
    expect(era04.matchingEraCounts['era-05-dark-reign']).toBe(0);
    expect(era04.matchingBlockIds).toContain('block-secret-invasion-event');
    expect(era04.matchingBlockIds).toContain('block-mighty-avengers-12-19');
    expect(era04.matchingBlockIds).toContain('block-shield-2010');

    expect(era05.totalMatchingBlocks).toBe(expectedEra05Count);
    expect(era05.matchingEraCounts['era-05-dark-reign']).toBe(expectedEra05Count);
    expect(era05.matchingEraCounts['era-04-secret-invasion']).toBe(0);
    expect(era05.matchingBlockIds).toContain('block-secret-warriors-1-9');

    const allEras = applyFilters(dataset, progress, { eraId: 'all' });
    expect(allEras.totalMatchingBlocks).toBe(72);

    const hickmanInEra04 = applyFilters(dataset, progress, {
      eraId: 'era-04-secret-invasion',
      laneId: 'lane-hickman',
    });
    expect(hickmanInEra04.matchingBlockIds).toContain('block-shield-2010');
    expect(hickmanInEra04.matchingBlockIds).toContain('block-shield-2011');
    expect(hickmanInEra04.matchingBlockIds).toContain('block-mighty-avengers-12-19');
  });
});
