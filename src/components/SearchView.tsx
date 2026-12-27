import { useId } from 'react';
import type {
  BlockPriority,
  BlockProgress,
  Era,
  FilterCriteria,
  FilterResult,
  FilterStatus,
  Issue,
  IssueClassification,
  Lane,
  ReadingBlock,
} from '../domain/types';
import { ComicCoverCard } from './ComicCoverCard';
import { getClassificationLabel } from './labels';

export interface SearchViewProps {
  criteria: FilterCriteria;
  allEras: readonly Era[];
  sortedLanes: readonly Lane[];
  blockById: ReadonlyMap<string, ReadingBlock>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  laneById: ReadonlyMap<string, Lane>;
  issueById: ReadonlyMap<string, Issue>;
  filterResult: FilterResult;
  hasActiveFilters: boolean;
  onChangeCriteria: (patch: Partial<FilterCriteria>) => void;
  onClearFilters: () => void;
  onOpenVolume: (blockId: string) => void;
  onJumpToChapter: (eraId: string) => void;
}

const STATUS_OPTIONS: readonly { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'Any status' },
  { value: 'unread', label: 'Unread' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'skipped', label: 'Skipped' },
];

const CLASSIFICATION_OPTIONS: readonly (IssueClassification | 'all')[] = [
  'all',
  'core',
  'essential-precursor',
  'volume-completion',
  'necessary-tie-in',
  'optional',
];

const PRIORITY_OPTIONS: readonly { value: BlockPriority | 'all'; label: string }[] = [
  { value: 'all', label: 'Any priority' },
  { value: 'essential', label: 'Essential' },
  { value: 'recommended', label: 'Recommended' },
  { value: 'optional', label: 'Optional' },
];

/**
 * Dedicated full-guide Search mode returning clickable 2:3 ComicCoverCard results
 * across all 16 chapters with instant facets and chapter jump chips.
 */
