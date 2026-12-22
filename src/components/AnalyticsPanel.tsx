import { useEffect, useId, useRef } from 'react';
import type {
  BlockPriority,
  Era,
  EraProgress,
  GlobalProgress,
  IssueClassification,
  Lane,
  LaneProgress,
} from '../domain/types';
import { ConvergenceIcon } from './ConvergenceIcon';
import { LaneBadge } from './LaneBadge';
import { getClassificationLabel, getLaneCssKey } from './labels';

export interface AnalyticsPanelProps {
  isOpen: boolean;
  globalProgress: GlobalProgress;
  allEras: readonly Era[];
  sortedLanes: readonly Lane[];
  eraProgressById: ReadonlyMap<string, EraProgress>;
  laneProgressById: ReadonlyMap<string, LaneProgress>;
  activeEraId: string;
  onJumpToEra: (eraId: string) => void;
  onClose: () => void;
}

const PRIORITY_ORDER: readonly { key: BlockPriority; label: string }[] = [
  { key: 'essential', label: 'Essential' },
  { key: 'recommended', label: 'Recommended' },
  { key: 'optional', label: 'Optional' },
];

const CLASSIFICATION_ORDER: readonly IssueClassification[] = [
  'core',
  'essential-precursor',
  'volume-completion',
  'necessary-tie-in',
  'optional',
];

/**
 * Accessible Progress Analytics modal displaying strictly deduplicated global,
 * lane, priority, classification, and 12-era progress bars.
 */
export function AnalyticsPanel({
  isOpen,
  globalProgress,
  allEras,
  sortedLanes,
  eraProgressById,
  laneProgressById,
  activeEraId,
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
        aria-label="Close reading analytics"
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
            <span className="eyebrow">Reading Analytics</span>
            <h2 id={titleId} className="modal__title">
              Progress Overview
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label="Close progress analytics"
            onClick={onClose}
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="modal__body">
          <section className="analytics-section" aria-label="Global summary">
            <div className="analytics-global-row">
              <div>
                <span className="eyebrow">Deduplicated Global Total</span>
                <div className="analytics-kpi font-mono tabular-nums">
                  {globalProgress.read} / {globalProgress.total}
                  <span className="analytics-kpi__pct"> ({globalProgress.percent}%)</span>
                </div>
              </div>
              <div className="analytics-counts font-mono tabular-nums">
                <span>{globalProgress.completedBlocks} completed blocks</span>
                <span>{globalProgress.inProgressBlocks} in progress</span>
                <span>{globalProgress.skippedBlocks} skipped</span>
              </div>
            </div>
            <div
              className="progress__track"
              role="progressbar"
              aria-label="Overall saga reading completion"
              aria-valuenow={globalProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={
                  globalProgress.percent === 100
                    ? 'progress__fill progress__fill--completed'
                    : 'progress__fill progress__fill--progress'
                }
                style={{ width: `${globalProgress.percent}%` }}
              />
            </div>
            <p className="meta-text">
              Cross-lane shared canonical issues count once in the global total and once within
              each lane breakdown.
            </p>
            {globalProgress.preservedUnknownCount > 0 && (
              <p className="meta-text">
                {globalProgress.preservedUnknownCount} unrecognized legacy ID
                {globalProgress.preservedUnknownCount === 1 ? '' : 's'} preserved for compatibility.
              </p>
            )}
          </section>

          <section className="analytics-section" aria-label="Progress by lane">
            <h3 className="eyebrow">By Reading Lane</h3>
            <div className="analytics-list">
              {sortedLanes.map((lane) => {
                const lp = laneProgressById.get(lane.id);
                if (!lp) return null;
                const cssKey = getLaneCssKey(lane.colorToken);
                return (
                  <div key={lane.id} className="analytics-row">
                    <div className="analytics-row__header">
                      <LaneBadge lane={lane} />
                      <span className="font-mono tabular-nums meta-text">
                        {lp.read} / {lp.total} ({lp.percent}%) · {lp.completedBlocks}/
                        {lp.totalBlocks} blocks
                      </span>
                    </div>
                    <div
                      className="progress__track"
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

          <div className="analytics-two-col">
            <section className="analytics-section" aria-label="Progress by priority">
              <h3 className="eyebrow">By Priority Tier</h3>
              <div className="analytics-list">
                {PRIORITY_ORDER.map(({ key, label }) => {
                  const pp = globalProgress.byPriority[key];
                  return (
                    <div key={key} className="analytics-row">
                      <div className="analytics-row__header">
                        <span className="analytics-row__label">{label}</span>
                        <span className="font-mono tabular-nums meta-text">
                          {pp.read} / {pp.total} ({pp.percent}%)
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

            <section className="analytics-section" aria-label="Progress by editorial classification">
              <h3 className="eyebrow">By Classification</h3>
              <div className="analytics-list">
                {CLASSIFICATION_ORDER.map((cls) => {
                  const cp = globalProgress.byClassification[cls];
                  return (
                    <div key={cls} className="analytics-row">
                      <div className="analytics-row__header">
                        <span className="analytics-row__label">{getClassificationLabel(cls)}</span>
                        <span className="font-mono tabular-nums meta-text">
                          {cp.read} / {cp.total} ({cp.percent}%)
                        </span>
                      </div>
                      <div className="progress__track progress__track--thin" aria-hidden="true">
                        <div
                          className={
                            cp.percent === 100
                              ? 'progress__fill progress__fill--completed'
                              : 'progress__fill progress__fill--progress'
                          }
                          style={{ width: `${cp.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="analytics-section" aria-label="Progress by era">
            <h3 className="eyebrow">All {allEras.length} Eras (Click to Jump)</h3>
            <ul className="analytics-era-chart">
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
                          ? 'analytics-era-btn analytics-era-btn--active'
                          : 'analytics-era-btn'
                      }
                      onClick={() => {
                        onJumpToEra(era.id);
                        onClose();
                      }}
                    >
                      <span className="analytics-era-btn__title">
                        <span className="font-mono meta-text">{era.code}</span>
                        <span>{era.shortTitle}</span>
                        {era.convergenceIds.length > 0 && <ConvergenceIcon size={12} />}
                      </span>
                      <span className="analytics-era-btn__bar-wrap" aria-hidden="true">
                        <span className="progress__track progress__track--thin">
                          <span
                            className={
                              pct === 100
                                ? 'progress__fill progress__fill--completed'
                                : 'progress__fill progress__fill--progress'
                            }
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                      </span>
                      <span className="font-mono tabular-nums meta-text analytics-era-btn__nums">
                        {read}/{total} ({pct}%)
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary btn--compact" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
