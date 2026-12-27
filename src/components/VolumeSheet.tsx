import { useEffect, useId, useMemo, useRef } from 'react';
import type {
  BlockNeighbors,
  BlockProgress,
  Era,
  FineOrderGroup,
  Issue,
  Lane,
  ReadingBlock,
} from '../domain/types';
import { LaneBadge } from './LaneBadge';
import { getLaneCssKey, getLanePrintGlyph, splitBlockTitle } from './labels';

export interface VolumeSheetProps {
  block: ReadingBlock | null;
  lane: Lane | null;
  era: Era | null;
  progress: BlockProgress | null;
  issues: readonly Issue[];
  fineOrderGroups: readonly FineOrderGroup[];
  neighbors: BlockNeighbors | null;
  readIssueSet: ReadonlySet<string>;
  laneById: ReadonlyMap<string, Lane>;
  issueById: ReadonlyMap<string, Issue>;
  blockById: ReadonlyMap<string, ReadingBlock>;
  eraById: ReadonlyMap<string, Era>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  onToggleIssue: (issueId: string) => void;
  onSetBlockRead: (block: ReadingBlock, read: boolean) => void;
  onToggleSkip: (block: ReadingBlock) => void;
  onOpenFineOrder: (groupId: string) => void;
  onJumpToVolume: (blockId: string, eraId: string) => void;
  onClose: () => void;
}

/**
 * Tactile Volume Reader Sheet:
 * - Mobile: slide-up bottom sheet (max-height: 88dvh).
 * - Desktop: sleek 460px right slide-over drawer.
 * - Houses miniature cover header, 1-tap Mark Volume Read/Completed, Skip Optional,
 *   Crossover launch, Reads alongside links, After/Next pills, and live checklist.
 */
