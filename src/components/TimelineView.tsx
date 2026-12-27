import { useMemo, useState } from 'react';
import type {
  Act,
  BlockProgress,
  Convergence,
  Era,
  FineOrderGroup,
  Issue,
  Lane,
  LinearOrderResult,
  ReadingBlock,
} from '../domain/types';
import { ConvergenceBanner } from './ConvergenceBanner';
import { getLaneCssKey, splitBlockTitle } from './labels';

export type TimelineMode = 'single' | 'parallel';
export type TimelineScope = 'chapter' | 'act' | 'all';

export interface TimelineViewProps {
  activeAct: Act;
  activeEra: Era;
  allEras: readonly Era[];
  allBlocks: readonly ReadingBlock[];
  allConvergences: readonly Convergence[];
  sortedLanes: readonly Lane[];
  linearOrder: LinearOrderResult;
  laneById: ReadonlyMap<string, Lane>;
  eraById: ReadonlyMap<string, Era>;
  issueById: ReadonlyMap<string, Issue>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>;
  onOpenVolume: (blockId: string) => void;
  onSetBlockRead: (block: ReadingBlock, read: boolean) => void;
  onOpenFineOrder: (groupId: string) => void;
}

/**
 * Infographic Vertical Timeline companion view:
 * - Modes: Single Chronological Track | Parallel Tracks (adaptive 1/2/3 colored rails).
 * - Scopes: This Chapter | This Act | All 16 Chapters.
 * - Uses compact Horizontal Mini-Cover Cards opening VolumeSheet + quick-check button.
 */
