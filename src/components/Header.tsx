import type { GlobalProgress } from '../domain/types';
import type { MainNavTab } from './MobileBottomNav';

export interface HeaderProps {
  activeTab: MainNavTab;
  globalProgress: GlobalProgress;
  onSelectTab: (tab: MainNavTab) => void;
  onOpenAnalytics: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
}

/**
 * Floating graphic-novel masthead (NO left sidebar):
 * - Desktop (>= 768px): 56px bar with emblem + <h1> Marvel Saga, center pill tabs
 *   (Saga | Timeline | Search), and compact progress pill + Stats / Backup / Print.
 * - Mobile (< 768px): ultra-clean 52px bar with Marvel Saga + compact progress pill.
 */
export function Header({
  activeTab,
  globalProgress,
  onSelectTab,
  onOpenAnalytics,
  onOpenBackup,
  onPrint,
}: HeaderProps) {
  return (
    <header className="top-nav no-print">
      <div className="top-nav__inner">
        <div className="top-nav__brand">
          <svg
            className="top-nav__logo"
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
          <h1 className="top-nav__title">Marvel Saga</h1>
        </div>

        <nav className="top-nav__tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={activeTab === 'saga' ? 'top-nav__tab top-nav__tab--active' : 'top-nav__tab'}
            aria-current={activeTab === 'saga' ? 'page' : undefined}
            onClick={() => onSelectTab('saga')}
          >
            Saga
          </button>
          <button
            type="button"
            className={
              activeTab === 'timeline' ? 'top-nav__tab top-nav__tab--active' : 'top-nav__tab'
            }
            aria-current={activeTab === 'timeline' ? 'page' : undefined}
            onClick={() => onSelectTab('timeline')}
          >
            Timeline
          </button>
          <button
            type="button"
            className={
              activeTab === 'search' ? 'top-nav__tab top-nav__tab--active' : 'top-nav__tab'
            }
            aria-current={activeTab === 'search' ? 'page' : undefined}
            onClick={() => onSelectTab('search')}
          >
            Search
          </button>
        </nav>

        <div className="top-nav__right">
          <div className="top-nav__progress" aria-label="Global reading progress">
            <span className="font-mono tabular-nums">
              {globalProgress.read} / {globalProgress.total}
            </span>
            <span className="top-nav__progress-sep font-mono tabular-nums">
              · {globalProgress.percent}%
            </span>
          </div>

          <div className="top-nav__tools">
            <button
              type="button"
              className="btn btn--ghost btn--compact top-nav__tool-btn"
              onClick={onOpenAnalytics}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3 13V8M8 13V3M13 13V6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span>Stats</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--compact top-nav__tool-btn"
              onClick={onOpenBackup}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 2.5V9.5M8 9.5L5.25 6.75M8 9.5L10.75 6.75M2.5 11.5V12.5C2.5 13.05 2.95 13.5 3.5 13.5H12.5C13.05 13.5 13.5 13.05 13.5 12.5V11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Backup</span>
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--compact top-nav__tool-btn"
              onClick={onPrint}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M4.5 5.5V2.5H11.5V5.5M4.5 11.5H3C2.45 11.5 2 11.05 2 10.5V7C2 6.45 2.45 6 3 6H13C13.55 6 14 6.45 14 7V10.5C14 11.05 13.55 11.5 13 11.5H11.5M4.5 9.5H11.5V13.5H4.5V9.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Print</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
