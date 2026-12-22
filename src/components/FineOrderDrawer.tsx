import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FineOrderGroup, Issue, Lane, ReadingBlock } from '../domain/types';
import { LaneBadge } from './LaneBadge';
import { getFineOrderRoleLabel, getLaneCssKey, isStepRequired } from './labels';

type DrawerStepFilter = 'all' | 'unread' | 'required';

export interface FineOrderDrawerProps {
  group: FineOrderGroup | null;
  allGroups: readonly FineOrderGroup[];
  issueById: ReadonlyMap<string, Issue>;
  laneById: ReadonlyMap<string, Lane>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  readIssueSet: ReadonlySet<string>;
  onSelectGroup: (groupId: string) => void;
  onToggleIssue: (issueId: string) => void;
  onMarkIssuesRead: (issueIds: readonly string[], label: string) => void;
  onClose: () => void;
}

/**
 * Level 3 Issue-by-Issue Crossover Drawer:
 * - Vertical colored timeline track rail with circular step nodes.
 * - Highlights the first unread step with a "Next" pill and scrolls it into view on open.
 * - Includes a "Switch Crossover" dropdown across all 8 crossover sequences.
 */
export function FineOrderDrawer({
  group,
  allGroups,
  issueById,
  laneById,
  homeBlockByIssueId,
  readIssueSet,
  onSelectGroup,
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
  const switchSelectId = useId();
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextStepRef = useRef<HTMLLIElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!group) return;

    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
      nextStepRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
    }, 30);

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

  const sortedAllGroups = useMemo(() => {
    return [...allGroups].sort((a, b) => {
      if (a.required !== b.required) return a.required ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
  }, [allGroups]);

  if (!group) return null;

  const totalSteps = enrichedSteps.length;
  const readTotal = enrichedSteps.filter((s) => s.isRead).length;
  const unreadCount = totalSteps - readTotal;
  const requiredSteps = enrichedSteps.filter((s) => s.required);
  const readRequired = requiredSteps.filter((s) => s.isRead).length;
  const percent = totalSteps === 0 ? 0 : Math.round((readTotal / totalSteps) * 100);
  const firstUnreadStepNumber = enrichedSteps.find((s) => !s.isRead)?.step.stepNumber ?? null;

  const visibleSteps = enrichedSteps.filter((item) => {
    if (stepFilter === 'unread') return !item.isRead;
    if (stepFilter === 'required') return item.required;
    return true;
  });

  const targetBulkIds =
    requiredSteps.length > 0
      ? requiredSteps.filter((s) => !s.isRead).map((s) => s.step.issueId)
      : enrichedSteps.filter((s) => !s.isRead).map((s) => s.step.issueId);
  const fillClass =
    percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--bendis';

  return (
    <div className="no-print">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close issue-by-issue order drawer"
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
            <div className="drawer__title-block">
              <div className="drawer__eyebrow-row">
                <span className="eyebrow">Issue-by-Issue Order</span>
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

          <div className="drawer__switch">
            <label htmlFor={switchSelectId} className="sr-only">
              Switch Crossover
            </label>
            <select
              id={switchSelectId}
              className="select"
              value={group.id}
              onChange={(event) => onSelectGroup(event.target.value)}
            >
              {sortedAllGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.required ? '[Required] ' : '[Optional] '}
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="drawer__progress-meta">
            <span>
              {readTotal} / {totalSteps} total read
              {requiredSteps.length > 0 && ` · ${readRequired}/${requiredSteps.length} required`}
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

          <div className="segmented" role="group" aria-label="Filter steps">
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={stepFilter === 'all'}
              onClick={() => setStepFilter('all')}
            >
              All ({totalSteps})
            </button>
            <button
              type="button"
              className="segmented__btn"
              aria-pressed={stepFilter === 'unread'}
              onClick={() => setStepFilter('unread')}
            >
              Unread ({unreadCount})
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
          </div>
        </div>

        <div className="drawer__body">
          {visibleSteps.length === 0 ? (
            <div className="drawer__empty">
              <p className="meta-text">Every step in this filter is already read.</p>
            </div>
          ) : (
            <ol className="drawer-spine" aria-label={`Reading steps for ${group.title}`}>
              {visibleSteps.map(({ step, issue, lane, extraLanes, required, isRead }) => {
                const checkboxId = `fine-step-${group.id}-${step.stepNumber}`;
                const displayLabel = issue?.displayLabel ?? step.issueId;
                const roleLabel = getFineOrderRoleLabel(step.role);
                const isNext = step.stepNumber === firstUnreadStepNumber;
                const laneCssKey = lane ? getLaneCssKey(lane.colorToken) : 'origins';

                return (
                  <li
                    key={`${step.stepNumber}-${step.issueId}`}
                    ref={isNext ? nextStepRef : undefined}
                    className={[
                      'drawer-step',
                      isRead ? 'drawer-step--read' : '',
                      isNext ? 'drawer-step--next' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span
                      className={
                        isRead
                          ? 'drawer-step__dot drawer-step__dot--done'
                          : `drawer-step__dot drawer-step__dot--${laneCssKey}`
                      }
                      aria-hidden="true"
                    />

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

                    <div className="drawer-step__content">
                      <div className="drawer-step__top">
                        <label className="drawer-step__label" htmlFor={checkboxId}>
                          <span className="drawer-step__num">
                            {String(step.stepNumber).padStart(2, '0')}
                          </span>
                          <span>{displayLabel}</span>
                        </label>
                        {isNext && <span className="badge drawer-step__next-pill">Next</span>}
                      </div>

                      <div className="drawer-step__meta">
                        {lane && <LaneBadge lane={lane} compact />}
                        <span className="badge badge--class">{roleLabel}</span>
                        {!required && <span className="badge badge--optional">Optional</span>}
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
          )}
        </div>

        <div className="drawer__footer">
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
                ? 'All Read ✓'
                : requiredSteps.length > 0
                  ? 'Mark Required Read'
                  : 'Mark All Read'}
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--compact"
              onClick={onClose}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