export function VolumeSheet({
  block,
  lane,
  era,
  progress,
  issues,
  fineOrderGroups,
  neighbors,
  readIssueSet,
  laneById,
  issueById,
  blockById,
  eraById,
  homeBlockByIssueId,
  onToggleIssue,
  onSetBlockRead,
  onToggleSkip,
  onOpenFineOrder,
  onJumpToVolume,
  onClose,
}: VolumeSheetProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!block) return;

    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      returnFocusRef.current?.focus();
    };
  }, [block, onClose]);

  const { ownedIssueRefLanes, externalRefGroups } = useMemo(() => {
    if (!block) {
      return {
        ownedIssueRefLanes: new Map<string, Lane[]>(),
        externalRefGroups: [],
      };
    }

    const ownedSet = new Set(block.issueIds);
    const issueRefLanes = new Map<string, Lane[]>();
    const externalByHome = new Map<
      string,
      { homeBlock?: ReadingBlock; issueIds: string[]; labels: string[]; allRead: boolean }
    >();

    for (const ref of block.sharedLaneRefs ?? []) {
      const targetLane = laneById.get(ref.laneId);
      const refIssue = issueById.get(ref.issueId);
      if (ownedSet.has(ref.issueId)) {
        if (targetLane) {
          const existing = issueRefLanes.get(ref.issueId) ?? [];
          if (!existing.some((l) => l.id === targetLane.id)) {
            issueRefLanes.set(ref.issueId, [...existing, targetLane]);
          }
        }
      } else {
        const homeBlock = homeBlockByIssueId.get(ref.issueId);
        const key = homeBlock?.id ?? ref.issueId;
        const label = refIssue ? `#${refIssue.issueNumber}` : ref.issueId;
        const isRead = readIssueSet.has(ref.issueId);
        const existing = externalByHome.get(key);
        if (existing) {
          existing.issueIds.push(ref.issueId);
          existing.labels.push(label);
          existing.allRead = existing.allRead && isRead;
        } else {
          externalByHome.set(key, {
            homeBlock,
            issueIds: [ref.issueId],
            labels: [label],
            allRead: isRead,
          });
        }
      }
    }

    return {
      ownedIssueRefLanes: issueRefLanes,
      externalRefGroups: [...externalByHome.values()],
    };
  }, [block, homeBlockByIssueId, issueById, laneById, readIssueSet]);

  if (!block || !lane || !progress) return null;

  const cssKey = getLaneCssKey(lane.colorToken);
  const { masthead, year } = splitBlockTitle(block.title, issues[0]?.coverYear);
  const isCompleted = progress.status === 'completed';
  const isSkipped = progress.isSkipped;

  const prereqBlocks = (neighbors?.prerequisiteBlockIds ?? [])
    .map((id) => blockById.get(id))
    .filter((b): b is ReadingBlock => b !== undefined);
  const dependentBlocks = (neighbors?.dependentBlockIds ?? [])
    .map((id) => blockById.get(id))
    .filter((b): b is ReadingBlock => b !== undefined);

  const progressFillClass = isCompleted
    ? 'progress__fill progress__fill--completed'
    : `progress__fill progress__fill--${cssKey}`;

  return (
    <div className="no-print">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close volume reader"
        tabIndex={-1}
        onClick={onClose}
      />

      <div
        ref={sheetRef}
        className="volume-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="volume-sheet__handle" aria-hidden="true" />

        <div className="volume-sheet__header">
          <div className={`mini-cover mini-cover--${cssKey}`} aria-hidden="true">
            <span className="mini-cover__range">{block.displayRange}</span>
            <span className="mini-cover__title">{masthead}</span>
            {year && <span className="mini-cover__year">{year}</span>}
          </div>

          <div className="volume-sheet__heading-col">
            <div className="volume-sheet__badges">
              <LaneBadge lane={lane} compact />
              {era && (
                <span className="badge badge--class">
                  Ch {era.code} · {era.shortTitle}
                </span>
              )}
              {block.isUltimateCoreTrunk && <span className="badge badge--class">Ultimate</span>}
            </div>

            <h2 id={titleId} className="volume-sheet__title">
              {block.title}
            </h2>

            <div className="volume-sheet__meta-row">
              <span className="font-mono meta-text">{block.displayRange}</span>
              <span
                className={
                  isCompleted
                    ? 'font-mono meta-text volume-sheet__count--done'
                    : 'font-mono meta-text'
                }
              >
                {isSkipped ? 'Skipped' : `${progress.read} / ${progress.total} read`}
              </span>
            </div>

            <div
              className="progress__track progress__track--thin"
              role="progressbar"
              aria-label={`Progress for ${block.title}`}
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={progressFillClass} style={{ width: `${progress.percent}%` }} />
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close volume"
            onClick={onClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="volume-sheet__actions">
          {isSkipped ? (
            <button
              type="button"
              className="btn btn--secondary btn--compact volume-sheet__primary"
              onClick={() => onToggleSkip(block)}
            >
              Restore Volume
            </button>
          ) : (
            <button
              type="button"
              className={
                isCompleted
                  ? 'btn btn--completed btn--compact volume-sheet__primary'
                  : 'btn btn--primary btn--compact volume-sheet__primary'
              }
              aria-pressed={isCompleted}
              onClick={() => onSetBlockRead(block, !isCompleted)}
            >
              {isCompleted ? '✓ Completed' : 'Mark Volume Read'}
            </button>
          )}

          {block.isOptionalSkipAllowed && !isCompleted && !isSkipped && (
            <button
              type="button"
              className="btn btn--outline btn--compact"
              onClick={() => onToggleSkip(block)}
            >
              Skip Optional
            </button>
          )}

          {fineOrderGroups.map((group) => (
            <button
              key={group.id}
              type="button"
              className="btn btn--secondary btn--compact"
              onClick={() => onOpenFineOrder(group.id)}
            >
              <span>Open Crossover Order</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>

        <div className="volume-sheet__body">
          {block.rationale && <p className="volume-sheet__rationale">{block.rationale}</p>}

          {externalRefGroups.length > 0 && (
            <ul className="volume-sheet__xrefs" aria-label="Related issues read alongside">
              {externalRefGroups.map((group) => {
                const firstIssue = issueById.get(group.issueIds[0] ?? '');
                const homeEra = group.homeBlock ? eraById.get(group.homeBlock.eraId) : undefined;
                const displayText = group.homeBlock
                  ? `${firstIssue?.seriesTitle ?? group.homeBlock.title} ${group.labels.join(', ')}`
                  : group.labels.join(', ');
                const readCount = group.issueIds.filter((id) => readIssueSet.has(id)).length;
                const statusText = group.allRead
                  ? '(✓ Read)'
                  : readCount > 0
                    ? `(${readCount}/${group.issueIds.length} read)`
                    : '(Unread)';

                return (
                  <li key={group.homeBlock?.id ?? displayText} className="volume-sheet__xref">
                    <span>
                      Reads alongside: <strong>{displayText}</strong>{' '}
                      <span
                        className={
                          group.allRead
                            ? 'block-card__xref-status block-card__xref-status--read'
                            : 'block-card__xref-status'
                        }
                      >
                        {statusText}
                      </span>
                      {homeEra && group.homeBlock && group.homeBlock.eraId !== block.eraId && (
                        <span className="meta-text"> · Ch {homeEra.code}</span>
                      )}
                    </span>
                    {group.homeBlock && (
                      <button
                        type="button"
                        className="block-card__xref-jump"
                        onClick={() => onJumpToVolume(group.homeBlock!.id, group.homeBlock!.eraId)}
                      >
                        Jump →
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {(prereqBlocks.length > 0 || dependentBlocks.length > 0) && (
            <div className="volume-sheet__connections">
              {prereqBlocks.length > 0 && (
                <div className="volume-sheet__conn-group">
                  <h3 className="eyebrow">After</h3>
                  <div className="volume-sheet__pills">
                    {prereqBlocks.map((dep) => (
                      <button
                        key={dep.id}
                        type="button"
                        className="conn-pill"
                        onClick={() => onJumpToVolume(dep.id, dep.eraId)}
                      >
                        {dep.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dependentBlocks.length > 0 && (
                <div className="volume-sheet__conn-group">
                  <h3 className="eyebrow">Next</h3>
                  <div className="volume-sheet__pills">
                    {dependentBlocks.map((dep) => (
                      <button
                        key={dep.id}
                        type="button"
                        className="conn-pill"
                        onClick={() => onJumpToVolume(dep.id, dep.eraId)}
                      >
                        {dep.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <section className="volume-sheet__issues" aria-label={`Issues in ${block.title}`}>
            <h3 className="eyebrow">Issues ({issues.length})</h3>
            <ul className="issue-checklist">
              {issues.map((issue) => {
                const isRead = readIssueSet.has(issue.id);
                const checkboxId = `sheet-issue-${block.id}-${issue.id}`;
                const extraLanes = ownedIssueRefLanes.get(issue.id) ?? [];

                return (
                  <li
                    key={issue.id}
                    className={
                      isRead
                        ? 'issue-row issue-row--read'
                        : isSkipped
                          ? 'issue-row issue-row--skipped'
                          : 'issue-row'
                    }
                  >
                    <label className="check-control" htmlFor={checkboxId}>
                      <input
                        id={checkboxId}
                        type="checkbox"
                        className="check-control__input"
                        checked={isRead}
                        data-state={isSkipped && !isRead ? 'skipped' : undefined}
                        onChange={() => onToggleIssue(issue.id)}
                      />
                      <span className="check-control__box" aria-hidden="true">
                        {isRead ? '✓' : isSkipped ? '–' : ''}
                      </span>
                    </label>

                    <div className="issue-row__body">
                      <div className="issue-row__main">
                        <label className="issue-row__label" htmlFor={checkboxId}>
                          {issue.displayLabel}
                        </label>
                        <span className="issue-row__year">{issue.coverYear}</span>
                      </div>

                      {extraLanes.length > 0 && (
                        <div className="issue-row__tags">
                          {extraLanes.map((extra) => {
                            const extraCssKey = getLaneCssKey(extra.colorToken);
                            return (
                              <span
                                key={extra.id}
                                className={`badge badge--lane-${extraCssKey}`}
                                aria-label={`Also in ${extra.title}`}
                              >
                                <span
                                  className={`lane-shape lane-shape--${extraCssKey}`}
                                  aria-hidden="true"
                                />
                                <span className="print-only-inline" aria-hidden="true">
                                  {getLanePrintGlyph(extra.shape)}
                                </span>
                                <span>{extra.shortTitle}</span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
