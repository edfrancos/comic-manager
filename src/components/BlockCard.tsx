import { useId, useMemo, useState } from 'react';
import type {
  BlockNeighbors,
  BlockProgress,
  Era,
  FineOrderGroup,
  Issue,
  Lane,
  ReadingBlock,
  SharedLaneRef,
} from '../domain/types';
import { ConvergenceIcon } from './ConvergenceIcon';
import { LaneBadge } from './LaneBadge';
import {
  getBlockPrintMarker,
  getClassificationLabel,
  getIssuePrintMarker,
  getLaneCssKey,
  getLanePrintGlyph,
  getStatusCssKey,
  getStatusIcon,
  getStatusLabel,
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
 * Depth-2 Reading Block Card adhering to Editorial Dark Archive rules:
 * - Zero nested bordered cards; interior sections separate via hairlines.
 * - Cross-lane shared references link to canonical home blocks without duplicating issue rows.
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
  const statusCssKey = getStatusCssKey(progress.status);
  const isCompleted = progress.status === 'completed';
  const isSkipped = progress.isSkipped;

  const ownedIssueIdSet = useMemo(() => new Set(block.issueIds), [block.issueIds]);

  // Split sharedLaneRefs into owned (canonical issues living in this card) vs external (linked home card elsewhere).
  const { ownedRefsByLane, ownedIssueRefLanes, externalRefs } = useMemo(() => {
    const byLane = new Map<string, { lane: Lane; refs: SharedLaneRef[] }>();
    const issueRefLanes = new Map<string, Lane[]>();
    const external: Array<{ ref: SharedLaneRef; targetLane?: Lane; homeBlock?: ReadingBlock }> = [];

    for (const ref of block.sharedLaneRefs ?? []) {
      const targetLane = laneById.get(ref.laneId);
      if (ownedIssueIdSet.has(ref.issueId)) {
        if (targetLane) {
          const existing = byLane.get(ref.laneId);
          if (existing) {
            existing.refs.push(ref);
          } else {
            byLane.set(ref.laneId, { lane: targetLane, refs: [ref] });
          }

          const lanesForIssue = issueRefLanes.get(ref.issueId) ?? [];
          if (!lanesForIssue.some((l) => l.id === targetLane.id)) {
            issueRefLanes.set(ref.issueId, [...lanesForIssue, targetLane]);
          }
        }
      } else {
        external.push({
          ref,
          targetLane,
          homeBlock: homeBlockByIssueId.get(ref.issueId),
        });
      }
    }

    return {
      ownedRefsByLane: [...byLane.values()],
      ownedIssueRefLanes: issueRefLanes,
      externalRefs: external,
    };
  }, [block.sharedLaneRefs, homeBlockByIssueId, laneById, ownedIssueIdSet]);

  const issueByIdLocal = useMemo(() => {
    const map = new Map<string, Issue>();
    for (const issue of issues) {
      map.set(issue.id, issue);
    }
    return map;
  }, [issues]);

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
    : 'progress__fill progress__fill--progress';

  const blockPrintMarker = getBlockPrintMarker(progress.status);
  const classLabel = getClassificationLabel(block.editorialClassification);

  return (
    <article
      id={block.id}
      tabIndex={-1}
      className={cardClasses}
      aria-labelledby={headingId}
    >
      <div className="block-card__meta-row">
        <div className="block-card__badges">
          <LaneBadge lane={lane} compact />
          <span className="badge badge--class">{classLabel}</span>
          {block.isUltimateCoreTrunk && (
            <span className="badge badge--class">Bounded Trunk</span>
          )}
          {block.priority === 'optional' && (
            <span className="badge badge--optional">Optional</span>
          )}
        </div>

        <span className={`badge badge--state-${statusCssKey}`}>
          <span className="screen-only" aria-hidden="true">
            {getStatusIcon(progress.status)}
          </span>
          <span>{getStatusLabel(progress.status)}</span>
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

      {ownedRefsByLane.length > 0 && (
        <div className="block-card__badges" aria-label="Shared cross-lane canonical issues">
          {ownedRefsByLane.map(({ lane: refLane, refs }) => {
            const refNums = refs
              .map((r) => {
                const found = issueByIdLocal.get(r.issueId);
                return found ? `#${found.issueNumber}` : r.issueId;
              })
              .join(', ');
            return (
              <span key={refLane.id} className="chip chip--xref">
                <ConvergenceIcon size={12} />
                <span>
                  Shared with {refLane.shortTitle} · <span className="font-mono">{refNums}</span>
                </span>
              </span>
            );
          })}
        </div>
      )}

      {externalRefs.length > 0 && (
        <div className="block-card__xref" aria-label="Linked canonical issues housed in another block">
          <div className="block-card__xref-header">
            <ConvergenceIcon size={12} />
            <span>Referenced canonical issues (counted once in home block)</span>
          </div>
          <ul className="block-card__xref-list">
            {externalRefs.map(({ ref, targetLane, homeBlock }) => {
              const isRefRead = readIssueSet.has(ref.issueId);
              const refIssue = issueById.get(ref.issueId);
              const homeEra = homeBlock ? eraById.get(homeBlock.eraId) : undefined;
              const canJump = Boolean(homeBlock && scopedEraIdSet.has(homeBlock.eraId));

              return (
                <li key={`${ref.issueId}-${ref.laneId}`} className="block-card__xref-item">
                  <div className="block-card__xref-label">
                    <span
                      className={
                        isRefRead
                          ? 'block-card__xref-status block-card__xref-status--read'
                          : 'block-card__xref-status'
                      }
                      aria-label={isRefRead ? 'Read' : 'Unread'}
                    >
                      {isRefRead ? '✓ Read' : '○ Unread'}
                    </span>
                    {refIssue && (
                      <span className="block-card__xref-issue">{refIssue.displayLabel}</span>
                    )}
                    <span className="meta-text">
                      <span className="print-only-inline" aria-hidden="true">
                        → Listed under{' '}
                      </span>
                      {ref.label}
                    </span>
                    {targetLane && <LaneBadge lane={targetLane} compact />}
                  </div>

                  {canJump && homeBlock ? (
                    <button
                      type="button"
                      className="block-card__xref-jump no-print"
                      onClick={() => onJumpToBlock(homeBlock.id, homeBlock.eraId)}
                    >
                      <span>
                        Go to {homeEra ? `Era ${homeEra.code}` : 'home card'}
                      </span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    homeBlock && (
                      <span className="dep-static">
                        In {homeEra ? `Era ${homeEra.code}` : 'another era'}
                      </span>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="progress">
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
        <span className="progress__label">
          {progress.read} / {progress.total} read
        </span>
      </div>

      {block.rationale && <p className="block-card__rationale">{block.rationale}</p>}

      {(prereqBlocks.length > 0 || dependentBlocks.length > 0) && (
        <div className="block-card__deps no-print">
          {prereqBlocks.length > 0 && (
            <div className="block-card__dep-group">
              <span className="block-card__dep-label">After:</span>
              {prereqBlocks.map((depBlock) => {
                const depEra = eraById.get(depBlock.eraId);
                const inScope = scopedEraIdSet.has(depBlock.eraId);
                return inScope ? (
                  <button
                    key={depBlock.id}
                    type="button"
                    className="dep-link"
                    onClick={() => onJumpToBlock(depBlock.id, depBlock.eraId)}
                  >
                    {depBlock.title}
                  </button>
                ) : (
                  <span key={depBlock.id} className="dep-static">
                    {depBlock.title}
                    {depEra ? ` (Era ${depEra.code})` : ''}
                  </span>
                );
              })}
            </div>
          )}

          {dependentBlocks.length > 0 && (
            <div className="block-card__dep-group">
              <span className="block-card__dep-label">Next:</span>
              {dependentBlocks.map((depBlock) => {
                const depEra = eraById.get(depBlock.eraId);
                const inScope = scopedEraIdSet.has(depBlock.eraId);
                return inScope ? (
                  <button
                    key={depBlock.id}
                    type="button"
                    className="dep-link"
                    onClick={() => onJumpToBlock(depBlock.id, depBlock.eraId)}
                  >
                    {depBlock.title}
                  </button>
                ) : (
                  <span key={depBlock.id} className="dep-static">
                    {depBlock.title}
                    {depEra ? ` (Era ${depEra.code})` : ''}
                  </span>
                );
              })}
            </div>
          )}
        </div>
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
                ? 'btn btn--secondary btn--compact block-card__action-primary'
                : 'btn btn--primary btn--compact block-card__action-primary'
            }
            aria-pressed={isCompleted}
            onClick={() => onSetBlockRead(block, !isCompleted)}
          >
            {isCompleted ? 'Mark Unread' : 'Mark Block Read'}
          </button>
        )}

        {block.isOptionalSkipAllowed && !isSkipped && (
          <button
            type="button"
            className="btn btn--outline btn--compact"
            aria-pressed={isSkipped}
            onClick={() => onToggleSkip(block)}
          >
            Skip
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

        {fineOrderGroups.map((group) => (
          <button
            key={group.id}
            type="button"
            className="btn btn--secondary btn--compact block-card__crossover-btn"
            onClick={() => onOpenFineOrder(group.id)}
          >
            <span>Open Crossover Order</span>
            <span aria-hidden="true">→</span>
          </button>
        ))}
      </div>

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
                            aria-label={`Also referenced in ${extraLane.title}`}
                          >
                            <span
                              className={`lane-shape lane-shape--${extraCssKey}`}
                              aria-hidden="true"
                            />
                            <span className="print-only-inline" aria-hidden="true">
                              {getLanePrintGlyph(extraLane.shape)}
                            </span>
                            <span>Also {extraLane.shortTitle}</span>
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
