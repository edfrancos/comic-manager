import type { GlobalProgress } from '../domain/types';

export interface HeaderProps {
  title: string;
  globalProgress: GlobalProgress;
  isSearchOpen: boolean;
  searchBarId: string;
  hasActiveFilters: boolean;
  onToggleSearch: () => void;
  onOpenAnalytics: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
}

/**
 * Sleek single-row Obsidian Poster masthead (56px-64px) on mobile and desktop.
 * Uses a minimal 3-track geometric SVG logo mark and zero-overlap >= 44px controls.
 * Accessible names strictly match visible text (WCAG 2.1 SC 2.5.3).
 */
export function Header({
  title,
  globalProgress,
  isSearchOpen,
  searchBarId,
  hasActiveFilters,
  onToggleSearch,
  onOpenAnalytics,
  onOpenBackup,
  onPrint,
}: HeaderProps) {
  const progressFillClass =
    globalProgress.percent === 100
      ? 'progress__fill progress__fill--completed'
      : 'progress__fill progress__fill--bendis';

  return (
    <header className="app-header no-print">
      <div className="app-header__inner">
        <div className="app-header__left">
          <div className="app-header__brand">
            <svg
              className="app-header__logo"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <rect x="2" y="3" width="3.5" height="14" rx="1.75" fill="var(--lane-origins)" />
              <rect x="8.25" y="1.5" width="3.5" height="17" rx="1.75" fill="var(--lane-bendis)" />
              <rect x="14.5" y="4.5" width="3.5" height="11" rx="1.75" fill="var(--lane-hickman)" />
            </svg>
            <div className="app-header__titles">
              <h1 className="app-header__title">
                <span className="app-header__title-short">Marvel Guide</span>
                <span className="app-header__title-long">{title}</span>
              </h1>
              <span
                className="app-header__progress-inline"
                aria-label="Global deduplicated reading progress"
              >
                <span className="font-mono tabular-nums">
                  {globalProgress.read} / {globalProgress.total} read
                </span>
                <span className="app-header__progress-pct font-mono tabular-nums">
                  · {globalProgress.percent}%
                </span>
                <span
                  className="app-header__progress-bar progress__track progress__track--thin"
                  role="progressbar"
                  aria-label="Global reading completion"
                  aria-valuenow={globalProgress.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span
                    className={progressFillClass}
                    style={{ width: `${globalProgress.percent}%` }}
                  />
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="app-header__actions">
          <button
            type="button"
            className={
              isSearchOpen || hasActiveFilters
                ? 'btn btn--secondary btn--compact app-header__action-btn'
                : 'btn btn--ghost btn--compact app-header__action-btn'
            }
            aria-expanded={isSearchOpen}
            aria-controls={searchBarId}
            aria-label="Search"
            onClick={onToggleSearch}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M10.5 10.5L13.5 13.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="app-header__btn-label">Search</span>
          </button>

          <button
            type="button"
            className="btn btn--ghost btn--compact app-header__action-btn"
            aria-label="Stats"
            onClick={onOpenAnalytics}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 13V8M8 13V3M13 13V6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="app-header__btn-label">Stats</span>
          </button>

          <button
            type="button"
            className="btn btn--ghost btn--compact app-header__action-btn"
            aria-label="Backup"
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
            className="btn btn--ghost btn--compact app-header__action-btn"
            aria-label="Print"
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
    </header>
  );
}
