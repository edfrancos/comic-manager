import { useEffect, useRef } from 'react';
import type { Era, EraProgress, Lane } from '../domain/types';
import { ConvergenceIcon } from './ConvergenceIcon';
import { getLaneCssKey } from './labels';

export interface EraNavProps {
  scopedEras: readonly Era[];
  allEras: readonly Era[];
  activeEraId: string;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  sortedLanes: readonly Lane[];
  totalCanonicalIssues: number;
  onSelectEra: (eraId: string) => void;
}

/**
 * Level 1 Era Navigation:
 * - Mobile (< 1024px): isolated horizontal snap-scroll rail (.snap-rail).
 * - Desktop (>= 1024px): sticky left sidebar with progress bars, lane key, and scope summary.
 */
export function EraNav({
  scopedEras,
  allEras,
  activeEraId,
  eraProgressById,
  sortedLanes,
  totalCanonicalIssues,
  onSelectEra,
}: EraNavProps) {
  const activeChipRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeChipRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeEraId]);

  const scopedIdSet = new Set(scopedEras.map((era) => era.id));
  const isPartialScope = scopedEras.length < allEras.length;

  // Dynamically identify out-of-scope eras that contain read baseline issues
  const outsideReadEras = allEras
    .filter((era) => !scopedIdSet.has(era.id))
    .map((era) => ({
      era,
      progress: eraProgressById.get(era.id),
    }))
    .filter((entry): entry is { era: Era; progress: EraProgress } =>
      Boolean(entry.progress && entry.progress.read > 0),
    );

  return (
    <>
      <nav className="era-rail no-print" aria-label="Era navigation">
        <div className="snap-rail">
          {scopedEras.map((era) => {
            const isActive = era.id === activeEraId;
            const ep = eraProgressById.get(era.id);
            const hasConvergence = era.convergenceIds.length > 0;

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
                  <span>
                    {ep ? `${ep.read}/${ep.total}` : '0/0'}
                  </span>
                  {era.isActiveFocus && <span className="era-rail__focus-dot">Focus</span>}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <aside className="era-sidebar no-print" aria-label="Era navigation sidebar">
        <div>
          <div className="era-sidebar__header">
            <span className="eyebrow">
              {isPartialScope
                ? `Eras (${scopedEras.length} of ${allEras.length})`
                : `Eras (${allEras.length})`}
            </span>
          </div>

          <nav aria-label="Reading eras">
            <ul className="era-sidebar__list">
              {scopedEras.map((era) => {
                const isActive = era.id === activeEraId;
                const ep = eraProgressById.get(era.id);
                const read = ep?.read ?? 0;
                const total = ep?.total ?? 0;
                const pct = ep?.percent ?? 0;
                const hasConvergence = era.convergenceIds.length > 0;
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
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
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

        {isPartialScope && (
          <div className="era-sidebar__section scope-note">
            <span className="eyebrow">Active Slice Scope</span>
            <p>
              Showing {scopedEras.length} of {allEras.length} eras. Global progress tracks all{' '}
              <span className="tabular-nums">{totalCanonicalIssues}</span> unique canonical issues.
            </p>
            {outsideReadEras.length > 0 && (
              <ul className="scope-note__list" aria-label="Read baseline outside current slice">
                {outsideReadEras.map(({ era, progress }) => (
                  <li key={era.id} className="scope-note__row">
                    <span>
                      Era {era.code} · {era.shortTitle}
                    </span>
                    <span>
                      {progress.read}/{progress.total}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
