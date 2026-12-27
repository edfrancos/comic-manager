import { useEffect, useMemo, useRef } from 'react';
import type {
  Act,
  BlockProgress,
  Era,
  EraProgress,
  FineOrderGroup,
  Issue,
  Lane,
  ProgressSummary,
  ReadingBlock,
} from '../domain/types';
import { ComicCoverCard } from './ComicCoverCard';
import { getShortGroupTitle } from './labels';

export interface SagaViewProps {
  acts: readonly Act[];
  activeAct: Act;
  erasInAct: readonly Era[];
  activeEra: Era;
  activeEraProgress: EraProgress;
  blocksInEra: readonly ReadingBlock[];
  eraFineOrderGroups: readonly FineOrderGroup[];
  actProgressById: ReadonlyMap<string, ProgressSummary>;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  laneById: ReadonlyMap<string, Lane>;
  issueById: ReadonlyMap<string, Issue>;
  highlightedBlockId: string | null;
  onSelectAct: (actId: string) => void;
  onSelectEra: (eraId: string) => void;
  onOpenVolume: (blockId: string) => void;
  onOpenFineOrder: (groupId: string) => void;
}

/**
 * Default visual companion view:
 * 1. 4 visual Act banner cards (real comic-ink artwork + live progress bar).
 * 2. Horizontal Chapter pill strip inside the selected Act.
 * 3. Single Chapter Crossover banner (only when the chapter has fine crossover orders).
 * 4. Tactile 2:3 Comic Cover shelf (2-col mobile, auto-fill desktop).
 */
export function SagaView({
  acts,
  activeAct,
  erasInAct,
  activeEra,
  activeEraProgress,
  blocksInEra,
  eraFineOrderGroups,
  actProgressById,
  eraProgressById,
  blockProgressById,
  laneById,
  issueById,
  highlightedBlockId,
  onSelectAct,
  onSelectEra,
  onOpenVolume,
  onOpenFineOrder,
}: SagaViewProps) {
  const activeActRef = useRef<HTMLButtonElement | null>(null);
  const activeChapterRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeActRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'nearest',
      block: 'nearest',
    });
  }, [activeAct.id]);

  useEffect(() => {
    activeChapterRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeEra.id]);

  const sortedBlocks = useMemo(() => {
    return [...blocksInEra].sort((a, b) => a.orderIndex - b.orderIndex || a.id.localeCompare(b.id));
  }, [blocksInEra]);

  const eraFillClass =
    activeEraProgress.percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--bendis';

  return (
    <div className="saga-view no-print">
      <section className="act-section" aria-labelledby="acts-heading">
        <h2 id="acts-heading" className="sr-only">
          Choose an Act
        </h2>
        <div className="act-strip" role="group" aria-label="Story acts">
          {acts.map((act) => {
            const isSelected = act.id === activeAct.id;
            const ap = actProgressById.get(act.id) ?? {
              read: 0,
              total: 0,
              remaining: 0,
              percent: 0,
              ratio: 0,
            };
            const fillCls =
              ap.percent === 100
                ? 'progress__fill progress__fill--completed'
                : 'progress__fill progress__fill--bendis';

            return (
              <button
                key={act.id}
                ref={isSelected ? activeActRef : undefined}
                type="button"
                className={isSelected ? 'act-card act-card--active' : 'act-card'}
                aria-pressed={isSelected}
                onClick={() => onSelectAct(act.id)}
              >
                <img
                  src={act.artwork}
                  alt=""
                  className="act-card__art"
                  loading="eager"
                  decoding="async"
                />
                <span className="act-card__scrim" aria-hidden="true" />
                <span className="act-card__content">
                  <span className="act-card__eyebrow">
                    <span>ACT {act.romanNumeral}</span>
                    <span>{act.periodLabel}</span>
                  </span>
                  <span className="act-card__title">{act.title}</span>
                  <span className="act-card__progress">
                    <span className="progress__track progress__track--thin" aria-hidden="true">
                      <span className={fillCls} style={{ width: `${ap.percent}%` }} />
                    </span>
                    <span className="act-card__count font-mono tabular-nums">
                      {ap.read} / {ap.total}
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="chapter-strip-wrap">
        <div className="chapter-strip snap-rail" role="group" aria-label={`Chapters in Act ${activeAct.romanNumeral}`}>
          {erasInAct.map((era) => {
            const isActive = era.id === activeEra.id;
            const ep = eraProgressById.get(era.id);
            const read = ep?.read ?? 0;
            const total = ep?.total ?? 0;

            return (
              <button
                key={era.id}
                ref={isActive ? activeChapterRef : undefined}
                type="button"
                className={isActive ? 'chapter-pill chapter-pill--active' : 'chapter-pill'}
                aria-pressed={isActive}
                onClick={() => onSelectEra(era.id)}
              >
                <span className="chapter-pill__code font-mono">{era.code}</span>
                <span>{era.shortTitle}</span>
                <span className="chapter-pill__count font-mono tabular-nums">
                  {read}/{total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="chapter-section" aria-labelledby={`chapter-heading-${activeEra.id}`}>
        <div className="chapter-header">
          <div className="chapter-header__copy">
            <h2
              id={`chapter-heading-${activeEra.id}`}
              tabIndex={-1}
              className="chapter-header__title"
            >
              <span className="chapter-header__code font-mono">{activeEra.code}</span>
              <span aria-hidden="true"> · </span>
              <span>{activeEra.title}</span>
              <span className="chapter-header__year"> ({activeEra.periodLabel})</span>
            </h2>
            <p className="chapter-header__summary">{activeEra.summary}</p>
          </div>

          <div className="chapter-header__metrics">
            <div className="progress">
              <div
                className="progress__track"
                role="progressbar"
                aria-label={`Progress for Chapter ${activeEra.code} ${activeEra.title}`}
                aria-valuenow={activeEraProgress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={eraFillClass} style={{ width: `${activeEraProgress.percent}%` }} />
              </div>
              <span className="progress__label">
                {activeEraProgress.read} / {activeEraProgress.total}
              </span>
            </div>
          </div>
        </div>

        {eraFineOrderGroups.length > 0 && (
          <div className="chapter-crossover-banner">
            {eraFineOrderGroups.map((group) => (
              <div key={group.id} className="chapter-crossover-banner__row">
                <div className="chapter-crossover-banner__copy">
                  <h3 className="chapter-crossover-banner__title">
                    {group.required
                      ? `Issue-by-Issue: ${getShortGroupTitle(group.title)}`
                      : `Optional Order: ${getShortGroupTitle(group.title)}`}
                  </h3>
                  <p className="meta-text chapter-crossover-banner__sub">
                    {group.steps.length} issues sequenced step by step across participating tracks.
                  </p>
                </div>
                <button
                  type="button"
                  className={
                    group.required ? 'btn btn--primary btn--compact' : 'btn btn--secondary btn--compact'
                  }
                  onClick={() => onOpenFineOrder(group.id)}
                >
                  <span>{group.steps.length} Issues</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="cover-shelf-section">
          <h3 className="sr-only">
            Volumes in Chapter {activeEra.code} {activeEra.title}
          </h3>
          <div className="cover-grid">
            {sortedBlocks.map((block) => {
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
                  isHighlighted={highlightedBlockId === block.id}
                  onOpenVolume={onOpenVolume}
                />
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
