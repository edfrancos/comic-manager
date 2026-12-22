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
 * Infographic Comic Map board:
 * - Default 'linear' (Reading Order): continuous vertical poster spine with numbered nodes.
 * - 'swimlanes' (Parallel Map): adaptive 1/2/3 colored vertical track rails with zero empty columns.
 */
export function SwimlaneBoard({
  era,
  eraProgress,
  blocksInEra,
  convergences,
  fineOrderGroups,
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

  // Only keep lanes that actually have blocks in the current era (zero empty dashed columns!)
  const activeLaneColumns = useMemo(() => {
    return sortedLanes
      .map((lane) => {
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
      })
      .filter((col) => col.blocks.length > 0);
  }, [readIssueSet, sortedLanes, visibleBlocksInEra]);

  const linearBlocks = useMemo(() => {
    const base =
      linearScope === 'all'
        ? linearOrder.orderedBlocks
        : linearOrder.orderedBlocks.filter((b) => b.eraId === era.id);
    if (!filteredBlockIdSet) return base;
    return base.filter((b) => filteredBlockIdSet.has(b.id));
  }, [era.id, filteredBlockIdSet, linearOrder.orderedBlocks, linearScope]);

  const effectiveMobileFilter = activeLaneColumns.some((c) => c.lane.id === mobileLaneFilter)
    ? mobileLaneFilter
    : 'all';

  const eraFillClass =
    eraProgress.percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--bendis';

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
          <div className="era-header__title-wrap">
            <h2 id={eraHeadingId} tabIndex={-1} className="era-header__title era-section__header">
              <span className="era-header__code">{era.code}</span>
              <span aria-hidden="true"> · </span>
              <span>{era.title}</span>
              <span className="era-header__period"> ({era.periodLabel})</span>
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
                {eraProgress.read} of {eraProgress.total} read
              </span>
            </div>
          </div>
        </div>

        <div className="era-toolbar">
          <div className="segmented view-toggle" role="group" aria-label="Reading view mode">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={viewMode === 'linear'}
              onClick={() => onChangeViewMode('linear')}
            >
              Reading Order
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={viewMode === 'swimlanes'}
              onClick={() => onChangeViewMode('swimlanes')}
            >
              Parallel Map
            </button>
          </div>

          {fineOrderGroups.length > 0 && (
            <div className="era-toolbar__crossovers">
              {fineOrderGroups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className={
                    group.required
                      ? 'btn btn--secondary btn--compact'
                      : 'btn btn--outline btn--compact'
                  }
                  onClick={() => onOpenFineOrder(group.id)}
                >
                  <span>
                    {fineOrderGroups.length === 1
                      ? `Issue-by-Issue (${group.steps.length})`
                      : `${getShortGroupTitle(group.title)} (${group.steps.length})${group.required ? '' : ' Opt'}`}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {viewMode === 'swimlanes' && activeLaneColumns.length > 1 && (
          <div className="lane-tabs snap-rail" role="group" aria-label="Filter tracks">
            <button
              type="button"
              className="lane-tab"
              aria-pressed={effectiveMobileFilter === 'all'}
              onClick={() => onChangeMobileLaneFilter('all')}
            >
              <span>All</span>
              <span className="lane-tab__count">{visibleBlocksInEra.length}</span>
            </button>
            {activeLaneColumns.map(({ lane, blocks }) => {
              const cssKey = getLaneCssKey(lane.colorToken);
              return (
                <button
                  key={lane.id}
                  type="button"
                  className="lane-tab"
                  aria-pressed={effectiveMobileFilter === lane.id}
                  onClick={() => onChangeMobileLaneFilter(lane.id)}
                >
                  <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                  <span>{lane.shortTitle}</span>
                  <span className="lane-tab__count">{blocks.length}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {hasZeroEraMatches || hasZeroLinearMatches ? (
        <div className="empty-state" role="status">
          <p>No comic blocks match your current search or filters here.</p>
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
                Show matches in all eras ({allErasMatchingCount})
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'swimlanes' ? (
        <div
          className="track-map-grid"
          data-cols={activeLaneColumns.length}
        >
          {convergences.map((conv) => (
            <ConvergenceBanner
              key={conv.id}
              convergence={conv}
              laneById={laneById}
              fineOrderGroups={fineOrderGroups}
              onOpenFineOrder={onOpenFineOrder}
            />
          ))}

          {activeLaneColumns.map(({ lane, blocks, read, total }) => {
            const cssKey = getLaneCssKey(lane.colorToken);
            const isHiddenOnMobile =
              effectiveMobileFilter !== 'all' && effectiveMobileFilter !== lane.id;

            return (
              <section
                key={lane.id}
                className={isHiddenOnMobile ? 'track-col track-col--mobile-hidden' : 'track-col'}
                aria-labelledby={`lane-heading-${era.id}-${lane.id}`}
              >
                <div className={`track-col__header track-col__header--${cssKey}`}>
                  <div className="track-col__title-wrap">
                    <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                    <h3 id={`lane-heading-${era.id}-${lane.id}`} className="track-col__title">
                      {lane.title}
                    </h3>
                  </div>
                  <span className="track-col__count">
                    {read}/{total}
                  </span>
                </div>

                <div className={`track-col__rail track-col__rail--${cssKey}`}>
                  {blocks.map((block) => (
                    <div key={block.id} className="track-col__item">
                      <span
                        className={`track-col__dot track-col__dot--${cssKey}`}
                        aria-hidden="true"
                      />
                      {renderCard(block)}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="reading-spine-wrap" aria-label="Recommended reading order">
          <div className="reading-spine__toolbar">
            <div className="segmented" role="group" aria-label="Order scope">
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={linearScope === 'era'}
                onClick={() => onChangeLinearScope('era')}
              >
                This Era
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
            <span className="meta-text font-mono tabular-nums">
              {linearBlocks.length} block{linearBlocks.length === 1 ? '' : 's'}
            </span>
          </div>

          {linearOrder.hasCycles && (
            <div className="alert alert--warning" role="status">
              <span>
                Circular connection detected; showing resolvable blocks in order.
              </span>
            </div>
          )}

          {linearScope === 'era' &&
            convergences.map((conv) => (
              <ConvergenceBanner
                key={conv.id}
                convergence={conv}
                laneById={laneById}
                fineOrderGroups={fineOrderGroups}
                onOpenFineOrder={onOpenFineOrder}
              />
            ))}

          <ol className="reading-spine">
            {linearBlocks.map((block, idx) => {
              const lane = laneById.get(block.laneId);
              const bp = blockProgressById.get(block.id);
              const blockEra = eraById.get(block.eraId);
              const cssKey = lane ? getLaneCssKey(lane.colorToken) : 'origins';
              const isDone = bp?.status === 'completed';
              const nodeClass = isDone
                ? 'reading-spine__node reading-spine__node--done'
                : `reading-spine__node reading-spine__node--${cssKey}`;

              return (
                <li key={block.id} className="reading-spine__item">
                  <span className={nodeClass} aria-hidden="true">
                    {isDone ? '✓' : String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="reading-spine__content">
                    {linearScope === 'all' && blockEra && (
                      <div className="reading-spine__era-label">
                        <span className="font-mono">{blockEra.code}</span>
                        <span>{blockEra.shortTitle}</span>
                        <span className="meta-text">({blockEra.periodLabel})</span>
                      </div>
                    )}
                    {renderCard(block)}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