export function SearchView({
  criteria,
  allEras,
  sortedLanes,
  blockById,
  blockProgressById,
  laneById,
  issueById,
  filterResult,
  hasActiveFilters,
  onChangeCriteria,
  onClearFilters,
  onOpenVolume,
  onJumpToChapter,
}: SearchViewProps) {
  const inputId = useId();
  const laneId = useId();
  const statusId = useId();
  const classId = useId();
  const priorityId = useId();

  const matchingBlocks = filterResult.matchingBlockIds
    .map((id) => blockById.get(id))
    .filter((b): b is ReadingBlock => b !== undefined);

  const chapterHits = allEras
    .map((era) => ({ era, count: filterResult.matchingEraCounts[era.id] ?? 0 }))
    .filter((entry) => entry.count > 0);

  return (
    <section className="search-view no-print" aria-labelledby="search-view-heading">
      <div className="search-view__panel">
        <div className="search-view__header">
          <h2 id="search-view-heading" className="search-view__title">
            Search the Saga
          </h2>
          <span className="font-mono tabular-nums meta-text" role="status" aria-live="polite">
            {filterResult.totalMatchingBlocks} volumes · {filterResult.totalMatchingIssues} issues
          </span>
        </div>

        <label htmlFor={inputId} className="sr-only">
          Search series, issue, or chapter
        </label>
        <input
          id={inputId}
          type="search"
          className="input search-view__input"
          placeholder="Search series, issue, creator, or chapter (e.g. Sentry, Avengers)"
          value={criteria.search ?? ''}
          onChange={(event) => onChangeCriteria({ search: event.target.value })}
        />

        <div className="filter-bar__grid">
          <div className="filter-bar__field">
            <label htmlFor={laneId} className="eyebrow">
              Track
            </label>
            <select
              id={laneId}
              className="select"
              value={criteria.laneId ?? 'all'}
              onChange={(event) => onChangeCriteria({ laneId: event.target.value })}
            >
              <option value="all">All tracks</option>
              {sortedLanes.map((lane) => (
                <option key={lane.id} value={lane.id}>
                  {lane.title}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-bar__field">
            <label htmlFor={statusId} className="eyebrow">
              Status
            </label>
            <select
              id={statusId}
              className="select"
              value={criteria.status ?? 'all'}
              onChange={(event) => onChangeCriteria({ status: event.target.value as FilterStatus })}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-bar__field">
            <label htmlFor={classId} className="eyebrow">
              Type
            </label>
            <select
              id={classId}
              className="select"
              value={criteria.editorialClassification ?? 'all'}
              onChange={(event) =>
                onChangeCriteria({
                  editorialClassification: event.target.value as IssueClassification | 'all',
                })
              }
            >
              {CLASSIFICATION_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls === 'all' ? 'All types' : getClassificationLabel(cls)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-bar__field">
            <label htmlFor={priorityId} className="eyebrow">
              Priority
            </label>
            <select
              id={priorityId}
              className="select"
              value={criteria.priority ?? 'all'}
              onChange={(event) =>
                onChangeCriteria({ priority: event.target.value as BlockPriority | 'all' })
              }
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="filter-bar__footer">
          <div className="filter-bar__flags">
            <button
              type="button"
              className={
                criteria.sharedOnly ? 'chip chip--interactive chip--active' : 'chip chip--interactive'
              }
              aria-pressed={Boolean(criteria.sharedOnly)}
              onClick={() => onChangeCriteria({ sharedOnly: !criteria.sharedOnly })}
            >
              Shared issues
            </button>
            <button
              type="button"
              className={
                criteria.fineCrossoverOnly
                  ? 'chip chip--interactive chip--active'
                  : 'chip chip--interactive'
              }
              aria-pressed={Boolean(criteria.fineCrossoverOnly)}
              onClick={() => onChangeCriteria({ fineCrossoverOnly: !criteria.fineCrossoverOnly })}
            >
              Crossovers only
            </button>
          </div>

          <button
            type="button"
            className="btn btn--outline btn--compact"
            disabled={!hasActiveFilters}
            onClick={onClearFilters}
          >
            Clear Filters
          </button>
        </div>

        {hasActiveFilters && chapterHits.length > 0 && (
          <div className="filter-bar__era-hits">
            <span className="eyebrow">Jump to chapter</span>
            <div className="filter-bar__era-chips">
              {chapterHits.map(({ era, count }) => (
                <button
                  key={era.id}
                  type="button"
                  className="chip chip--interactive"
                  onClick={() => onJumpToChapter(era.id)}
                >
                  <span className="font-mono">{era.code}</span>
                  <span>{era.shortTitle}</span>
                  <span className="font-mono tabular-nums">({count})</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="search-view__results">
        <h3 className="search-view__results-heading">
          {hasActiveFilters
            ? `Matching Volumes (${matchingBlocks.length})`
            : `All Volumes (${matchingBlocks.length})`}
        </h3>

        {matchingBlocks.length === 0 ? (
          <div className="empty-state" role="status">
            <p>No comic volumes match your search or filters.</p>
            <button type="button" className="btn btn--primary btn--compact" onClick={onClearFilters}>
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="cover-grid">
            {matchingBlocks.map((block) => {
              const lane = laneById.get(block.laneId);
              const progress = blockProgressById.get(block.id);
              if (!lane || !progress) return null;

              const ownedSet = new Set(block.issueIds);
              const hasOwnedSharedRefs = Boolean(
                block.sharedLaneRefs?.some((ref) => ownedSet.has(ref.issueId)),
              );
              const firstIssue = issueById.get(block.issueIds[0] ?? '');

              return (
                <ComicCoverCard
                  key={block.id}
                  block={block}
                  lane={lane}
                  progress={progress}
                  firstIssue={firstIssue}
                  hasOwnedSharedRefs={hasOwnedSharedRefs}
                  headingLevel={4}
                  onOpenVolume={onOpenVolume}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
