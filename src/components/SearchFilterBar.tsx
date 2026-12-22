import { useId, type RefObject } from 'react';
import type {
  BlockPriority,
  Era,
  FilterCriteria,
  FilterResult,
  FilterStatus,
  IssueClassification,
  Lane,
} from '../domain/types';
import { getClassificationLabel } from './labels';

export type SearchScope = 'era' | 'all';

export interface SearchFilterBarProps {
  id: string;
  isOpen: boolean;
  criteria: FilterCriteria;
  searchScope: SearchScope;
  activeEra: Era;
  allEras: readonly Era[];
  sortedLanes: readonly Lane[];
  scopedResult: FilterResult;
  allErasResult: FilterResult;
  hasActiveFilters: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  onChangeCriteria: (patch: Partial<FilterCriteria>) => void;
  onChangeSearchScope: (scope: SearchScope) => void;
  onClearFilters: () => void;
  onJumpToEra: (eraId: string) => void;
  onClose: () => void;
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
 * Rounded Obsidian Search & Filter panel with plain-English labels and instant era-hit chips.
 */
export function SearchFilterBar({
  id,
  isOpen,
  criteria,
  searchScope,
  activeEra,
  allEras,
  sortedLanes,
  scopedResult,
  allErasResult,
  hasActiveFilters,
  inputRef,
  onChangeCriteria,
  onChangeSearchScope,
  onClearFilters,
  onJumpToEra,
  onClose,
}: SearchFilterBarProps) {
  const searchInputId = useId();
  const laneSelectId = useId();
  const statusSelectId = useId();
  const classSelectId = useId();
  const prioritySelectId = useId();

  if (!isOpen) return null;

  const activeResult = searchScope === 'all' ? allErasResult : scopedResult;
  const erasWithMatches = allEras
    .map((era) => ({ era, count: allErasResult.matchingEraCounts[era.id] ?? 0 }))
    .filter((entry) => entry.count > 0);

  return (
    <section
      id={id}
      className="filter-bar no-print"
      role="search"
      aria-label="Search comics"
    >
      <div className="filter-bar__inner">
        <div className="filter-bar__top">
          <div className="filter-bar__search-field">
            <label htmlFor={searchInputId} className="sr-only">
              Search series, issue, or era
            </label>
            <input
              ref={inputRef}
              id={searchInputId}
              type="search"
              className="input"
              placeholder="Search series, issue, or era (e.g. Sentry, Avengers)"
              value={criteria.search ?? ''}
              onChange={(event) => onChangeCriteria({ search: event.target.value })}
            />
          </div>

          <div className="filter-bar__top-controls">
            <div className="segmented" role="group" aria-label="Search scope">
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={searchScope === 'era'}
                onClick={() => onChangeSearchScope('era')}
              >
                This Era
              </button>
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={searchScope === 'all'}
                onClick={() => onChangeSearchScope('all')}
              >
                All {allEras.length}
              </button>
            </div>

            <button
              type="button"
              className="btn btn--ghost btn--icon"
              aria-label="Close search"
              onClick={onClose}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>

        <div className="filter-bar__grid">
          <div className="filter-bar__field">
            <label htmlFor={laneSelectId} className="eyebrow">
              Track
            </label>
            <select
              id={laneSelectId}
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
            <label htmlFor={statusSelectId} className="eyebrow">
              Status
            </label>
            <select
              id={statusSelectId}
              className="select"
              value={criteria.status ?? 'all'}
              onChange={(event) =>
                onChangeCriteria({ status: event.target.value as FilterStatus })
              }
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-bar__field">
            <label htmlFor={classSelectId} className="eyebrow">
              Type
            </label>
            <select
              id={classSelectId}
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
            <label htmlFor={prioritySelectId} className="eyebrow">
              Priority
            </label>
            <select
              id={prioritySelectId}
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
              onClick={() =>
                onChangeCriteria({ fineCrossoverOnly: !criteria.fineCrossoverOnly })
              }
            >
              Crossovers only
            </button>
          </div>

          <div className="filter-bar__summary">
            <span className="meta-text font-mono tabular-nums" role="status" aria-live="polite">
              {activeResult.totalMatchingBlocks} block
              {activeResult.totalMatchingBlocks === 1 ? '' : 's'} ·{' '}
              {activeResult.totalMatchingIssues} issue
              {activeResult.totalMatchingIssues === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              className="btn btn--outline btn--compact"
              disabled={!hasActiveFilters}
              onClick={onClearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {hasActiveFilters && erasWithMatches.length > 0 && (
          <div className="filter-bar__era-hits" aria-label="Matches by era">
            <span className="eyebrow">Jump to matches</span>
            <div className="filter-bar__era-chips">
              {erasWithMatches.map(({ era, count }) => (
                <button
                  key={era.id}
                  type="button"
                  className={
                    era.id === activeEra.id
                      ? 'chip chip--interactive chip--active'
                      : 'chip chip--interactive'
                  }
                  onClick={() => onJumpToEra(era.id)}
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
    </section>
  );
}
