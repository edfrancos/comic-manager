import { useId, useMemo, useState } from 'react';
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
import {
  getBlockPrintMarker,
  getIssuePrintMarker,
  getLaneCssKey,
  getLanePrintGlyph,
} from './labels';

export interface BlockCardProps {
  block: ReadingBlock;
  lane: Lane;
  progress: BlockProgress;
  issues: readonly Issue[];
  fineOrderGroups: readonly FineOrderGroup[];
  neighbors: BlockNeighbors;
  readIssueSet: ReadonlySet<string>;
  laneById: ReadonlyMap<string, Lane>;
  issueById: ReadonlyMap<string, Issue>;
  blockById: ReadonlyMap<string, ReadingBlock>;
  eraById: ReadonlyMap<string, Era>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  scopedEraIdSet: ReadonlySet<string>;
  isHighlighted?: boolean;
  onToggleIssue: (issueId: string) => void;
  onSetBlockRead: (block: ReadingBlock, read: boolean) => void;
  onToggleSkip: (block: ReadingBlock) => void;
  onOpenFineOrder: (groupId: string) => void;
  onJumpToBlock: (blockId: string, eraId: string) => void;
}

/**
 * Calm, 1-second scan comic reading block card (Obsidian Poster aesthetic):
 * - Single track pill + special tag only (Prelude / Ultimate Core / Optional / Shared).
 * - Right-aligned fraction, rounded 6px bar, 2-button primary row, plain-English links.
 */
