/**
 * Deduplicated canonical-issue progress calculators and immutable progress updaters.
 * Shared cross-lane issues count at most once per scope and exactly once globally.
 */

import type {
  BlockPriority,
  BlockProgress,
  BlockStatus,
  ChronologyDataset,
  EraProgress,
  GlobalProgress,
  Issue,
  IssueClassification,
  LaneProgress,
  PriorityProgress,
  ProgressSummary,
  ReadingBlock,
  UserProgress,
} from './types';

const ALL_CLASSIFICATIONS: readonly IssueClassification[] = [
  'core',
  'essential-precursor',
  'volume-completion',
  'necessary-tie-in',
  'optional',
];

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

function summarizeIssues(
  issueIds: Iterable<string>,
  readSet: ReadonlySet<string>,
): ProgressSummary {
  const uniqueIds = uniqueOrdered(issueIds);
  const total = uniqueIds.length;
  let read = 0;
  for (const id of uniqueIds) {
    if (readSet.has(id)) {
      read += 1;
    }
  }
  const remaining = total - read;
  const ratio = total === 0 ? 0 : read / total;
  const percent = total === 0 ? 0 : Math.round(ratio * 100);
  return { total, read, remaining, percent, ratio };
}

function countBlockStatuses(
  blocks: readonly ReadingBlock[],
  progress: UserProgress,
): {
  totalBlocks: number;
  completedBlocks: number;
  inProgressBlocks: number;
  skippedBlocks: number;
  unreadBlocks: number;
} {
  let completedBlocks = 0;
  let inProgressBlocks = 0;
  let skippedBlocks = 0;
  let unreadBlocks = 0;

  for (const block of blocks) {
    const status = getBlockStatus(block, progress);
    switch (status) {
      case 'completed':
        completedBlocks += 1;
        break;
      case 'in-progress':
        inProgressBlocks += 1;
        break;
      case 'skipped':
        skippedBlocks += 1;
        break;
      case 'unread':
        unreadBlocks += 1;
        break;
    }
  }

  return {
    totalBlocks: blocks.length,
    completedBlocks,
    inProgressBlocks,
    skippedBlocks,
    unreadBlocks,
  };
}

/**
 * Returns deduplicated read issue IDs. When dataset is provided, restricts strictly
 * to canonical issue IDs present in dataset.issues so unknown/stale IDs never inflate counts.
 */
export function getUniqueReadIssueIds(
  progress: UserProgress,
  dataset?: ChronologyDataset,
): string[] {
  const knownIds = dataset ? new Set(dataset.issues.map((issue) => issue.id)) : null;
  const seen = new Set<string>();
  const result: string[] = [];

  for (const id of progress.readIssueIds) {
    if (seen.has(id)) continue;
    if (knownIds && !knownIds.has(id)) continue;
    seen.add(id);
    result.push(id);
  }

  return result;
}

/**
 * Returns true when a canonical issue participates in more than one reading lane.
 */
export function isSharedIssue(issue: Issue): boolean {
  return new Set(issue.laneIds).size > 1;
}

/**
 * Computes the reading status of a block without double-counting duplicate issue references.
 * Explicit skip takes precedence while preserving underlying read issue IDs.
 */
export function getBlockStatus(block: ReadingBlock, progress: UserProgress): BlockStatus {
  if (progress.skippedBlockIds.includes(block.id)) {
    return 'skipped';
  }

  const readSet = new Set(progress.readIssueIds);
  const uniqueBlockIssues = uniqueOrdered(block.issueIds);
  if (uniqueBlockIssues.length === 0) {
    return 'unread';
  }

  let readCount = 0;
  for (const issueId of uniqueBlockIssues) {
    if (readSet.has(issueId)) {
      readCount += 1;
    }
  }

  if (readCount === 0) {
    return 'unread';
  }
  if (readCount === uniqueBlockIssues.length) {
    return 'completed';
  }
  return 'in-progress';
}

/**
 * Computes deduplicated issue progress and status for a single reading block.
 */
export function getBlockProgress(block: ReadingBlock, progress: UserProgress): BlockProgress {
  const readSet = new Set(progress.readIssueIds);
  const summary = summarizeIssues(block.issueIds, readSet);
  const isSkipped = progress.skippedBlockIds.includes(block.id);
  const status = getBlockStatus(block, progress);

  return {
    blockId: block.id,
    status,
    isSkipped,
    ...summary,
  };
}

/**
 * Computes deduplicated issue and block progress across an entire era.
 */
export function getEraProgress(
  eraId: string,
  dataset: ChronologyDataset,
  progress: UserProgress,
): EraProgress {
  const readSet = new Set(getUniqueReadIssueIds(progress, dataset));
  const eraBlocks = dataset.blocks.filter((block) => block.eraId === eraId);
  const knownIssueIds = new Set(dataset.issues.map((issue) => issue.id));

  const issueIds: string[] = [];
  for (const block of eraBlocks) {
    for (const issueId of block.issueIds) {
      if (knownIssueIds.has(issueId)) {
        issueIds.push(issueId);
      }
    }
  }

  return {
    eraId,
    ...summarizeIssues(issueIds, readSet),
    ...countBlockStatuses(eraBlocks, progress),
  };
}

/**
 * Computes deduplicated issue and block progress for a reading lane.
 * Includes canonical issues tagged with laneId as well as issues owned by lane blocks.
 */
