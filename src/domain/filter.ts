/**
 * Pure multi-facet filtering and tokenized search across eras, lanes, blocks, series, and issues.
 */

import { getBlockStatus, isSharedIssue } from './progress';
import type {
  ChronologyDataset,
  Era,
  FilterCriteria,
  FilterResult,
  FineOrderGroup,
  Issue,
  Lane,
  ReadingBlock,
  Series,
  UserProgress,
} from './types';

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

function tokenizeQuery(search: string | undefined): string[] {
  if (!search) return [];
  return search
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

function matchesAllTokens(haystack: string, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true;
  return tokens.every((token) => haystack.includes(token));
}

function buildBlockContextText(
  block: ReadingBlock,
  era: Era | undefined,
  lane: Lane | undefined,
  seriesById: ReadonlyMap<string, Series>,
  fineGroupById: ReadonlyMap<string, FineOrderGroup>,
): string {
  const parts: string[] = [block.title, block.displayRange, block.rationale];

  if (era) {
    parts.push(era.code, era.title, era.shortTitle, era.periodLabel);
  }
  if (lane) {
    parts.push(lane.title, lane.shortTitle);
  }
  for (const seriesId of block.seriesIds) {
    const series = seriesById.get(seriesId);
    if (series) {
      parts.push(series.title, series.volumeLabel, ...series.primaryCreators);
    }
  }
  if (block.sharedLaneRefs) {
    for (const ref of block.sharedLaneRefs) {
      parts.push(ref.label);
    }
  }
  for (const groupId of block.fineOrderGroupIds) {
    const group = fineGroupById.get(groupId);
    if (group) {
      parts.push(group.title);
    }
  }

  return parts.join(' ').toLowerCase();
}

function buildIssueText(issue: Issue, series: Series | undefined): string {
  const parts: string[] = [
    issue.displayLabel,
    issue.seriesTitle,
    issue.issueNumber,
    ...issue.creators,
  ];
  if (issue.subtitle) {
    parts.push(issue.subtitle);
  }
  if (issue.note) {
    parts.push(issue.note);
  }
  if (series) {
    parts.push(series.title, series.volumeLabel);
  }
  return parts.join(' ').toLowerCase();
}

/**
 * Applies search text and multi-facet criteria against the dataset and current user progress.
 * Returns matching block IDs, deduplicated issue IDs, per-block matching issue IDs, and era counts.
 */
export function applyFilters(
  dataset: ChronologyDataset,
  progress: UserProgress,
  criteria: FilterCriteria,
): FilterResult {
  const eraById = new Map(dataset.eras.map((era) => [era.id, era]));
  const laneById = new Map(dataset.lanes.map((lane) => [lane.id, lane]));
  const seriesById = new Map(dataset.series.map((series) => [series.id, series]));
  const issueById = new Map(dataset.issues.map((issue) => [issue.id, issue]));
  const fineGroupById = new Map(dataset.fineOrderGroups.map((group) => [group.id, group]));

  const fineOrderIssueIds = new Set<string>();
  for (const group of dataset.fineOrderGroups) {
    for (const step of group.steps) {
      fineOrderIssueIds.add(step.issueId);
    }
  }

  const matchingEraCounts: Record<string, number> = {};
  for (const era of dataset.eras) {
    matchingEraCounts[era.id] = 0;
  }

  const tokens = tokenizeQuery(criteria.search);
  const eraFilter = criteria.eraId && criteria.eraId !== 'all' ? criteria.eraId : null;
  const laneFilter = criteria.laneId && criteria.laneId !== 'all' ? criteria.laneId : null;
  const statusFilter = criteria.status && criteria.status !== 'all' ? criteria.status : null;
  const classFilter =
    criteria.editorialClassification && criteria.editorialClassification !== 'all'
      ? criteria.editorialClassification
      : null;
  const priorityFilter = criteria.priority && criteria.priority !== 'all' ? criteria.priority : null;
  const sharedOnly = criteria.sharedOnly === true;
  const fineCrossoverOnly = criteria.fineCrossoverOnly === true;

  const matchingBlockIds: string[] = [];
  const matchingBlockIssueIds: Record<string, string[]> = {};
  const allMatchingIssueIds: string[] = [];

  for (const block of dataset.blocks) {
    if (eraFilter !== null && block.eraId !== eraFilter) {
      continue;
    }

    if (laneFilter !== null) {
      const matchesLane =
        block.laneId === laneFilter ||
        block.secondaryLaneIds.includes(laneFilter) ||
        (block.sharedLaneRefs?.some((ref) => ref.laneId === laneFilter) ?? false);
      if (!matchesLane) {
        continue;
      }
    }

    if (statusFilter !== null && getBlockStatus(block, progress) !== statusFilter) {
      continue;
    }

    if (priorityFilter !== null && block.priority !== priorityFilter) {
      continue;
    }

    const blockIssues = block.issueIds
      .map((issueId) => issueById.get(issueId))
      .filter((issue): issue is Issue => issue !== undefined);

    const blockHasSharedRef =
      block.sharedLaneRefs !== undefined && block.sharedLaneRefs.length > 0;
    if (sharedOnly) {
      const hasShared = blockHasSharedRef || blockIssues.some((issue) => isSharedIssue(issue));
      if (!hasShared) {
        continue;
      }
    }

    if (fineCrossoverOnly) {
      const hasFineGroup =
        block.fineOrderGroupIds.length > 0 ||
        blockIssues.some((issue) => fineOrderIssueIds.has(issue.id));
      if (!hasFineGroup) {
        continue;
      }
    }

    if (classFilter !== null) {
      const blockMatchesClass = block.editorialClassification === classFilter;
      const anyIssueMatchesClass = blockIssues.some(
        (issue) => issue.classification === classFilter,
      );
      if (!blockMatchesClass && !anyIssueMatchesClass) {
        continue;
      }
    }

    const era = eraById.get(block.eraId);
    const lane = laneById.get(block.laneId);
    const blockContextText = buildBlockContextText(block, era, lane, seriesById, fineGroupById);
    const combinedIssueText = blockIssues
      .map((issue) => buildIssueText(issue, seriesById.get(issue.seriesId)))
      .join(' ');
    const fullBlockText = `${blockContextText} ${combinedIssueText}`;

    if (tokens.length > 0 && !matchesAllTokens(fullBlockText, tokens)) {
      continue;
    }

    // Determine matching issues inside the accepted block.
    const blockLevelSearchHit =
      tokens.length === 0 || matchesAllTokens(blockContextText, tokens);
    const blockLevelClassHit =
      classFilter === null || block.editorialClassification === classFilter;

    let selectedIssues = blockIssues;

    const sharedRefIssueIds = new Set(
      (block.sharedLaneRefs ?? []).map((ref) => ref.issueId),
    );
    if (sharedOnly) {
      selectedIssues = selectedIssues.filter(
        (issue) => isSharedIssue(issue) || sharedRefIssueIds.has(issue.id),
      );
    }
    if (fineCrossoverOnly && block.fineOrderGroupIds.length === 0) {
      selectedIssues = selectedIssues.filter((issue) => fineOrderIssueIds.has(issue.id));
    }
    if (!blockLevelClassHit && classFilter !== null) {
      selectedIssues = selectedIssues.filter((issue) => issue.classification === classFilter);
    }
    if (!blockLevelSearchHit) {
      const specificIssueHits = selectedIssues.filter((issue) =>
        matchesAllTokens(
          `${blockContextText} ${buildIssueText(issue, seriesById.get(issue.seriesId))}`,
          tokens,
        ),
      );
      if (specificIssueHits.length > 0) {
        selectedIssues = specificIssueHits;
      }
    }

    const selectedIssueIds = uniqueOrdered(selectedIssues.map((issue) => issue.id));
    matchingBlockIds.push(block.id);
    matchingBlockIssueIds[block.id] = selectedIssueIds;
    allMatchingIssueIds.push(...selectedIssueIds);
    matchingEraCounts[block.eraId] = (matchingEraCounts[block.eraId] ?? 0) + 1;
  }

  const dedupedIssueIds = uniqueOrdered(allMatchingIssueIds);

  return {
    matchingBlockIds,
    matchingIssueIds: dedupedIssueIds,
    matchingEraCounts,
    matchingBlockIssueIds,
    totalMatchingBlocks: matchingBlockIds.length,
    totalMatchingIssues: dedupedIssueIds.length,
  };
}
