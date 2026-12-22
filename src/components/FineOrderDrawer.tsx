import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FineOrderGroup, Issue, Lane, ReadingBlock } from '../domain/types';
import { LaneBadge } from './LaneBadge';
import { getFineOrderRoleLabel, isStepRequired } from './labels';

type DrawerStepFilter = 'all' | 'required' | 'core-event';

export interface FineOrderDrawerProps {
  group: FineOrderGroup | null;
  issueById: ReadonlyMap<string, Issue>;
  laneById: ReadonlyMap<string, Lane>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  readIssueSet: ReadonlySet<string>;
  onToggleIssue: (issueId: string) => void;
  onMarkIssuesRead: (issueIds: readonly string[], label: string) => void;
  onClose: () => void;
}

/**
 * Level 3 Fine Issue-by-Issue Crossover Drawer:
 * - Supports all 8 fineOrderGroups (4 required + 4 optional clearly badged).
 * - Accessible modal dialog with focus trap, Escape dismissal, and opener focus restoration.
 */
export function FineOrderDrawer({
  group,
  issueById,
  laneById,
  homeBlockByIssueId,
  readIssueSet,
  onToggleIssue,
  onMarkIssuesRead,
  onClose,
}: FineOrderDrawerProps) {
  const [filterState, setFilterState] = useState<{
    groupId: string | null;
    value: DrawerStepFilter;
  }>({ groupId: group?.id ?? null, value: 'all' });
  const stepFilter: DrawerStepFilter =
    filterState.groupId === (group?.id ?? null) ? filterState.value : 'all';
  const setStepFilter = (value: DrawerStepFilter) => {
    setFilterState({ groupId: group?.id ?? null, value });
  };
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!group) return;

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

      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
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
  }, [group, onClose]);

  const enrichedSteps = useMemo(() => {
    if (!group) return [];
    return [...group.steps]
      .sort((a, b) => a.stepNumber - b.stepNumber)
      .map((step) => {
        const issue = issueById.get(step.issueId);
        const homeBlock = homeBlockByIssueId.get(step.issueId);
        const primaryLaneId = homeBlock?.laneId ?? issue?.laneIds[0];
        const lane = primaryLaneId ? laneById.get(primaryLaneId) : undefined;
        const required = issue ? isStepRequired(issue.classification) : group.required;
        const isRead = readIssueSet.has(step.issueId);
        const extraLanes = (issue?.laneIds ?? [])
          .filter((id) => id !== primaryLaneId)
          .map((id) => laneById.get(id))
          .filter((l): l is Lane => l !== undefined);

        return {
          step,
          issue,
          lane,
          extraLanes,
          required,
          isRead,
        };
      });
  }, [group, homeBlockByIssueId, issueById, laneById, readIssueSet]);

  if (!group) return null;

  const totalSteps = enrichedSteps.length;
  const readTotal = enrichedSteps.filter((s) => s.isRead).length;
  const requiredSteps = enrichedSteps.filter((s) => s.required);
  const readRequired = requiredSteps.filter((s) => s.isRead).length;
  const coreEventSteps = enrichedSteps.filter((s) => s.step.role === 'core-event');
  const percent = totalSteps === 0 ? 0 : Math.round((readTotal / totalSteps) * 100);

  const visibleSteps = enrichedSteps.filter((item) => {
    if (stepFilter === 'required') return item.required;
    if (stepFilter === 'core-event') return item.step.role === 'core-event';
    return true;
  });

  const targetBulkIds =
    requiredSteps.length > 0
      ? requiredSteps.filter((s) => !s.isRead).map((s) => s.step.issueId)
      : enrichedSteps.filter((s) => !s.isRead).map((s) => s.step.issueId);
  const fillClass =
    percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--progress';

  return (
    <div className="no-print">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close fine crossover order drawer"
        tabIndex={-1}
        onClick={onClose}
      />

      <div
        ref={drawerRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="drawer__header">
          <div className="drawer__title-row">
            <div>
              <div className="drawer__eyebrow-row">
                <span className="eyebrow">Fine Crossover Order</span>
                <span className={group.required ? 'badge badge--required' : 'badge badge--optional'}>
                  {group.required ? 'Required' : 'Optional'}
                </span>
              </div>
              <h2 id={titleId} className="drawer__title">
                {group.title}
              </h2>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              className="btn btn--ghost btn--icon"
              aria-label="Close drawer"
              onClick={onClose}
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>

          <p className="drawer__summary">{group.summary}</p>

          <div className="drawer__progress-meta">
            <span>
              {readRequired} / {requiredSteps.length} required · {readTotal} / {totalSteps} total
              read
            </span>
            <span>{percent}%</span>
          </div>

          <div
            className="progress__track progress__track--thin"
            role="progressbar"
            aria-label={`Progress for ${group.title}`}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={fillClass} style={{ width: `${percent}%` }} />
          </div>

          <div className="segmented" role="group" aria-label="Filter crossover steps">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={stepFilter === 'all'}
              onClick={() => setStepFilter('all')}
            >
              All ({totalSteps})
            </button>
            {requiredSteps.length > 0 && requiredSteps.length < totalSteps && (
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={stepFilter === 'required'}
                onClick={() => setStepFilter('required')}
              >
                Required ({requiredSteps.length})
              </button>
            )}
            {coreEventSteps.length > 0 && coreEventSteps.length < totalSteps && (
              <button
                type="button"
                className="segmented__btn"
                aria-pressed={stepFilter === 'core-event'}
                onClick={() => setStepFilter('core-event')}
              >
                Main Event ({coreEventSteps.length})
              </button>
            )}
          </div>
        </div>

        <div className="drawer__body">
          <ol aria-label={`Reading steps for ${group.title}`}>
            {visibleSteps.map(({ step, issue, lane, extraLanes, required, isRead }) => {
              const checkboxId = `fine-step-${group.id}-${step.stepNumber}`;
              const displayLabel = issue?.displayLabel ?? step.issueId;
              const roleLabel = getFineOrderRoleLabel(step.role);

              return (
                <li
                  key={`${step.stepNumber}-${step.issueId}`}
                  className={isRead ? 'crossover-step crossover-step--read' : 'crossover-step'}
                >
                  <span className="crossover-step__num">
                    {String(step.stepNumber).padStart(2, '0')}
                  </span>

                  <label className="check-control" htmlFor={checkboxId}>
                    <input
                      id={checkboxId}
                      type="checkbox"
                      className="check-control__input"
                      checked={isRead}
                      onChange={() => onToggleIssue(step.issueId)}
                    />
                    <span className="check-control__box" aria-hidden="true">
                      {isRead ? '✓' : ''}
                    </span>
                  </label>

                  <div className="crossover-step__content">
                    <div className="crossover-step__top">
                      <label className="crossover-step__label" htmlFor={checkboxId}>
                        {displayLabel}
                      </label>
                      <span className={required ? 'badge badge--required' : 'badge badge--optional'}>
                        {required ? 'Required' : 'Optional'}
                      </span>
                    </div>

                    <div className="crossover-step__meta">
                      <span className="badge badge--class">{roleLabel}</span>
                      {lane && <LaneBadge lane={lane} compact />}
                      {extraLanes.map((extra) => (
                        <LaneBadge key={extra.id} lane={extra} compact prefix="Also" />
                      ))}
                    </div>

                    {step.note && <p className="meta-text">{step.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="drawer__footer">
          <p className="drawer__footer-hint">
            Synced live with Level 2 reading blocks and deduplicated global totals.
          </p>
          <div className="drawer__footer-actions">
            <button
              type="button"
              className="btn btn--primary btn--compact"
              disabled={targetBulkIds.length === 0}
              onClick={() =>
                onMarkIssuesRead(
                  targetBulkIds,
                  requiredSteps.length > 0 ? `${group.title} (required)` : group.title,
                )
              }
            >
              {targetBulkIds.length === 0
                ? 'All Required Read'
                : requiredSteps.length > 0
                  ? 'Mark Required Read'
                  : 'Mark All Read'}
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--compact"
              onClick={onClose}
            >
              Done / Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
