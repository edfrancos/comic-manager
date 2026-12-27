import { useEffect, useId, useRef } from 'react';
import type { FineOrderGroup } from '../domain/types';
import { getShortGroupTitle } from './labels';

export type MainNavTab = 'saga' | 'timeline' | 'search';

export interface MobileBottomNavProps {
  activeTab: MainNavTab;
  isMoreOpen: boolean;
  allCrossovers: readonly FineOrderGroup[];
  readIssueSet: ReadonlySet<string>;
  onContinue: () => void;
  onSelectTab: (tab: MainNavTab) => void;
  onToggleMore: () => void;
  onCloseMore: () => void;
  onOpenStats: () => void;
  onOpenBackup: () => void;
  onPrint: () => void;
  onOpenCrossover: (groupId: string) => void;
}

/**
 * Mobile-only fixed glass bottom dock (< 768px) with 5 >= 44px touch targets
 * and an accessible "More" bottom sheet housing Stats, Backup, Print, and all 10 Crossovers.
 */
export function MobileBottomNav({
  activeTab,
  isMoreOpen,
  allCrossovers,
  readIssueSet,
  onContinue,
  onSelectTab,
  onToggleMore,
  onCloseMore,
  onOpenStats,
  onOpenBackup,
  onPrint,
  onOpenCrossover,
}: MobileBottomNavProps) {
  const sheetTitleId = useId();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isMoreOpen) return;

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseMore();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreOpen, onCloseMore]);

  const sortedCrossovers = [...allCrossovers].sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.title.localeCompare(b.title);
  });

  return (
    <>
      <nav className="bottom-dock no-print" aria-label="Primary navigation">
        <button type="button" className="bottom-dock__btn" onClick={onContinue}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path
              d="M5 3.75L14 9L5 14.25V3.75Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <span>Continue</span>
        </button>

        <button
          type="button"
          className={
            activeTab === 'saga' ? 'bottom-dock__btn bottom-dock__btn--active' : 'bottom-dock__btn'
          }
          aria-current={activeTab === 'saga' ? 'page' : undefined}
          onClick={() => onSelectTab('saga')}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <rect x="2.5" y="2.5" width="5.5" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
            <rect x="10" y="2.5" width="5.5" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
            <rect x="2.5" y="10.2" width="5.5" height="5.3" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
            <rect x="10" y="10.2" width="5.5" height="5.3" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span>Saga</span>
        </button>

        <button
          type="button"
          className={
            activeTab === 'timeline'
              ? 'bottom-dock__btn bottom-dock__btn--active'
              : 'bottom-dock__btn'
          }
          aria-current={activeTab === 'timeline' ? 'page' : undefined}
          onClick={() => onSelectTab('timeline')}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M5 3V15M13 3V15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="5" cy="6" r="2" fill="currentColor" />
            <circle cx="13" cy="12" r="2" fill="currentColor" />
            <path d="M7 9H11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>Timeline</span>
        </button>

        <button
          type="button"
          className={
            activeTab === 'search'
              ? 'bottom-dock__btn bottom-dock__btn--active'
              : 'bottom-dock__btn'
          }
          aria-current={activeTab === 'search' ? 'page' : undefined}
          onClick={() => onSelectTab('search')}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12 12L15.5 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span>Search</span>
        </button>

        <button
          type="button"
          className={isMoreOpen ? 'bottom-dock__btn bottom-dock__btn--active' : 'bottom-dock__btn'}
          aria-expanded={isMoreOpen}
          onClick={onToggleMore}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <circle cx="4" cy="9" r="1.5" fill="currentColor" />
            <circle cx="9" cy="9" r="1.5" fill="currentColor" />
            <circle cx="14" cy="9" r="1.5" fill="currentColor" />
          </svg>
          <span>More</span>
        </button>
      </nav>

      {isMoreOpen && (
        <div className="no-print">
          <button
            type="button"
            className="drawer-backdrop"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={onCloseMore}
          />

          <div
            ref={sheetRef}
            className="more-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={sheetTitleId}
          >
            <div className="more-sheet__handle" aria-hidden="true" />
            <div className="more-sheet__header">
              <h2 id={sheetTitleId} className="more-sheet__title">
                Tools & Crossovers
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                className="btn btn--ghost btn--icon"
                aria-label="Close menu"
                onClick={onCloseMore}
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <div className="more-sheet__body">
              <div className="more-sheet__quick">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    onCloseMore();
                    onOpenStats();
                  }}
                >
                  Stats
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    onCloseMore();
                    onOpenBackup();
                  }}
                >
                  Backup
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    onCloseMore();
                    onPrint();
                  }}
                >
                  Print / PDF
                </button>
              </div>

              <div className="more-sheet__section">
                <h3 className="eyebrow">All Crossovers ({sortedCrossovers.length})</h3>
                <ul className="more-sheet__list">
                  {sortedCrossovers.map((group) => {
                    const uniqueIds = new Set(group.steps.map((s) => s.issueId));
                    let readCount = 0;
                    for (const id of uniqueIds) {
                      if (readIssueSet.has(id)) readCount += 1;
                    }
                    return (
                      <li key={group.id}>
                        <button
                          type="button"
                          className="more-sheet__item"
                          onClick={() => {
                            onCloseMore();
                            onOpenCrossover(group.id);
                          }}
                        >
                          <span className="more-sheet__item-title">
                            <span>{getShortGroupTitle(group.title)}</span>
                            <span
                              className={
                                group.required
                                  ? 'badge badge--required'
                                  : 'badge badge--optional'
                              }
                            >
                              {group.required ? 'Req' : 'Opt'}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums meta-text">
                            {readCount}/{uniqueIds.size}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
