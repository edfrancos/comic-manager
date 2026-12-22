import { useEffect, useRef } from 'react';
import type { Era, EraProgress, FineOrderGroup, Lane } from '../domain/types';
import { getLaneCssKey } from './labels';

export interface EraNavProps {
  allEras: readonly Era[];
  activeEraId: string;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  sortedLanes: readonly Lane[];
  fineOrderGroups: readonly FineOrderGroup[];
  readIssueSet: ReadonlySet<string>;
  matchingEraCounts: Readonly<Record<string, number>> | null;
  onSelectEra: (eraId: string) => void;
  onOpenFineOrder: (groupId: string) => void;
}

function getShortGroupTitle(title: string): string {
  const dashIndex = title.indexOf('—');
  return dashIndex > 0 ? title.slice(0, dashIndex).trim() : title;
}

/**
 * Infographic Vertical Saga Roadmap (Desktop sticky 248px spine)
 * + Slim Single-Row Mobile Snap-Scroll Era Pill Rail.
 */
export function EraNav({
  allEras,
  activeEraId,
  eraProgressById,
  sortedLanes,
  fineOrderGroups,
  readIssueSet,
  matchingEraCounts,
  onSelectEra,
  onOpenFineOrder,
}: EraNavProps) {
  const activeChipRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeChipRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeEraId]);

  const sortedCrossovers = [...fineOrderGroups].sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.title.localeCompare(b.title);
  });

  return (
    <>
      <nav className="era-rail no-print" aria-label="Era navigation">
        <div className="snap-rail">
          {allEras.map((era) => {
            const isActive = era.id === activeEraId;
            const ep = eraProgressById.get(era.id);
            const hitCount = matchingEraCounts ? (matchingEraCounts[era.id] ?? 0) : null;

            return (
              <button
                key={era.id}
                ref={isActive ? activeChipRef : undefined}
                type="button"
                className={isActive ? 'era-rail__pill era-rail__pill--active' : 'era-rail__pill'}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectEra(era.id)}
              >
                <span className="era-rail__code">{era.code}</span>
                <span className="era-rail__name">{era.shortTitle}</span>
                {ep && ep.read > 0 && (
                  <span className="era-rail__count">
                    {ep.read}/{ep.total}
                  </span>
                )}
                {hitCount !== null && hitCount > 0 && (
                  <span className="era-rail__hits">{hitCount}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <aside className="era-sidebar no-print" aria-label="Era navigation sidebar">
        <div className="era-sidebar__header">
          <span className="eyebrow">Saga Roadmap</span>
        </div>

        <nav aria-label="Reading eras">
          <ol className="saga-spine">
            {allEras.map((era) => {
              const isActive = era.id === activeEraId;
              const ep = eraProgressById.get(era.id);
              const read = ep?.read ?? 0;
              const total = ep?.total ?? 0;
              const isComplete = total > 0 && read === total;
              const isInProgress = read > 0 && !isComplete;
              const hitCount = matchingEraCounts ? (matchingEraCounts[era.id] ?? 0) : null;

              const nodeClass = isComplete
                ? 'saga-spine__node saga-spine__node--done'
                : isActive || era.isActiveFocus || isInProgress
                  ? 'saga-spine__node saga-spine__node--active'
                  : 'saga-spine__node';

              return (
                <li key={era.id} className="saga-spine__row">
                  <button
                    type="button"
                    className={
                      isActive ? 'saga-spine__btn saga-spine__btn--active' : 'saga-spine__btn'
                    }
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectEra(era.id)}
                  >
                    <span className={nodeClass} aria-hidden="true">
                      {isComplete ? '✓' : ''}
                    </span>
                    <span className="saga-spine__body">
                      <span className="saga-spine__top">
                        <span className="saga-spine__label">
                          <span className="era-rail__code">{era.code}</span>
                          <span className="saga-spine__title">{era.shortTitle}</span>
                        </span>
                        <span className="saga-spine__count">
                          {read}/{total}
                        </span>
                      </span>
                      <span className="saga-spine__meta">
                        <span>{era.periodLabel}</span>
                        {hitCount !== null && hitCount > 0 && (
                          <span className="era-rail__hits">
                            {hitCount} match{hitCount === 1 ? '' : 'es'}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="era-sidebar__section">
          <details className="sidebar-details">
            <summary className="sidebar-details__summary">
              <span>All Crossovers ({sortedCrossovers.length})</span>
              <span className="sidebar-details__chevron" aria-hidden="true">
                ▾
              </span>
            </summary>
            <ul className="sidebar-crossovers">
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
                      className="sidebar-crossover-btn"
                      onClick={() => onOpenFineOrder(group.id)}
                    >
                      <span className="sidebar-crossover-btn__title">
                        <span>{getShortGroupTitle(group.title)}</span>
                        {!group.required && (
                          <span className="badge badge--optional sidebar-crossover-btn__badge">
                            Opt
                          </span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums meta-text">
                        {readCount}/{uniqueIds.size}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        </div>

        <div className="era-sidebar__section">
          <span className="eyebrow">Tracks</span>
          <ul className="lane-key">
            {sortedLanes.map((lane) => {
              const cssKey = getLaneCssKey(lane.colorToken);
              return (
                <li key={lane.id} className="lane-key__item">
                  <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
                  <span>{lane.title}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </>
  );
}
