import { useMemo } from 'react';
import type {
  BlockNeighbors,
  BlockProgress,
  Convergence,
  Era,
  EraProgress,
  FineOrderGroup,
  Issue,
  Lane,
  LinearOrderResult,
  ReadingBlock,
} from '../domain/types';
import { BlockCard } from './BlockCard';
import { ConvergenceBanner } from './ConvergenceBanner';
import { ConvergenceIcon } from './ConvergenceIcon';
import { getLaneCssKey } from './labels';

export type BoardViewMode = 'swimlanes' | 'linear';
export type LinearOrderScope = 'era' | 'all';

export interface SwimlaneBoardProps {
  era: Era;
  eraProgress: EraProgress;
  blocksInEra: readonly ReadingBlock[];
  allBlocks: readonly ReadingBlock[];
  convergences: readonly Convergence[];
  fineOrderGroups: readonly FineOrderGroup[];
  allFineOrderGroups: readonly FineOrderGroup[];
  sortedLanes: readonly Lane[];
  linearOrder: LinearOrderResult;
  viewMode: BoardViewMode;
  linearScope: LinearOrderScope;
  mobileLaneFilter: string;
  highlightedBlockId: string | null;
  hasActiveFilters: boolean;
  filteredBlockIdSet: ReadonlySet<string> | null;
  allErasMatchingCount: number;
  readIssueSet: ReadonlySet<string>;
  laneById: ReadonlyMap<string, Lane>;
  eraById: ReadonlyMap<string, Era>;
  issueById: ReadonlyMap<string, Issue>;
  blockById: ReadonlyMap<string, ReadingBlock>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  neighborsByBlockId: ReadonlyMap<string, BlockNeighbors>;
  scopedEraIdSet: ReadonlySet<string>;
  onChangeViewMode: (mode: BoardViewMode) => void;
  onChangeLinearScope: (scope: LinearOrderScope) => void;
  onChangeMobileLaneFilter: (laneId: string) => void;
  onClearFilters: () => void;
  onSwitchSearchToAllEras: () => void;
  onToggleIssue: (issueId: string) => void;
  onSetBlockRead: (block: ReadingBlock, read: boolean) => void;
  onToggleSkip: (block: ReadingBlock) => void;
  onOpenFineOrder: (groupId: string) => void;
  onJumpToBlock: (blockId: string, eraId: string) => void;
}

function getShortGroupTitle(title: string): string {
  const dashIndex = title.indexOf('—');
  return dashIndex > 0 ? title.slice(0, dashIndex).trim() : title;
}

/**
 * Level 2 Parallel Swimlanes & Recommended Linear Order Board:
 * - Desktop (>= 1024px): 3-column aligned grid with Convergence Bridge spans.
 * - Mobile (< 1024px): lane filter tabs, mobile crossover launcher strip, and stacked blocks.
 * - Linear mode: derived from computeRecommendedLinearOrder DAG sort (era or all 12 eras).
 */