export function BlockCard({
  block,
  lane,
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
  scopedEraIdSet,
  isHighlighted = false,
  onToggleIssue,
  onSetBlockRead,
  onToggleSkip,
  onOpenFineOrder,
  onJumpToBlock,
}: BlockCardProps) {
  const [expanded, setExpanded] = useState(false);
  const checklistId = useId();
  const headingId = useId();

  const laneCssKey = getLaneCssKey(lane.colorToken);
  const isCompleted = progress.status === 'completed';
  const isSkipped = progress.isSkipped;

  const ownedIssueIdSet = useMemo(() => new Set(block.issueIds), [block.issueIds]);

  const { ownedSharedNums, ownedIssueRefLanes, externalRefGroups } = useMemo(() => {
    const sharedNums: string[] = [];
    const seenNums = new Set<string>();
    const issueRefLanes = new Map<string, Lane[]>();
    const externalByHome = new Map<
      string,
      { homeBlock?: ReadingBlock; targetLane?: Lane; issueIds: string[]; labels: string[]; allRead: boolean }
    >();

    for (const ref of block.sharedLaneRefs ?? []) {
      const targetLane = laneById.get(ref.laneId);
      const refIssue = issueById.get(ref.issueId);
      if (ownedIssueIdSet.has(ref.issueId)) {
        if (refIssue && !seenNums.has(refIssue.issueNumber)) {
          seenNums.add(refIssue.issueNumber);
          sharedNums.push(`#${refIssue.issueNumber}`);
        }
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
        const read = readIssueSet.has(ref.issueId);
        const group = externalByHome.get(key);
        if (group) {
          group.issueIds.push(ref.issueId);
          group.labels.push(label);
          group.allRead = group.allRead && read;
        } else {
          externalByHome.set(key, {
            homeBlock,
            targetLane,
            issueIds: [ref.issueId],
            labels: [label],
            allRead: read,
          });
        }
      }
    }

    return {
      ownedSharedNums: sharedNums,
      ownedIssueRefLanes: issueRefLanes,
      externalRefGroups: [...externalByHome.values()],
    };
  }, [block.sharedLaneRefs, homeBlockByIssueId, issueById, laneById, ownedIssueIdSet, readIssueSet]);

  const prereqBlocks = useMemo(
    () =>
      neighbors.prerequisiteBlockIds
        .map((id) => blockById.get(id))
        .filter((b): b is ReadingBlock => b !== undefined),
    [blockById, neighbors.prerequisiteBlockIds],
  );

  const dependentBlocks = useMemo(
    () =>
      neighbors.dependentBlockIds
        .map((id) => blockById.get(id))
        .filter((b): b is ReadingBlock => b !== undefined),
    [blockById, neighbors.dependentBlockIds],
  );

  // Show only one subtle special tag when meaningful.
  const specialTag =
    block.editorialClassification === 'essential-precursor'
      ? 'Prelude'
      : block.isUltimateCoreTrunk
        ? 'Ultimate Core'
        : block.priority === 'optional'
          ? 'Optional'
          : null;

  const cardClasses = [
    'block-card',
    `block-card--${laneCssKey}`,
    isCompleted ? 'block-card--completed' : '',
    isSkipped ? 'block-card--skipped' : '',
    block.issueIds.length > 24 ? 'block-card--long' : '',
    isHighlighted ? 'jump-target--active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const progressFillClass = isCompleted
    ? 'progress__fill progress__fill--completed'
    : `progress__fill progress__fill--${laneCssKey}`;

  const blockPrintMarker = getBlockPrintMarker(progress.status);

  return (
    <article
      id={block.id}
      tabIndex={-1}
      className={cardClasses}
      aria-labelledby={headingId}
    >
      <div className="block-card__top">
        <div className="block-card__badges">
          <LaneBadge lane={lane} compact />
          {specialTag && <span className="badge badge--class">{specialTag}</span>}
          {ownedSharedNums.length > 0 && (
            <span className="chip chip--xref block-card__shared-chip">
              Shared · <span className="font-mono">{ownedSharedNums.join(', ')}</span>
            </span>
          )}
        </div>

        <span
          className={
            isCompleted
              ? 'block-card__fraction block-card__fraction--done'
              : isSkipped
                ? 'block-card__fraction block-card__fraction--skipped'
                : 'block-card__fraction'
          }
        >
          {isSkipped
            ? 'Skipped'
            : `${progress.read} / ${progress.total}${isCompleted ? ' ✓' : ''}`}
        </span>
      </div>

      <div className="block-card__heading">
        <h4 id={headingId} className="block-card__title">
          <span className="print-only-inline print-marker" aria-hidden="true">
            {blockPrintMarker}
          </span>
          {block.title}
        </h4>
        <div className="block-card__range">{block.displayRange}</div>
      </div>

      <div
        className="progress__track"
        role="progressbar"
        aria-label={`Progress for ${block.title}`}
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={progressFillClass} style={{ width: `${progress.percent}%` }} />
      </div>

      {block.rationale && <p className="block-card__rationale">{block.rationale}</p>}

      {externalRefGroups.length > 0 && (
        <ul className="block-card__xref-list" aria-label="Related issues read alongside this block">
          {externalRefGroups.map((group) => {
            const firstIssue = issueById.get(group.issueIds[0] ?? '');
            const homeEra = group.homeBlock ? eraById.get(group.homeBlock.eraId) : undefined;
            const eraSuffix =
              homeEra && group.homeBlock && group.homeBlock.eraId !== block.eraId
                ? ` · Era ${homeEra.code}`
                : '';
            const displayText = group.homeBlock
              ? `${firstIssue?.seriesTitle ?? group.homeBlock.title} ${group.labels.join(', ')}`
              : group.labels.join(', ');
            const canJump = Boolean(group.homeBlock && scopedEraIdSet.has(group.homeBlock.eraId));
            const readCount = group.issueIds.filter((id) => readIssueSet.has(id)).length;
            const statusText = group.allRead
              ? '(✓ Read)'
              : readCount > 0
                ? `(${readCount}/${group.issueIds.length} read)`
                : '(Unread)';

            return (
              <li key={group.homeBlock?.id ?? displayText} className="block-card__xref-plain">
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
                  {eraSuffix && <span className="meta-text">{eraSuffix}</span>}
                </span>
                {canJump && group.homeBlock && (
                  <button
                    type="button"
                    className="block-card__xref-jump no-print"
                    onClick={() => onJumpToBlock(group.homeBlock!.id, group.homeBlock!.eraId)}
                  >
                    <span>Jump</span>
                    <span aria-hidden="true">→</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="block-card__actions no-print">
        {isSkipped ? (
          <button
            type="button"
            className="btn btn--secondary btn--compact block-card__action-primary"
            onClick={() => onToggleSkip(block)}
          >
            Restore Block
          </button>
        ) : (
          <button
            type="button"
            className={
              isCompleted
                ? 'btn btn--completed btn--compact block-card__action-primary'
                : 'btn btn--primary btn--compact block-card__action-primary'
            }
            aria-pressed={isCompleted}
            onClick={() => onSetBlockRead(block, !isCompleted)}
          >
            {isCompleted ? '✓ Completed' : 'Mark All Read'}
          </button>
        )}

        <button
          type="button"
          className="btn btn--outline btn--compact"
          aria-expanded={expanded}
          aria-controls={checklistId}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span>{expanded ? 'Hide Issues' : `Issues (${issues.length})`}</span>
          <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
        </button>

        {block.isOptionalSkipAllowed && !isCompleted && !isSkipped && (
          <button
            type="button"
            className="btn btn--ghost btn--compact block-card__skip-btn"
            aria-pressed={isSkipped}
            onClick={() => onToggleSkip(block)}
          >
            Skip
          </button>
        )}
      </div>

      {(prereqBlocks.length > 0 || dependentBlocks.length > 0 || fineOrderGroups.length > 0) && (
        <div className="block-card__footer no-print">
          {prereqBlocks.length > 0 && (
            <div className="block-card__conn-group">
              <span className="block-card__dep-label">After</span>
              {prereqBlocks.map((depBlock) => {
                const inScope = scopedEraIdSet.has(depBlock.eraId);
                return inScope ? (
                  <button
                    key={depBlock.id}
                    type="button"
                    className="conn-pill"
                    onClick={() => onJumpToBlock(depBlock.id, depBlock.eraId)}
                  >
                    {depBlock.title}
                  </button>
                ) : (
                  <span key={depBlock.id} className="conn-pill conn-pill--static">
                    {depBlock.title}
                  </span>
                );
              })}
            </div>
          )}

          {dependentBlocks.length > 0 && (
            <div className="block-card__conn-group">
              <span className="block-card__dep-label">Next</span>
              {dependentBlocks.map((depBlock) => {
                const inScope = scopedEraIdSet.has(depBlock.eraId);
                return inScope ? (
                  <button
                    key={depBlock.id}
                    type="button"
                    className="conn-pill"
                    onClick={() => onJumpToBlock(depBlock.id, depBlock.eraId)}
                  >
                    {depBlock.title}
                  </button>
                ) : (
                  <span key={depBlock.id} className="conn-pill conn-pill--static">
                    {depBlock.title}
                  </span>
                );
              })}
            </div>
          )}

          {fineOrderGroups.length > 0 && (
            <div className="block-card__conn-group">
              {fineOrderGroups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className="block-card__order-link"
                  onClick={() => onOpenFineOrder(group.id)}
                >
                  <span>Crossover Order</span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        id={checklistId}
        className="checklist-panel"
        hidden={!expanded}
        data-print-expand="true"
      >
        <ul
          className={
            issues.length >= 10 ? 'issue-checklist issue-checklist--compact' : 'issue-checklist'
          }
          aria-label={`Issues in ${block.title}`}
        >
          {issues.map((issue) => {
            const isRead = readIssueSet.has(issue.id);
            const checkboxId = `${checklistId}-${issue.id}`;
            const extraLanes = ownedIssueRefLanes.get(issue.id) ?? [];
            const rowClass = [
              'issue-row',
              isRead ? 'issue-row--read' : '',
              isSkipped ? 'issue-row--skipped' : '',
            ]
              .filter(Boolean)
              .join(' ');
            const issuePrintMarker = getIssuePrintMarker(isRead, isSkipped && !isRead);

            return (
              <li key={issue.id} className={rowClass}>
                <label className="check-control screen-only" htmlFor={checkboxId}>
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
                    <span className="print-only-inline print-marker" aria-hidden="true">
                      {issuePrintMarker}
                    </span>
                    <label className="issue-row__label" htmlFor={checkboxId}>
                      {issue.displayLabel}
                    </label>
                    <span className="issue-row__year">{issue.coverYear}</span>
                  </div>

                  {extraLanes.length > 0 && (
                    <div className="issue-row__tags">
                      {extraLanes.map((extraLane) => {
                        const extraCssKey = getLaneCssKey(extraLane.colorToken);
                        return (
                          <span
                            key={extraLane.id}
                            className={`badge badge--lane-${extraCssKey}`}
                            aria-label={`Also in ${extraLane.title}`}
                          >
                            <span
                              className={`lane-shape lane-shape--${extraCssKey}`}
                              aria-hidden="true"
                            />
                            <span className="print-only-inline" aria-hidden="true">
                              {getLanePrintGlyph(extraLane.shape)}
                            </span>
                            <span>{extraLane.shortTitle}</span>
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
      </div>
    </article>
  );
}
