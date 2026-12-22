import type { Era, GlobalProgress } from '../domain/types';

export interface HeaderProps {
  title: string;
  subtitle: string;
  globalProgress: GlobalProgress;
  activeFocusEra: Era | null;
  onJumpToActiveFocus: () => void;
  onPrint?: () => void;
  onOpenSearch?: () => void;
  onOpenBackup?: () => void;
}

/**
 * Editorial dark archive masthead with a single page <h1>, deduplicated global progress
 * counter across the full ChronologyDataset, and optional action hooks ready for Phase 6.
 */
export function Header({
  title,
  subtitle,
  globalProgress,
  activeFocusEra,
  onJumpToActiveFocus,
  onPrint,
  onOpenSearch,
  onOpenBackup,
}: HeaderProps) {
  const progressFillClass =
    globalProgress.percent === 100 ? 'progress__fill progress__fill--completed' : 'progress__fill progress__fill--progress';

  return (
    <header className="app-header no-print">
      <div className="app-header__inner">
        <div className="app-header__top">
          <div className="app-header__brand">
            <h1 className="app-header__title">{title}</h1>
            <p className="app-header__subtitle">{subtitle}</p>
          </div>

          <div className="app-header__actions">
            {onOpenSearch && (
              <button
                type="button"
                className="btn btn--outline btn--compact"
                onClick={onOpenSearch}
                aria-label="Search and filter reading guide"
              >
                Search
              </button>
            )}
            {onOpenBackup && (
              <button
                type="button"
                className="btn btn--outline btn--compact"
                onClick={onOpenBackup}
                aria-label="Open backup and import/export controls"
              >
                Backup
              </button>
            )}
            {onPrint && (
              <button
                type="button"
                className="btn btn--outline btn--compact"
                onClick={onPrint}
                aria-label="Print checklist or export PDF"
              >
                <span aria-hidden="true">⎙</span>
                <span className="app-header__print-label">Print</span>
              </button>
            )}
          </div>
        </div>

        <div className="app-header__progress-row">
          <div className="global-progress-pill" aria-label="Global deduplicated reading progress">
            <div className="global-progress-pill__meta">
              <span>
                {globalProgress.read} / {globalProgress.total} read
              </span>
              <span className="global-progress-pill__pct">{globalProgress.percent}%</span>
            </div>
            <div
              className="progress__track progress__track--thin"
              role="progressbar"
              aria-label="Global reading completion"
              aria-valuenow={globalProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={progressFillClass}
                style={{ width: `${globalProgress.percent}%` }}
              />
            </div>
          </div>

          {activeFocusEra && (
            <button
              type="button"
              className="btn btn--secondary btn--compact app-header__focus-btn"
              onClick={onJumpToActiveFocus}
              aria-label={`Jump to active focus era ${activeFocusEra.code} ${activeFocusEra.title}`}
            >
              <span className="app-header__focus-label-short">Focus: {activeFocusEra.shortTitle}</span>
              <span className="app-header__focus-label-long">
                Active Focus: {activeFocusEra.shortTitle}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
