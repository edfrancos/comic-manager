import { useEffect, useRef } from 'react';
import type { Era, EraProgress, FineOrderGroup, Lane } from '../domain/types';
import { ConvergenceIcon } from './ConvergenceIcon';
import { getLaneCssKey } from './labels';

export interface EraNavProps {
  allEras: readonly Era[];
  activeEraId: string;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  sortedLanes: readonly Lane[];
  fineOrderGroups: readonly FineOrderGroup[];
  readIssueSet: ReadonlySet<string>;
  matchingEraCounts: Readonly<Record<string, number>> | null;
  isSidebarCollapsed: boolean;
  onToggleSidebarCollapsed: () => void;
  onSelectEra: (eraId: string) => void;
  onOpenFineOrder: (groupId: string) => void;
}

/**
 * Level 1 Era Navigation covering all 12 eras dynamically:
 * - Mobile (< 1024px): isolated horizontal snap-scroll rail (.snap-rail).
 * - Desktop (>= 1024px): collapsible sticky left sidebar with live counts,
 *   convergence markers, lane key, and quick launcher for all 8 fine crossover orders.
 */
export function EraNav({
  allEras,
  activeEraId,
  eraProgressById,
  sortedLanes,
  fineOrderGroups,
  readIssueSet,
  matchingEraCounts,
  isSidebarCollapsed,
  onToggleSidebarCollapsed,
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

  const getShortGroupTitle = (title: string): string => {
    const dashIndex = title.indexOf('—');
    return dashIndex > 0 ? title.slice(0, dashIndex).trim() : title;
  };

  return (
    <>
      <nav className="era-rail no-print" aria-label="Era navigation">
        <div className="snap-rail">
          {allEras.map((era) => {
            const isActive = era.id === activeEraId;
            const ep = eraProgressById.get(era.id);
            const hasConvergence = era.convergenceIds.length > 0;
            const hitCount = matchingEraCounts ? (matchingEraCounts[era.id] ?? 0) : null;

            return (
              <button
                key={era.id}
                ref={isActive ? activeChipRef : undefined}
                type="button"
                className={isActive ? 'era-rail__chip era-rail__chip--active' : 'era-rail__chip'}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectEra(era.id)}
              >
                <span className="era-rail__chip-top">
                  <span className="era-rail__code">{era.code}</span>
                  <span>{era.shortTitle}</span>
                  {hasConvergence && <ConvergenceIcon size={12} />}
                </span>
                <span className="era-rail__chip-meta">
                  <span>{ep ? `${ep.read}/${ep.total}` : '0/0'}</span>
                  {era.isActiveFocus && <span className="era-rail__focus-dot">Focus</span>}
                  {hitCount !== null && hitCount > 0 && (
                    <span className="era-rail__hits">{hitCount} hit{hitCount === 1 ? '' : 's'}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <aside
        className={
          isSidebarCollapsed
            ? 'era-sidebar era-sidebar--collapsed no-print'
            : 'era-sidebar no-print'
        }
        aria-label="Era navigation sidebar"
      >
        <div className="era-sidebar__header">
          {!isSidebarCollapsed && <span className="eyebrow">Eras ({allEras.length})</span>}
          <button
            type="button"
            className="btn btn--ghost btn--icon era-sidebar__collapse-btn"
            aria-expanded={!isSidebarCollapsed}
            aria-label={isSidebarCollapsed ? 'Expand era sidebar' : 'Collapse era sidebar'}
            onClick={onToggleSidebarCollapsed}
          >
            <span aria-hidden="true">{isSidebarCollapsed ? '»' : '«'}</span>
          </button>
        </div>

        {!isSidebarCollapsed && (
          <>
            <nav aria-label="Reading eras">
              <ul className="era-sidebar__list">
                {allEras.map((era) => {
                  const isActive = era.id === activeEraId;
                  const ep = eraProgressById.get(era.id);
                  const read = ep?.read ?? 0;
                  const total = ep?.total ?? 0;
                  const pct = ep?.percent ?? 0;
                  const hasConvergence = era.convergenceIds.length > 0;
                  const hitCount = matchingEraCounts ? (matchingEraCounts[era.id] ?? 0) : null;
                  const fillClass =
                    pct === 100
                      ? 'progress__fill progress__fill--completed'
                      : 'progress__fill progress__fill--progress';

                  return (
                    <li key={era.id}>
                      <button
                        type="button"
                        className={
                          isActive
                            ? 'era-sidebar__item era-sidebar__item--active'
                            : 'era-sidebar__item'
                        }
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => onSelectEra(era.id)}
                      >
                        <span className="era-sidebar__item-row">
                          <span className="era-sidebar__item-title">
                            <span className="era-rail__code">{era.code}</span>
                            <span className="era-sidebar__item-name">{era.shortTitle}</span>
                            {hasConvergence && <ConvergenceIcon size={12} />}
                          </span>
                          <span className="era-sidebar__count">
                            {read}/{total}
                          </span>
                        </span>

                        <span className="progress__track progress__track--thin" aria-hidden="true">
                          <span className={fillClass} style={{ width: `${pct}%` }} />
                        </span>

                        <span className="era-sidebar__sub">
                          <span>{era.periodLabel}</span>
                          {era.isActiveFocus && (
                            <span className="era-sidebar__focus-tag">Active Focus</span>
                          )}
                          {hitCount !== null && hitCount > 0 && (
                            <span className="era-rail__hits">
                              {hitCount} match{hitCount === 1 ? '' : 'es'}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="era-sidebar__section">
              <span className="eyebrow">Fine Crossovers ({sortedCrossovers.length})</span>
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
                          <span
                            className={
                              group.required
                                ? 'badge badge--required sidebar-crossover-btn__badge'
                                : 'badge badge--optional sidebar-crossover-btn__badge'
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

            <div className="era-sidebar__section">
              <span className="eyebrow">Lane Key</span>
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
                <li className="lane-key__item">
                  <ConvergenceIcon size={12} />
                  <span>Convergence milestone</span>
                </li>
              </ul>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
