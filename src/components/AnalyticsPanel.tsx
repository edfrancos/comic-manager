import { useEffect, useId, useRef } from 'react';
import type {
  Act,
  BlockPriority,
  Era,
  EraProgress,
  GlobalProgress,
  Lane,
  LaneProgress,
  ProgressSummary,
} from '../domain/types';
import { LaneBadge } from './LaneBadge';
import { getLaneCssKey } from './labels';

export interface AnalyticsPanelProps {
  isOpen: boolean;
  globalProgress: GlobalProgress;
  acts: readonly Act[];
  actProgressById: ReadonlyMap<string, ProgressSummary>;
  allEras: readonly Era[];
  sortedLanes: readonly Lane[];
  eraProgressById: ReadonlyMap<string, EraProgress>;
  laneProgressById: ReadonlyMap<string, LaneProgress>;
  activeEraId: string;
  onJumpToAct: (actId: string) => void;
  onJumpToEra: (eraId: string) => void;
  onClose: () => void;
}

const PRIORITY_ORDER: readonly { key: BlockPriority; label: string }[] = [
  { key: 'essential', label: 'Essential' },
  { key: 'recommended', label: 'Recommended' },
  { key: 'optional', label: 'Optional' },
];

/**
 * Plain-English Stats modal featuring deduplicated global total, 4 Act bars,
 * 3 Track bars, Priority bars, and clickable 16-Chapter progress grid.
 */
export function AnalyticsPanel({
  isOpen,
  globalProgress,
  acts,
  actProgressById,
  allEras,
  sortedLanes,
  eraProgressById,
  laneProgressById,
  activeEraId,
  onJumpToAct,
  onJumpToEra,
  onClose,
}: AnalyticsPanelProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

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

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="no-print">
      <button
        type="button"
        className="modal-backdrop"
        aria-label="Close stats"
        tabIndex={-1}
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        className="modal modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal__header">
          <div>
            <span className="eyebrow">Reading Progress</span>
            <h2 id={titleId} className="modal__title">
              Stats
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="modal__body">
          <section className="analytics-section" aria-label="Overall progress">
            <div className="analytics-global-row">
              <div>
                <span className="eyebrow">Total Issues Read</span>
                <div className="analytics-kpi font-mono tabular-nums">
                  {globalProgress.read} / {globalProgress.total}
                  <span className="analytics-kpi__pct"> ({globalProgress.percent}%)</span>
                </div>
              </div>
              <div className="analytics-counts font-mono tabular-nums">
                <span>{globalProgress.completedBlocks} completed</span>
                <span>{globalProgress.inProgressBlocks} in progress</span>
                <span>{globalProgress.skippedBlocks} skipped</span>
              </div>
            </div>
            <div
              className="progress__track"
              role="progressbar"
              aria-label="Overall reading completion"
              aria-valuenow={globalProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={
                  globalProgress.percent === 100
                    ? 'progress__fill progress__fill--completed'
                    : 'progress__fill progress__fill--bendis'
                }
                style={{ width: `${globalProgress.percent}%` }}
              />
            </div>
            <p className="meta-text">
              Shared issues count once in your total, even when referenced on another track.
            </p>
          </section>

          {acts.length > 0 && (
            <section className="analytics-section" aria-label="Progress by act">
              <h3 className="eyebrow">By Story Act ({acts.length})</h3>
              <ul className="analytics-list">
                {acts.map((act) => {
                  const ap = actProgressById.get(act.id);
                  if (!ap) return null;
                  return (
                    <li key={act.id}>
                      <button
                        type="button"
                        className="analytics-act-btn"
                        onClick={() => {
                          onJumpToAct(act.id);
                          onClose();
                        }}
                      >
                        <div className="analytics-row__header">
                          <span className="analytics-row__label">
                            <span className="font-mono meta-text">ACT {act.romanNumeral}</span>{' '}
                            {act.title}
                          </span>
                          <span className="font-mono tabular-nums meta-text">
                            {ap.read} / {ap.total} ({ap.percent}%)
                          </span>
                        </div>
                        <div className="progress__track progress__track--thin" aria-hidden="true">
                          <div
                            className={
                              ap.percent === 100
                                ? 'progress__fill progress__fill--completed'
                                : 'progress__fill progress__fill--bendis'
                            }
                            style={{ width: `${ap.percent}%` }}
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <div className="analytics-two-col">
            <section className="analytics-section" aria-label="Progress by track">
              <h3 className="eyebrow">By Storyline Track</h3>
              <div className="analytics-list">
                {sortedLanes.map((lane) => {
                  const lp = laneProgressById.get(lane.id);
                  if (!lp) return null;
                  const cssKey = getLaneCssKey(lane.colorToken);
                  return (
                    <div key={lane.id} className="analytics-row">
                      <div className="analytics-row__header">
                        <LaneBadge lane={lane} compact />
                        <span className="font-mono tabular-nums meta-text">
                          {lp.read} / {lp.total}
                        </span>
                      </div>
                      <div
                        className="progress__track progress__track--thin"
                        role="progressbar"
                        aria-label={`${lane.title} progress`}
                        aria-valuenow={lp.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={`progress__fill progress__fill--${cssKey}`}
                          style={{ width: `${lp.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="analytics-section" aria-label="Progress by priority">
              <h3 className="eyebrow">By Priority</h3>
              <div className="analytics-list">
                {PRIORITY_ORDER.map(({ key, label }) => {
                  const pp = globalProgress.byPriority[key];
                  return (
                    <div key={key} className="analytics-row">
                      <div className="analytics-row__header">
                        <span className="analytics-row__label">{label}</span>
                        <span className="font-mono tabular-nums meta-text">
                          {pp.read} / {pp.total}
                        </span>
                      </div>
                      <div className="progress__track progress__track--thin" aria-hidden="true">
                        <div
                          className={
                            pp.percent === 100
                              ? 'progress__fill progress__fill--completed'
                              : 'progress__fill progress__fill--progress'
                          }
                          style={{ width: `${pp.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="analytics-section" aria-label="Progress by chapter">
            <h3 className="eyebrow">All {allEras.length} Chapters</h3>
            <ul className="analytics-chapter-grid">
              {allEras.map((era) => {
                const ep = eraProgressById.get(era.id);
                const read = ep?.read ?? 0;
                const total = ep?.total ?? 0;
                const pct = ep?.percent ?? 0;
                const isActive = era.id === activeEraId;

                return (
                  <li key={era.id}>
                    <button
                      type="button"
                      className={
                        isActive
                          ? 'analytics-chapter-tile analytics-chapter-tile--active'
                          : 'analytics-chapter-tile'
                      }
                      onClick={() => {
                        onJumpToEra(era.id);
                        onClose();
                      }}
                    >
                      <div className="analytics-row__header">
                        <span className="font-mono meta-text">{era.code}</span>
                        <span className="font-mono tabular-nums meta-text">
                          {read}/{total}
                        </span>
                      </div>
                      <span className="analytics-chapter-tile__name">{era.shortTitle}</span>
                      <div className="progress__track progress__track--thin" aria-hidden="true">
                        <div
                          className={
                            pct === 100
                              ? 'progress__fill progress__fill--completed'
                              : 'progress__fill progress__fill--bendis'
                          }
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary btn--compact" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
