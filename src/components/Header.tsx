import type { Era, GlobalProgress } from '../domain/types';

export interface HeaderProps {
  title: string;
  subtitle: string;
  globalProgress: GlobalProgress;
  activeFocusEra: Era | null;
  isSearchOpen: boolean;
  searchBarId: string;
  hasActiveFilters: boolean;
  onJumpToActiveFocus: () => void;
  onToggleSearch: () => void;
  onOpenAnalytics: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
}

/**
 * Editorial dark archive masthead with a single page <h1>, deduplicated global progress
 * counter across the full ChronologyDataset, and compact >= 44px controls (zero 390px overflow).
 */
export function Header({
  title,
  subtitle,
  globalProgress,
  activeFocusEra,
  isSearchOpen,
  searchBarId,
  hasActiveFilters,
  onJumpToActiveFocus,
  onToggleSearch,
  onOpenAnalytics,
  onOpenBackup,
  onPrint,
}: HeaderProps) {
  const progressFillClass =
    globalProgress.percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--progress';

  return (
    <header className="app-header no-print">
      <div className="app-header__inner">
        <div className="app-header__top">
          <div className="app-header__brand">
            <h1 className="app-header__title">{title}</h1>
            <p className="app-header__subtitle">{subtitle}</p>
          </div>

          <div className="app-header__actions">
            <button
              type="button"
              className={
                isSearchOpen || hasActiveFilters
                  ? 'btn btn--secondary btn--compact app-header__action-btn'
                  : 'btn btn--outline btn--compact app-header__action-btn'
              }
              aria-expanded={isSearchOpen}
              aria-controls={searchBarId}
              aria-label="Search and filter reading guide"
              onClick={onToggleSearch}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="app-header__btn-label">Search</span>
            </button>

            <button
              type="button"
              className="btn btn--outline btn--compact app-header__action-btn"
              aria-label="Open reading progress analytics"
              onClick={onOpenAnalytics}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 13V8M8 13V3M13 13V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="app-header__btn-label">Analytics</span>
            </button>

            <button
              type="button"
              className="btn btn--outline btn--compact app-header__action-btn"
              aria-label="Open backup, import, export, and reset controls"
              onClick={onOpenBackup}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 2.5V9.5M8 9.5L5.25 6.75M8 9.5L10.75 6.75M2.5 11.5V12.5C2.5 13.05 2.95 13.5 3.5 13.5H12.5C13.05 13.5 13.5 13.05 13.5 12.5V11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="app-header__btn-label">Backup</span>
            </button>

            <button
              type="button"
              className="btn btn--outline btn--compact app-header__action-btn"
              aria-label="Print checklist or save PDF"
              onClick={onPrint}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M4.5 5.5V2.5H11.5V5.5M4.5 11.5H3C2.45 11.5 2 11.05 2 10.5V7C2 6.45 2.45 6 3 6H13C13.55 6 14 6.45 14 7V10.5C14 11.05 13.55 11.5 13 11.5H11.5M4.5 9.5H11.5V13.5H4.5V9.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="app-header__btn-label">Print</span>
            </button>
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
              <span className="app-header__focus-label-short">
                Focus: {activeFocusEra.shortTitle}
              </span>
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
