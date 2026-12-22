import type { Convergence, FineOrderGroup, Lane } from '../domain/types';
import { getLaneCssKey } from './labels';

export interface ConvergenceBannerProps {
  convergence: Convergence;
  laneById: ReadonlyMap<string, Lane>;
  fineOrderGroups: readonly FineOrderGroup[];
  onOpenFineOrder: (groupId: string) => void;
}

function getShortGroupName(title: string): string {
  const dashIndex = title.indexOf('—');
  return dashIndex > 0 ? title.slice(0, dashIndex).trim() : title;
}

/**
 * Plain-English Crossover Junction Bridge connecting parallel tracks visually
 * with matching colored lane node dots.
 */
export function ConvergenceBanner({
  convergence,
  laneById,
  fineOrderGroups,
  onOpenFineOrder,
}: ConvergenceBannerProps) {
  const participatingLanes = convergence.participatingLaneIds
    .map((id) => laneById.get(id))
    .filter((lane): lane is Lane => lane !== undefined);

  const laneNames = participatingLanes.map((l) => l.shortTitle);
  const laneSentence =
    laneNames.length === 2
      ? `${laneNames[0]} and ${laneNames[1]} storylines intersect here.`
      : laneNames.length > 2
        ? `${laneNames.slice(0, -1).join(', ')}, and ${laneNames[laneNames.length - 1]} storylines intersect here.`
        : convergence.summary;

  return (
    <section
      className="crossover-junction"
      aria-labelledby={`conv-heading-${convergence.id}`}
    >
      <div className="crossover-junction__rail" aria-hidden="true">
        {participatingLanes.map((lane) => (
          <span
            key={lane.id}
            className={`crossover-junction__dot crossover-junction__dot--${getLaneCssKey(lane.colorToken)}`}
          />
        ))}
      </div>

      <div className="crossover-junction__content">
        <div className="crossover-junction__copy">
          <h3 id={`conv-heading-${convergence.id}`} className="crossover-junction__title">
            Crossover Point: {convergence.title}
          </h3>
          <p className="crossover-junction__summary">{laneSentence}</p>
        </div>

        {fineOrderGroups.length > 0 && (
          <div className="crossover-junction__actions no-print">
            {fineOrderGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                className="btn btn--secondary btn--compact"
                onClick={() => onOpenFineOrder(group.id)}
              >
                <span>
                  {fineOrderGroups.length === 1
                    ? 'Issue-by-Issue Order'
                    : `${getShortGroupName(group.title)}${group.required ? '' : ' (Opt)'}`}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
