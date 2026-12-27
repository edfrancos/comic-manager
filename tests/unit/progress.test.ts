import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getBlockProgress,
  getBlockStatus,
  getEraProgress,
  getGlobalProgress,
  getLaneProgress,
  getPriorityProgress,
  getUniqueReadIssueIds,
  isSharedIssue,
  markBlockRead,
  toggleBlockSkipped,
  toggleIssueRead,
} from '../../src/domain/progress';
import { createDefaultProgress } from '../../src/domain/storage';
import type { BlockPriority, ChronologyDataset, ReadingBlock } from '../../src/domain/types';

const dataset = JSON.parse(
  readFileSync(resolve(process.cwd(), 'data/chronology.json'), 'utf8'),
) as ChronologyDataset;

function getBlockOrThrow(id: string): ReadingBlock {
  const block = dataset.blocks.find((item) => item.id === id);
  if (!block) {
    throw new Error(`Expected canonical block "${id}" to exist`);
  }
  return block;
}

describe('Progress calculators & immutable updaters (progress.ts)', () => {
  it('computes the exact 25 / 713 default baseline globally', () => {
    const progress = createDefaultProgress(dataset);
    const global = getGlobalProgress(dataset, progress);

    expect(global.read).toBe(25);
    expect(global.total).toBe(713);
    expect(global.remaining).toBe(688);
    expect(global.ratio).toBeCloseTo(25 / 713, 10);
    expect(global.percent).toBe(Math.round((25 / 713) * 100));
    expect(global.totalBlocks).toBe(81);
    expect(global.completedBlocks).toBe(3);
    expect(global.inProgressBlocks).toBe(0);
    expect(global.skippedBlocks).toBe(0);
    expect(global.unreadBlocks).toBe(78);
    expect(global.preservedUnknownCount).toBe(0);
  });

  it('does not double-count shared cross-lane issues (Mighty Avengers #13 & #18)', () => {
    const ma13 = dataset.issues.find((issue) => issue.id === 'mighty-avengers-2007-13');
    const ma18 = dataset.issues.find((issue) => issue.id === 'mighty-avengers-2007-18');
    expect(ma13 && isSharedIssue(ma13)).toBe(true);
    expect(ma18 && isSharedIssue(ma18)).toBe(true);

    const baseline = createDefaultProgress(dataset);
    const beforeGlobal = getGlobalProgress(dataset, baseline);
    const beforeBendis = getLaneProgress('lane-bendis', dataset, baseline);
    const beforeHickman = getLaneProgress('lane-hickman', dataset, baseline);
    const beforeOrigins = getLaneProgress('lane-origins-extras', dataset, baseline);

    const withoutMa13 = toggleIssueRead(baseline, 'mighty-avengers-2007-13');
    // Verify immutability of input progress
    expect(baseline.readIssueIds).toContain('mighty-avengers-2007-13');

    const afterOffGlobal = getGlobalProgress(dataset, withoutMa13);
    const afterOffBendis = getLaneProgress('lane-bendis', dataset, withoutMa13);
    const afterOffHickman = getLaneProgress('lane-hickman', dataset, withoutMa13);
    const afterOffOrigins = getLaneProgress('lane-origins-extras', dataset, withoutMa13);

    expect(afterOffGlobal.read).toBe(beforeGlobal.read - 1);
    expect(afterOffGlobal.read).toBe(24);
    expect(afterOffBendis.read).toBe(beforeBendis.read - 1);
    expect(afterOffHickman.read).toBe(beforeHickman.read - 1);
    expect(afterOffOrigins.read).toBe(beforeOrigins.read);

    const restored = toggleIssueRead(withoutMa13, 'mighty-avengers-2007-13');
    expect(getGlobalProgress(dataset, restored).read).toBe(25);
    expect(getLaneProgress('lane-bendis', dataset, restored).read).toBe(beforeBendis.read);
    expect(getLaneProgress('lane-hickman', dataset, restored).read).toBe(beforeHickman.read);
  });

  it('adds exactly 5 globally when marking shared Secret War #1–5 read across Origins and Bendis lanes', () => {
    const baseline = createDefaultProgress(dataset);
    const secretWarBlock = getBlockOrThrow('block-secret-war-2004');
    expect(secretWarBlock.issueIds).toHaveLength(5);

    const beforeGlobal = getGlobalProgress(dataset, baseline);
    const beforeOrigins = getLaneProgress('lane-origins-extras', dataset, baseline);
    const beforeBendis = getLaneProgress('lane-bendis', dataset, baseline);
    const beforeHickman = getLaneProgress('lane-hickman', dataset, baseline);

    const updated = markBlockRead(baseline, secretWarBlock, true);
    expect(getGlobalProgress(dataset, updated).read).toBe(beforeGlobal.read + 5);
    expect(getGlobalProgress(dataset, updated).read).toBe(30);
    expect(getLaneProgress('lane-origins-extras', dataset, updated).read).toBe(beforeOrigins.read + 5);
    expect(getLaneProgress('lane-bendis', dataset, updated).read).toBe(beforeBendis.read + 5);
    expect(getLaneProgress('lane-hickman', dataset, updated).read).toBe(beforeHickman.read);
  });

  it('never inflates counts when duplicate or unknown IDs appear in readIssueIds', () => {
    const baseline = createDefaultProgress(dataset);
    const polluted = {
      ...baseline,
      readIssueIds: [
        ...baseline.readIssueIds,
        'mighty-avengers-2007-13',
        'shield-2010-1',
        'non-existent-future-issue-99',
      ],
    };

    expect(getUniqueReadIssueIds(polluted, dataset)).toHaveLength(25);
    expect(getGlobalProgress(dataset, polluted).read).toBe(25);
  });

  it('transitions block status cleanly through unread -> in-progress -> completed -> skipped', () => {
    const secretWarBlock = getBlockOrThrow('block-secret-war-2004');
    let state = createDefaultProgress(dataset);

    expect(getBlockStatus(secretWarBlock, state)).toBe('unread');
    expect(getBlockProgress(secretWarBlock, state)).toMatchObject({
      blockId: secretWarBlock.id,
      status: 'unread',
      read: 0,
      total: 5,
      percent: 0,
      isSkipped: false,
    });

    state = toggleIssueRead(state, 'secret-war-2004-1');
    expect(getBlockStatus(secretWarBlock, state)).toBe('in-progress');
    expect(getBlockProgress(secretWarBlock, state)).toMatchObject({
      status: 'in-progress',
      read: 1,
      total: 5,
      remaining: 4,
      percent: 20,
    });

    state = markBlockRead(state, secretWarBlock, true);
    expect(getBlockStatus(secretWarBlock, state)).toBe('completed');
    expect(getBlockProgress(secretWarBlock, state)).toMatchObject({
      status: 'completed',
      read: 5,
      total: 5,
      remaining: 0,
      percent: 100,
    });

    state = toggleBlockSkipped(state, secretWarBlock.id);
    expect(getBlockStatus(secretWarBlock, state)).toBe('skipped');
    expect(getBlockProgress(secretWarBlock, state).isSkipped).toBe(true);
    // Skipping preserves underlying read issues non-destructively
    expect(state.readIssueIds).toContain('secret-war-2004-1');
    expect(getGlobalProgress(dataset, state).read).toBe(30);
    expect(getGlobalProgress(dataset, state).skippedBlocks).toBe(1);

    // Unskipping restores completed status without losing progress
    state = toggleBlockSkipped(state, secretWarBlock.id);
    expect(getBlockStatus(secretWarBlock, state)).toBe('completed');
  });

  it('tracks bulk markBlockRead on/off and keeps skipped blocks separate from read counts', () => {
    const sentryBlock = getBlockOrThrow('block-sentry-2000-origins');
    let state = createDefaultProgress(dataset);

    state = toggleBlockSkipped(state, sentryBlock.id);
    expect(getBlockStatus(sentryBlock, state)).toBe('skipped');
    expect(getGlobalProgress(dataset, state).read).toBe(25);
    expect(getGlobalProgress(dataset, state).skippedBlocks).toBe(1);

    const completed = markBlockRead(state, sentryBlock, true);
    expect(getGlobalProgress(dataset, completed).read).toBe(25 + sentryBlock.issueIds.length);
    // Explicit skip remains active until unskipped
    expect(getBlockStatus(sentryBlock, completed)).toBe('skipped');

    const cleared = markBlockRead(completed, sentryBlock, false);
    expect(getGlobalProgress(dataset, cleared).read).toBe(25);
    expect(cleared.skippedBlockIds).toContain(sentryBlock.id);
  });

  it('maintains sum and bound consistency across era, lane, priority, and classification rollups', () => {
    const progress = createDefaultProgress(dataset);
    const global = getGlobalProgress(dataset, progress);

    // Chapters (eras) partition all 81 blocks and 713 canonical issues disjointly
    let eraTotalIssues = 0;
    let eraReadIssues = 0;
    let eraTotalBlocks = 0;
    let eraCompletedBlocks = 0;
    for (const era of dataset.eras) {
      const ep = getEraProgress(era.id, dataset, progress);
      expect(ep.read).toBeGreaterThanOrEqual(0);
      expect(ep.read).toBeLessThanOrEqual(ep.total);
      expect(ep.remaining).toBe(ep.total - ep.read);
      expect(ep.completedBlocks + ep.inProgressBlocks + ep.skippedBlocks + ep.unreadBlocks).toBe(
        ep.totalBlocks,
      );
      eraTotalIssues += ep.total;
      eraReadIssues += ep.read;
      eraTotalBlocks += ep.totalBlocks;
      eraCompletedBlocks += ep.completedBlocks;
    }
    expect(eraTotalIssues).toBe(global.total);
    expect(eraReadIssues).toBe(global.read);
    expect(eraTotalBlocks).toBe(global.totalBlocks);
    expect(eraCompletedBlocks).toBe(global.completedBlocks);

    // Verify exact v2.0.0 Chapter & Act baselines
    expect(getEraProgress('era-03-the-initiative', dataset, progress)).toMatchObject({
      read: 11,
      total: 48,
    });
    expect(getEraProgress('era-04-secret-invasion', dataset, progress)).toMatchObject({
      read: 8,
      total: 34,
    });
    expect(getEraProgress('era-07-heroic-age', dataset, progress)).toMatchObject({
      read: 6,
      total: 113,
    });

    const expectedActs: Record<string, { read: number; total: number }> = {
      'act-1-fractured': { read: 11, total: 153 },
      'act-2-shadows': { read: 8, total: 140 },
      'act-3-new-age': { read: 6, total: 303 },
      'act-4-secret-wars': { read: 0, total: 117 },
    };
    for (const act of dataset.acts ?? []) {
      const actRead = act.eraIds.reduce(
        (sum, eraId) => sum + getEraProgress(eraId, dataset, progress).read,
        0,
      );
      const actTotal = act.eraIds.reduce(
        (sum, eraId) => sum + getEraProgress(eraId, dataset, progress).total,
        0,
      );
      expect({ read: actRead, total: actTotal }, `Act ${act.id} baseline`).toEqual(
        expectedActs[act.id],
      );
    }

    // Priorities partition all 81 blocks and 713 canonical issues disjointly
    const priorities: BlockPriority[] = ['essential', 'recommended', 'optional'];
    let priorityTotalIssues = 0;
    let priorityReadIssues = 0;
    let priorityTotalBlocks = 0;
    for (const priority of priorities) {
      const pp = getPriorityProgress(priority, dataset, progress);
      expect(pp).toEqual(global.byPriority[priority]);
      expect(pp.read).toBeGreaterThanOrEqual(0);
      expect(pp.read).toBeLessThanOrEqual(pp.total);
      expect(pp.completedBlocks + pp.inProgressBlocks + pp.skippedBlocks + pp.unreadBlocks).toBe(
        pp.totalBlocks,
      );
      priorityTotalIssues += pp.total;
      priorityReadIssues += pp.read;
      priorityTotalBlocks += pp.totalBlocks;
    }
    expect(priorityTotalIssues).toBe(global.total);
    expect(priorityReadIssues).toBe(global.read);
    expect(priorityTotalBlocks).toBe(global.totalBlocks);

    // Issue classifications partition all 713 canonical issues disjointly
    const classSummaries = Object.values(global.byClassification);
    expect(classSummaries.reduce((sum, s) => sum + s.total, 0)).toBe(global.total);
    expect(classSummaries.reduce((sum, s) => sum + s.read, 0)).toBe(global.read);

    // Lanes overlap on shared issues, so lane totals exceed global total while staying bounded
    let laneTotalIssues = 0;
    let laneReadIssues = 0;
    let laneTotalBlocks = 0;
    const sharedIssueCount = dataset.issues.filter((issue) => isSharedIssue(issue)).length;
    for (const lane of dataset.lanes) {
      const lp = getLaneProgress(lane.id, dataset, progress);
      expect(lp.read).toBeGreaterThanOrEqual(0);
      expect(lp.read).toBeLessThanOrEqual(lp.total);
      expect(lp.remaining).toBe(lp.total - lp.read);
      expect(lp.completedBlocks + lp.inProgressBlocks + lp.skippedBlocks + lp.unreadBlocks).toBe(
        lp.totalBlocks,
      );
      laneTotalIssues += lp.total;
      laneReadIssues += lp.read;
      laneTotalBlocks += lp.totalBlocks;
    }
    expect(sharedIssueCount).toBeGreaterThan(0);
    expect(laneTotalIssues).toBeGreaterThan(global.total);
    expect(laneTotalBlocks).toBe(global.totalBlocks);
    expect(laneReadIssues).toBeGreaterThanOrEqual(global.read);
  });
});