export function TimelineView({
  activeAct,
  activeEra,
  allEras,
  allBlocks,
  allConvergences,
  sortedLanes,
  linearOrder,
  laneById,
  eraById,
  issueById,
  blockProgressById,
  fineOrderGroupById,
  onOpenVolume,
  onSetBlockRead,
  onOpenFineOrder,
}: TimelineViewProps) {
  const [mode, setMode] = useState<TimelineMode>('single');
  const [scope, setScope] = useState<TimelineScope>('act');
  const [mobileLaneFilter, setMobileLaneFilter] = useState<string>('all');

  const scopedEraIdSet = useMemo(() => {
    if (scope === 'chapter') return new Set([activeEra.id]);
    if (scope === 'act') return new Set(activeAct.eraIds);
    return new Set(allEras.map((e) => e.id));
  }, [activeAct.eraIds, activeEra.id, allEras, scope]);

  const scopedBlocks = useMemo(
    () => allBlocks.filter((b) => scopedEraIdSet.has(b.eraId)),
    [allBlocks, scopedEraIdSet],
  );

  const scopedConvergences = useMemo(
    () =>
      allConvergences
        .filter((c) => scopedEraIdSet.has(c.eraId))
        .sort((a, b) => {
          const eraA = eraById.get(a.eraId)?.order ?? 0;
          const eraB = eraById.get(b.eraId)?.order ?? 0;
          if (eraA !== eraB) return eraA - eraB;
          return a.orderIndex - b.orderIndex;
        }),
    [allConvergences, eraById, scopedEraIdSet],
  );

  const orderedScopedBlocks = useMemo(
    () => linearOrder.orderedBlocks.filter((b) => scopedEraIdSet.has(b.eraId)),
    [linearOrder.orderedBlocks, scopedEraIdSet],
  );

  const activeLaneColumns = useMemo(() => {
    return sortedLanes
      .map((lane) => {
        const blocks = orderedScopedBlocks.filter((b) => b.laneId === lane.id);
        return { lane, blocks };
      })
      .filter((col) => col.blocks.length > 0);
  }, [orderedScopedBlocks, sortedLanes]);

  const effectiveMobileFilter = activeLaneColumns.some((c) => c.lane.id === mobileLaneFilter)
    ? mobileLaneFilter
    : 'all';

  const getConvergenceFineGroups = (conv: Convergence): FineOrderGroup[] => {
    const era = eraById.get(conv.eraId);
    if (!era) return [];
    return era.fineOrderGroupIds
      .map((id) => fineOrderGroupById.get(id))
      .filter((g): g is FineOrderGroup => g !== undefined);
  };

  const renderMiniCard = (block: ReadingBlock, headingLevel: 3 | 4) => {
    const lane = laneById.get(block.laneId);
    const bp = blockProgressById.get(block.id);
    if (!lane || !bp) return null;

    const cssKey = getLaneCssKey(lane.colorToken);
    const firstIssue = issueById.get(block.issueIds[0] ?? '');
    const { masthead } = splitBlockTitle(block.title, firstIssue?.coverYear);
    const colonIdx = masthead.indexOf(': ');
    const spineLabel =
      colonIdx > 0 && masthead.length > 16 ? masthead.slice(colonIdx + 2).trim() : masthead;
    const isCompleted = bp.status === 'completed';
    const isSkipped = bp.isSkipped;
    const HeadingTag = headingLevel === 3 ? 'h3' : 'h4';
    const era = eraById.get(block.eraId);

    const fillCls = isCompleted
      ? 'progress__fill progress__fill--completed'
      : `progress__fill progress__fill--${cssKey}`;

    return (
      <div
        className={[
          'mini-card',
          `mini-card--${cssKey}`,
          isCompleted ? 'mini-card--done' : '',
          isSkipped ? 'mini-card--skipped' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <button
          type="button"
          className="mini-card__main"
          onClick={() => onOpenVolume(block.id)}
        >
          <span className={`mini-card__spine mini-card__spine--${cssKey}`} aria-hidden="true">
            <span className="mini-card__spine-label">{spineLabel}</span>
          </span>

          <span className="mini-card__body">
            <span className="mini-card__eyebrow">
              <span>{lane.shortTitle}</span>
              {scope !== 'chapter' && era && <span> · Ch {era.code}</span>}
              <span className="font-mono"> · {block.displayRange}</span>
            </span>
            <HeadingTag className="mini-card__title">{block.title}</HeadingTag>
            <span className="mini-card__bar-row">
              <span className="progress__track progress__track--thin" aria-hidden="true">
                <span className={fillCls} style={{ width: `${bp.percent}%` }} />
              </span>
              <span className="font-mono tabular-nums meta-text">
                {isSkipped ? 'Skipped' : `${bp.read}/${bp.total}`}
              </span>
            </span>
          </span>
        </button>

        {!isSkipped && (
          <button
            type="button"
            className={
              isCompleted
                ? 'mini-card__check mini-card__check--done'
                : 'mini-card__check'
            }
            aria-pressed={isCompleted}
            aria-label={isCompleted ? `Mark ${block.title} unread` : `Mark ${block.title} read`}
            onClick={() => onSetBlockRead(block, !isCompleted)}
          >
            <span aria-hidden="true">{isCompleted ? '✓' : '○'}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <section className="timeline-view no-print" aria-labelledby="timeline-heading">
      <div className="timeline-header">
        <div>
          <h2 id="timeline-heading" className="timeline-header__title">
            Reading Timeline
          </h2>
          <p className="meta-text">
            {scope === 'chapter'
              ? `Chapter ${activeEra.code}: ${activeEra.title}`
              : scope === 'act'
                ? `Act ${activeAct.romanNumeral}: ${activeAct.title}`
                : `Full Saga · ${allEras.length} Chapters`}{' '}
            · {scopedBlocks.length} volumes
          </p>
        </div>

        <div className="timeline-controls">
          <div className="segmented" role="group" aria-label="Timeline layout">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={mode === 'single'}
              onClick={() => setMode('single')}
            >
              Single Track
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={mode === 'parallel'}
              onClick={() => setMode('parallel')}
            >
              Parallel Tracks
            </button>
          </div>

          <div className="segmented" role="group" aria-label="Timeline scope">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={scope === 'chapter'}
              onClick={() => setScope('chapter')}
            >
              Chapter
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={scope === 'act'}
              onClick={() => setScope('act')}
            >
              Act {activeAct.romanNumeral}
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={scope === 'all'}
              onClick={() => setScope('all')}
            >
              All 16
            </button>
          </div>
        </div>
      </div>

      {mode === 'parallel' && activeLaneColumns.length > 1 && (
        <div className="lane-tabs snap-rail" role="group" aria-label="Filter tracks">
          <button
            type="button"
            className="lane-tab"
            aria-pressed={effectiveMobileFilter === 'all'}
            onClick={() => setMobileLaneFilter('all')}
          >
            All ({scopedBlocks.length})
          </button>
          {activeLaneColumns.map(({ lane, blocks }) => {
            const cssKey = getLaneCssKey(lane.colorToken);
            return (
              <button
                key={lane.id}
                type="button"
                className="lane-tab"
                aria-pressed={effectiveMobileFilter === lane.id}
                onClick={() => setMobileLaneFilter(lane.id)}
              >
                <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                <span>{lane.shortTitle}</span>
                <span className="lane-tab__count">{blocks.length}</span>
              </button>
            );
          })}
        </div>
      )}

      {mode === 'single' ? (
        <div className="timeline-single">
          {scopedConvergences.map((conv) => (
            <ConvergenceBanner
              key={conv.id}
              convergence={conv}
              laneById={laneById}
              fineOrderGroups={getConvergenceFineGroups(conv)}
              onOpenFineOrder={onOpenFineOrder}
            />
          ))}

          <ol className="timeline-spine">
            {orderedScopedBlocks.map((block, idx) => {
              const lane = laneById.get(block.laneId);
              const bp = blockProgressById.get(block.id);
              const cssKey = lane ? getLaneCssKey(lane.colorToken) : 'origins';
              const isDone = bp?.status === 'completed';

              return (
                <li key={block.id} className="timeline-spine__item">
                  <span
                    className={
                      isDone
                        ? 'timeline-spine__node timeline-spine__node--done'
                        : `timeline-spine__node timeline-spine__node--${cssKey}`
                    }
                    aria-hidden="true"
                  >
                    {isDone ? '✓' : String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="timeline-spine__card">{renderMiniCard(block, 3)}</div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className="track-map-grid" data-cols={activeLaneColumns.length}>
          {scopedConvergences.map((conv) => (
            <ConvergenceBanner
              key={conv.id}
              convergence={conv}
              laneById={laneById}
              fineOrderGroups={getConvergenceFineGroups(conv)}
              onOpenFineOrder={onOpenFineOrder}
            />
          ))}

          {activeLaneColumns.map(({ lane, blocks }) => {
            const cssKey = getLaneCssKey(lane.colorToken);
            const isHiddenOnMobile =
              effectiveMobileFilter !== 'all' && effectiveMobileFilter !== lane.id;

            return (
              <section
                key={lane.id}
                className={isHiddenOnMobile ? 'track-col track-col--mobile-hidden' : 'track-col'}
                aria-labelledby={`tl-lane-${lane.id}`}
              >
                <div className={`track-col__header track-col__header--${cssKey}`}>
                  <div className="track-col__title-wrap">
                    <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                    <h3 id={`tl-lane-${lane.id}`} className="track-col__title">
                      {lane.title}
                    </h3>
                  </div>
                  <span className="track-col__count">{blocks.length}</span>
                </div>

                <div className={`track-col__rail track-col__rail--${cssKey}`}>
                  {blocks.map((block) => (
                    <div key={block.id} className="track-col__item">
                      <span
                        className={`track-col__dot track-col__dot--${cssKey}`}
                        aria-hidden="true"
                      />
                      {renderMiniCard(block, 4)}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