export function SwimlaneBoard({
  era,
  eraProgress,
  blocksInEra,
  convergences,
  fineOrderGroups,
  allFineOrderGroups,
  sortedLanes,
  linearOrder,
  viewMode,
  linearScope,
  mobileLaneFilter,
  highlightedBlockId,
  hasActiveFilters,
  filteredBlockIdSet,
  allErasMatchingCount,
  readIssueSet,
  laneById,
  eraById,
  issueById,
  blockById,
  blockProgressById,
  fineOrderGroupById,
  homeBlockByIssueId,
  neighborsByBlockId,
  scopedEraIdSet,
  onChangeViewMode,
  onChangeLinearScope,
  onChangeMobileLaneFilter,
  onClearFilters,
  onSwitchSearchToAllEras,
  onToggleIssue,
  onSetBlockRead,
  onToggleSkip,
  onOpenFineOrder,
  onJumpToBlock,
}: SwimlaneBoardProps) {
  const eraHeadingId = `era-heading-${era.id}`;

  const visibleBlocksInEra = useMemo(() => {
    if (!filteredBlockIdSet) return blocksInEra;
    return blocksInEra.filter((block) => filteredBlockIdSet.has(block.id));
  }, [blocksInEra, filteredBlockIdSet]);

  // Group blocks by primary lane preserving chronological orderIndex
  const laneColumns = useMemo(() => {
    return sortedLanes.map((lane) => {
      const blocks = visibleBlocksInEra
        .filter((b) => b.laneId === lane.id)
        .sort((a, b) => a.orderIndex - b.orderIndex || a.id.localeCompare(b.id));

      const uniqueIssues = new Set<string>();
      for (const b of blocks) {
        for (const issueId of b.issueIds) {
          uniqueIssues.add(issueId);
        }
      }
      let readCount = 0;
      for (const issueId of uniqueIssues) {
        if (readIssueSet.has(issueId)) {
          readCount += 1;
        }
      }

      return {
        lane,
        blocks,
        read: readCount,
        total: uniqueIssues.size,
      };
    });
  }, [readIssueSet, sortedLanes, visibleBlocksInEra]);

  // Recommended DAG linear order (current era or full 12-era saga)
  const linearBlocks = useMemo(() => {
    const base =
      linearScope === 'all'
        ? linearOrder.orderedBlocks
        : linearOrder.orderedBlocks.filter((b) => b.eraId === era.id);
    if (!filteredBlockIdSet) return base;
    return base.filter((b) => filteredBlockIdSet.has(b.id));
  }, [era.id, filteredBlockIdSet, linearOrder.orderedBlocks, linearScope]);

  const sortedAllCrossovers = useMemo(() => {
    return [...allFineOrderGroups].sort((a, b) => {
      if (a.required !== b.required) return a.required ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
  }, [allFineOrderGroups]);

  const visibleColumns = useMemo(() => {
    if (mobileLaneFilter === 'all') return laneColumns;
    return laneColumns.filter((col) => col.lane.id === mobileLaneFilter);
  }, [laneColumns, mobileLaneFilter]);

  const eraFillClass =
    eraProgress.percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--progress';

  const renderCard = (block: ReadingBlock) => {
    const lane = laneById.get(block.laneId);
    const bp = blockProgressById.get(block.id);
    const neighbors = neighborsByBlockId.get(block.id) ?? {
      prerequisites: [],
      dependents: [],
      prerequisiteBlockIds: [],
      dependentBlockIds: [],
    };
    if (!lane || !bp) return null;

    const issues = block.issueIds
      .map((id) => issueById.get(id))
      .filter((issue): issue is Issue => issue !== undefined);
    const linkedFineGroups = block.fineOrderGroupIds
      .map((id) => fineOrderGroupById.get(id))
      .filter((g): g is FineOrderGroup => g !== undefined);

    return (
      <BlockCard
        key={block.id}
        block={block}
        lane={lane}
        progress={bp}
        issues={issues}
        fineOrderGroups={linkedFineGroups}
        neighbors={neighbors}
        readIssueSet={readIssueSet}
        laneById={laneById}
        issueById={issueById}
        blockById={blockById}
        eraById={eraById}
        homeBlockByIssueId={homeBlockByIssueId}
        scopedEraIdSet={scopedEraIdSet}
        isHighlighted={highlightedBlockId === block.id}
        onToggleIssue={onToggleIssue}
        onSetBlockRead={onSetBlockRead}
        onToggleSkip={onToggleSkip}
        onOpenFineOrder={onOpenFineOrder}
        onJumpToBlock={onJumpToBlock}
      />
    );
  };

  const hasZeroEraMatches =
    viewMode === 'swimlanes' ? hasActiveFilters && visibleBlocksInEra.length === 0 : false;
  const hasZeroLinearMatches =
    viewMode === 'linear' ? hasActiveFilters && linearBlocks.length === 0 : false;

  return (
    <section className="era-section no-print" aria-labelledby={eraHeadingId}>
      <header className="era-header">
        <div className="era-header__top">
          <div>
            <div className="era-header__eyebrow">
              <span className="eyebrow">
                Era {era.code} · {era.periodLabel}
              </span>
              {era.isActiveFocus && (
                <span className="badge badge--state-progress">Active Focus</span>
              )}
              {fineOrderGroups.length > 0 && (
                <span className="badge badge--class">
                  <ConvergenceIcon size={12} />
                  <span>Fine Crossover Available</span>
                </span>
              )}
            </div>
            <h2 id={eraHeadingId} tabIndex={-1} className="era-header__title era-section__header">
              {era.title}
            </h2>
            <p className="era-header__summary">{era.summary}</p>
          </div>

          <div className="era-header__metrics">
            <div className="progress">
              <div
                className="progress__track"
                role="progressbar"
                aria-label={`Reading progress for Era ${era.code} ${era.title}`}
                aria-valuenow={eraProgress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={eraFillClass} style={{ width: `${eraProgress.percent}%` }} />
              </div>
              <span className="progress__label">
                {eraProgress.read} / {eraProgress.total} unique
              </span>
            </div>
            <span className="meta-text tabular-nums">
              {eraProgress.completedBlocks} of {eraProgress.totalBlocks} blocks completed
            </span>
          </div>
        </div>

        <div className="era-toolbar">
          <div className="segmented view-toggle" role="group" aria-label="Reading board layout">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={viewMode === 'swimlanes'}
              onClick={() => onChangeViewMode('swimlanes')}
            >
              Parallel Lanes
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={viewMode === 'linear'}
              onClick={() => onChangeViewMode('linear')}
            >
              Recommended Linear
            </button>
          </div>

          <div className="era-toolbar__crossovers">
            {fineOrderGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={
                  group.required ? 'btn btn--primary btn--compact' : 'btn btn--secondary btn--compact'
                }
                onClick={() => onOpenFineOrder(group.id)}
              >
                <ConvergenceIcon size={14} />
                <span>
                  {fineOrderGroups.length === 1
                    ? 'Open Crossover Order'
                    : `${getShortGroupTitle(group.title)}${group.required ? '' : ' (Opt)'}`}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Mobile-only quick access strip for all 8 fine crossover orders */}
        <div className="mobile-crossovers snap-rail" role="group" aria-label="All fine crossover orders">
          {sortedAllCrossovers.map((group) => (
            <button
              key={group.id}
              type="button"
              className="chip chip--interactive"
              onClick={() => onOpenFineOrder(group.id)}
            >
              <ConvergenceIcon size={12} />
              <span>{getShortGroupTitle(group.title)}</span>
              <span className={group.required ? 'badge badge--required' : 'badge badge--optional'}>
                {group.required ? 'Req' : 'Opt'}
              </span>
            </button>
          ))}
        </div>

        {viewMode === 'swimlanes' && (
          <div className="lane-tabs snap-rail" role="group" aria-label="Filter lanes">
            <button
              type="button"
              className="lane-tab"
              aria-pressed={mobileLaneFilter === 'all'}
              onClick={() => onChangeMobileLaneFilter('all')}
            >
              <span>All Lanes</span>
              <span className="lane-tab__count">({visibleBlocksInEra.length})</span>
            </button>
            {laneColumns.map(({ lane, blocks }) => {
              const cssKey = getLaneCssKey(lane.colorToken);
              return (
                <button
                  key={lane.id}
                  type="button"
                  className="lane-tab"
                  aria-pressed={mobileLaneFilter === lane.id}
                  onClick={() => onChangeMobileLaneFilter(lane.id)}
                >
                  <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                  <span>{lane.shortTitle}</span>
                  <span className="lane-tab__count">({blocks.length})</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {hasZeroEraMatches || hasZeroLinearMatches ? (
        <div className="empty-state" role="status">
          <p>No reading blocks match the current search and filters in this view.</p>
          <div className="empty-state__actions">
            <button type="button" className="btn btn--primary btn--compact" onClick={onClearFilters}>
              Clear Filters
            </button>
            {allErasMatchingCount > 0 && linearScope === 'era' && (
              <button
                type="button"
                className="btn btn--secondary btn--compact"
                onClick={onSwitchSearchToAllEras}
              >
                Show matches across all eras ({allErasMatchingCount})
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'swimlanes' ? (
        <div className="swimlane-grid">
          {convergences.map((conv) => (
            <ConvergenceBanner
              key={conv.id}
              convergence={conv}
              laneById={laneById}
              fineOrderGroups={fineOrderGroups}
              onOpenFineOrder={onOpenFineOrder}
            />
          ))}

          {laneColumns.map(({ lane, blocks, read, total }) => {
            const cssKey = getLaneCssKey(lane.colorToken);
            const isHiddenOnMobile =
              mobileLaneFilter !== 'all' && !visibleColumns.some((c) => c.lane.id === lane.id);

            return (
              <section
                key={lane.id}
                className={isHiddenOnMobile ? 'lane-column lane-column--mobile-hidden' : 'lane-column'}
                aria-labelledby={`lane-heading-${era.id}-${lane.id}`}
              >
                <div
                  className={`lane-column__header lane-column__header--${cssKey} lane-section__header`}
                >
                  <div className="lane-column__title-wrap">
                    <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                    <h3 id={`lane-heading-${era.id}-${lane.id}`} className="lane-column__title">
                      {lane.title}
                    </h3>
                  </div>
                  <span className="lane-column__count">
                    {read}/{total}
                  </span>
                </div>

                <div className="lane-column__stack">
                  {blocks.length > 0 ? (
                    blocks.map((block) => renderCard(block))
                  ) : (
                    <div className="lane-empty-slot">No active blocks in this era</div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="linear-board" aria-label="Recommended linear reading order">
          <div className="linear-board__intro">
            <span className="eyebrow">
              Recommended Linear Order · Derived from reading dependencies
            </span>

            <div className="linear-board__controls">
              <div className="segmented" role="group" aria-label="Linear order scope">
                <button
                  type="button"
                  className="segmented__btn"
                  aria-pressed={linearScope === 'era'}
                  onClick={() => onChangeLinearScope('era')}
                >
                  Era {era.code}
                </button>
                <button
                  type="button"
                  className="segmented__btn"
                  aria-pressed={linearScope === 'all'}
                  onClick={() => onChangeLinearScope('all')}
                >
                  All 12 Eras
                </button>
              </div>
              <span className="meta-text tabular-nums">{linearBlocks.length} blocks</span>
            </div>
          </div>

          {linearOrder.hasCycles && (
            <div className="alert alert--warning" role="status">
              <span>
                Dependency cycle detected in dataset; showing resolvable blocks in deterministic
                order.
              </span>
            </div>
          )}

          {linearBlocks.map((block, idx) => {
            const neighbors = neighborsByBlockId.get(block.id);
            const blockEra = eraById.get(block.eraId);
            const relevantPrereqs = (neighbors?.prerequisiteBlockIds ?? [])
              .map((id) => blockById.get(id))
              .filter((b): b is ReadingBlock =>
                Boolean(b && (linearScope === 'all' || b.eraId === era.id)),
              );

            return (
              <div key={block.id} className="linear-step">
                <div className="linear-step__meta">
                  <span className="linear-step__index">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {linearScope === 'all' && blockEra && (
                    <span className="badge badge--class">
                      Era {blockEra.code} · {blockEra.shortTitle}
                    </span>
                  )}
                  {relevantPrereqs.length > 0 && (
                    <span>After: {relevantPrereqs.map((b) => b.title).join(', ')}</span>
                  )}
                </div>
                {renderCard(block)}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
