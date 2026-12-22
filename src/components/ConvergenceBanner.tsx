import type { Convergence, FineOrderGroup, Lane } from '../domain/types';
import { ConvergenceIcon } from './ConvergenceIcon';
import { LaneBadge } from './LaneBadge';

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
 * Full-width Convergence Bridge row linking parallel lanes with neutral ⇄ iconography.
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

  return (
    <section
      className="convergence-banner"
      aria-labelledby={`conv-heading-${convergence.id}`}
    >
      <div className="convergence-banner__header">
        <div className="convergence-banner__title-row">
          <ConvergenceIcon size={16} />
          <h3 id={`conv-heading-${convergence.id}`} className="convergence-banner__title">
            {convergence.title}
          </h3>
        </div>

        {convergence.handoffLabel && (
          <span className="badge badge--class">{convergence.handoffLabel}</span>
        )}
      </div>

      <p className="convergence-banner__summary">{convergence.summary}</p>

      <div className="convergence-banner__footer">
        <div className="convergence-banner__lanes" aria-label="Participating lanes">
          <span className="eyebrow">Connects</span>
          {participatingLanes.map((lane) => (
            <LaneBadge key={lane.id} lane={lane} compact />
          ))}
        </div>

        {fineOrderGroups.length > 0 && (
          <div className="convergence-banner__actions no-print">
            {fineOrderGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                className="btn btn--secondary btn--compact"
                onClick={() => onOpenFineOrder(group.id)}
              >
                <span>
                  {fineOrderGroups.length === 1
                    ? 'Open Crossover Order'
                    : `${getShortGroupName(group.title)}${group.required ? '' : ' (Optional)'}`}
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