export function getLaneProgress(
  laneId: string,
  dataset: ChronologyDataset,
  progress: UserProgress,
): LaneProgress {
  const readSet = new Set(getUniqueReadIssueIds(progress, dataset));
  const laneBlocks = dataset.blocks.filter((block) => block.laneId === laneId);
  const knownIssueIds = new Set(dataset.issues.map((issue) => issue.id));

  const issueIds: string[] = [];
  for (const issue of dataset.issues) {
    if (issue.laneIds.includes(laneId)) {
      issueIds.push(issue.id);
    }
  }
  for (const block of laneBlocks) {
    for (const issueId of block.issueIds) {
      if (knownIssueIds.has(issueId)) {
        issueIds.push(issueId);
      }
    }
  }

  return {
    laneId,
    ...summarizeIssues(issueIds, readSet),
    ...countBlockStatuses(laneBlocks, progress),
  };
}

/**
 * Computes deduplicated issue and block progress for a priority tier.
 */
export function getPriorityProgress(
  priority: BlockPriority,
  dataset: ChronologyDataset,
  progress: UserProgress,
): PriorityProgress {
  const readSet = new Set(getUniqueReadIssueIds(progress, dataset));
  const priorityBlocks = dataset.blocks.filter((block) => block.priority === priority);
  const knownIssueIds = new Set(dataset.issues.map((issue) => issue.id));

  const issueIds: string[] = [];
  for (const block of priorityBlocks) {
    for (const issueId of block.issueIds) {
      if (knownIssueIds.has(issueId)) {
        issueIds.push(issueId);
      }
    }
  }

  return {
    priority,
    ...summarizeIssues(issueIds, readSet),
    ...countBlockStatuses(priorityBlocks, progress),
  };
}

/**
 * Computes deduplicated global reading progress strictly over unique canonical issues.
 */
export function getGlobalProgress(
  dataset: ChronologyDataset,
  progress: UserProgress,
): GlobalProgress {
  const readSet = new Set(getUniqueReadIssueIds(progress, dataset));
  const globalSummary = summarizeIssues(
    dataset.issues.map((issue) => issue.id),
    readSet,
  );

  const byPriority: Record<BlockPriority, PriorityProgress> = {
    essential: getPriorityProgress('essential', dataset, progress),
    recommended: getPriorityProgress('recommended', dataset, progress),
    optional: getPriorityProgress('optional', dataset, progress),
  };

  const byClassification: Record<IssueClassification, ProgressSummary> = {
    core: summarizeIssues([], readSet),
    'essential-precursor': summarizeIssues([], readSet),
    'volume-completion': summarizeIssues([], readSet),
    'necessary-tie-in': summarizeIssues([], readSet),
    optional: summarizeIssues([], readSet),
  };

  for (const classification of ALL_CLASSIFICATIONS) {
    const matchingIssueIds = dataset.issues
      .filter((issue) => issue.classification === classification)
      .map((issue) => issue.id);
    byClassification[classification] = summarizeIssues(matchingIssueIds, readSet);
  }

  return {
    ...globalSummary,
    ...countBlockStatuses(dataset.blocks, progress),
    byPriority,
    byClassification,
    preservedUnknownCount: uniqueOrdered(progress.preservedUnknownIds).length,
  };
}

/**
 * Toggles read state for a single canonical issue ID without mutating input state.
 */
export function toggleIssueRead(progress: UserProgress, issueId: string): UserProgress {
  const current = uniqueOrdered(progress.readIssueIds);
  const exists = current.includes(issueId);
  const nextReadIssueIds = exists
    ? current.filter((id) => id !== issueId)
    : [...current, issueId];

  return {
    ...progress,
    readIssueIds: nextReadIssueIds,
    skippedBlockIds: uniqueOrdered(progress.skippedBlockIds),
    preservedUnknownIds: uniqueOrdered(progress.preservedUnknownIds),
  };
}

/**
 * Marks all unique issues in a block as read (default) or unread without mutating input state.
 */
export function markBlockRead(
  progress: UserProgress,
  block: ReadingBlock,
  read = true,
): UserProgress {
  const blockIssueSet = new Set(block.issueIds);
  const current = uniqueOrdered(progress.readIssueIds);

  const nextReadIssueIds = read
    ? uniqueOrdered([...current, ...block.issueIds])
    : current.filter((id) => !blockIssueSet.has(id));

  return {
    ...progress,
    readIssueIds: nextReadIssueIds,
    skippedBlockIds: uniqueOrdered(progress.skippedBlockIds),
    preservedUnknownIds: uniqueOrdered(progress.preservedUnknownIds),
  };
}

/**
 * Toggles whether a block is marked skipped. Preserves underlying readIssueIds non-destructively.
 */
export function toggleBlockSkipped(progress: UserProgress, blockId: string): UserProgress {
  const currentSkipped = uniqueOrdered(progress.skippedBlockIds);
  const exists = currentSkipped.includes(blockId);
  const nextSkippedBlockIds = exists
    ? currentSkipped.filter((id) => id !== blockId)
    : [...currentSkipped, blockId];

  return {
    ...progress,
    readIssueIds: uniqueOrdered(progress.readIssueIds),
    skippedBlockIds: nextSkippedBlockIds,
    preservedUnknownIds: uniqueOrdered(progress.preservedUnknownIds),
  };
}
