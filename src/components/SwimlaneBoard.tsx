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

export interface SwimlaneBoardProps {
  era: Era;
  eraProgress: EraProgress;
  blocksInEra: readonly ReadingBlock[];
  convergences: readonly Convergence[];
  fineOrderGroups: readonly FineOrderGroup[];
  sortedLanes: readonly Lane[];
  linearOrder: LinearOrderResult;
  viewMode: BoardViewMode;
  mobileLaneFilter: string;
  highlightedBlockId: string | null;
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
  onChangeMobileLaneFilter: (laneId: string) => void;
  onToggleIssue: (issueId: string) => void;
  onSetBlockRead: (block: ReadingBlock, read: boolean) => void;
  onToggleSkip: (block: ReadingBlock) => void;
  onOpenFineOrder: (groupId: string) => void;
  onJumpToBlock: (blockId: string, eraId: string) => void;
}

/**
 * Level 2 Parallel Swimlanes & Recommended Linear Order Board:
 * - Desktop (>= 1024px): 3-column aligned grid with Convergence Bridge spans.
 * - Mobile (< 1024px): lane filter tabs + stacked block sections (>= 44px touch targets).
 * - Linear mode: derived dynamically from computeRecommendedLinearOrder DAG topological sort.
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
  mobileLaneFilter,
  highlightedBlockId,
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
  onChangeMobileLaneFilter,
  onToggleIssue,
  onSetBlockRead,
  onToggleSkip,
  onOpenFineOrder,
  onJumpToBlock,
}: SwimlaneBoardProps) {
  const eraHeadingId = `era-heading-${era.id}`;

  // Group blocks by primary lane preserving chronological orderIndex
  const laneColumns = useMemo(() => {
    return sortedLanes.map((lane) => {
      const blocks = blocksInEra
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
  }, [blocksInEra, readIssueSet, sortedLanes]);

  // Extract recommended DAG linear order restricted cleanly to the active era
  const linearBlocks = useMemo(() => {
    const eraBlockIds = new Set(blocksInEra.map((b) => b.id));
    return linearOrder.orderedBlocks.filter((b) => eraBlockIds.has(b.id));
  }, [blocksInEra, linearOrder.orderedBlocks]);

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

  return (
    <section className="era-section" aria-labelledby={eraHeadingId}>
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

        <div className="era-toolbar no-print">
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

          {fineOrderGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              className="btn btn--primary btn--compact"
              onClick={() => onOpenFineOrder(group.id)}
            >
              <ConvergenceIcon size={14} />
              <span>Open Crossover Order</span>
            </button>
          ))}
        </div>

        {viewMode === 'swimlanes' && (
          <div className="lane-tabs snap-rail no-print" role="group" aria-label="Filter lanes">
            <button
              type="button"
              className="lane-tab"
              aria-pressed={mobileLaneFilter === 'all'}
              onClick={() => onChangeMobileLaneFilter('all')}
            >
              <span>All Lanes</span>
              <span className="lane-tab__count">({blocksInEra.length})</span>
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

      {viewMode === 'swimlanes' ? (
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

          {/* Desktop displays all 3 columns aligned; mobile applies lane filter tab */}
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
                <div className={`lane-column__header lane-column__header--${cssKey} lane-section__header`}>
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
            <span className="meta-text tabular-nums">{linearBlocks.length} blocks</span>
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
            const inEraPrereqs = (neighbors?.prerequisiteBlockIds ?? [])
              .map((id) => blockById.get(id))
              .filter((b): b is ReadingBlock => Boolean(b && b.eraId === era.id));

            return (
              <div key={block.id} className="linear-step">
                <div className="linear-step__meta">
                  <span className="linear-step__index">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {inEraPrereqs.length > 0 && (
                    <span>
                      After: {inEraPrereqs.map((b) => b.title).join(', ')}
                    </span>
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
