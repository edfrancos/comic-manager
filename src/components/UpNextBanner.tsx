import type {
  Era,
  FineOrderGroup,
  GlobalProgress,
  Issue,
  LinearOrderResult,
} from '../domain/types';

export interface UpNextBannerProps {
  activeFocusEra: Era | null;
  viewingEra: Era;
  globalProgress: GlobalProgress;
  linearOrder: LinearOrderResult;
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>;
  issueById: ReadonlyMap<string, Issue>;
  readIssueSet: ReadonlySet<string>;
  skippedBlockSet: ReadonlySet<string>;
  onToggleIssue: (issueId: string) => void;
  onOpenFineOrder: (groupId: string) => void;
  onResumeFocusEra: () => void;
  onOpenAnalytics: () => void;
}

interface NextUnreadTarget {
  issue: Issue;
  subtitle: string;
  sourceGroup?: FineOrderGroup;
}

function getShortTitle(title: string): string {
  const dashIndex = title.indexOf('—');
  return dashIndex > 0 ? title.slice(0, dashIndex).trim() : title;
}

function findNextUnreadTarget(
  activeFocusEra: Era | null,
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>,
  issueById: ReadonlyMap<string, Issue>,
  linearOrder: LinearOrderResult,
  readIssueSet: ReadonlySet<string>,
  skippedBlockSet: ReadonlySet<string>,
): NextUnreadTarget | null {
  // 1. Prioritize active focus era's required fine crossover sequence.
  if (activeFocusEra) {
    for (const groupId of activeFocusEra.fineOrderGroupIds) {
      const group = fineOrderGroupById.get(groupId);
      if (!group || !group.required) continue;
      const sortedSteps = [...group.steps].sort((a, b) => a.stepNumber - b.stepNumber);
      for (const step of sortedSteps) {
        if (!readIssueSet.has(step.issueId)) {
          const issue = issueById.get(step.issueId);
          if (issue) {
            return {
              issue,
              subtitle: `Step ${step.stepNumber} of ${sortedSteps.length} · ${getShortTitle(group.title)} Reading Order`,
              sourceGroup: group,
            };
          }
        }
      }
    }
  }

  // 2. Fallback to first unread issue in global DAG linear reading order.
  for (const block of linearOrder.orderedBlocks) {
    if (skippedBlockSet.has(block.id)) continue;
    for (const issueId of block.issueIds) {
      if (!readIssueSet.has(issueId)) {
        const issue = issueById.get(issueId);
        if (issue) {
          return {
            issue,
            subtitle: `Next in ${block.title}`,
          };
        }
      }
    }
  }

  return null;
}

/**
 * Dynamic "Continue Reading" guide:
 * - Spotlight poster card when viewing the active focus era.
 * - Slim 1-line resume strip when browsing any other era.
 * - Calm completion state if every canonical issue is read.
 */
export function UpNextBanner({
  activeFocusEra,
  viewingEra,
  globalProgress,
  linearOrder,
  fineOrderGroupById,
  issueById,
  readIssueSet,
  skippedBlockSet,
  onToggleIssue,
  onOpenFineOrder,
  onResumeFocusEra,
  onOpenAnalytics,
}: UpNextBannerProps) {
  const nextTarget = findNextUnreadTarget(
    activeFocusEra,
    fineOrderGroupById,
    issueById,
    linearOrder,
    readIssueSet,
    skippedBlockSet,
  );

  if (!nextTarget) {
    return (
      <section className="up-next up-next--complete no-print" aria-label="Reading complete">
        <div className="up-next__complete-copy">
          <span className="up-next__done-dot" aria-hidden="true">
            ✓
          </span>
          <span>All {globalProgress.total} issues completed</span>
        </div>
        <button type="button" className="btn btn--completed btn--compact" onClick={onOpenAnalytics}>
          View Stats
        </button>
      </section>
    );
  }

  const isViewingFocus = activeFocusEra ? viewingEra.id === activeFocusEra.id : true;
  const focusLabel = activeFocusEra?.shortTitle ?? 'Reading Guide';

  if (!isViewingFocus) {
    return (
      <section className="up-next-slim no-print" aria-label="Continue reading">
        <p className="up-next-slim__text">
          <span className="up-next-slim__eyebrow">Reading {focusLabel}</span>
          <span aria-hidden="true"> · </span>
          <span>Next: </span>
          <strong>{nextTarget.issue.displayLabel}</strong>
        </p>
        <button
          type="button"
          className="btn btn--secondary btn--compact up-next-slim__cta"
          onClick={onResumeFocusEra}
        >
          <span>Resume {focusLabel}</span>
          <span aria-hidden="true">→</span>
        </button>
      </section>
    );
  }

  return (
    <section className="up-next no-print" aria-label="Up next reading guide">
      <div className="up-next__copy">
        <span className="up-next__eyebrow">Up Next · {focusLabel}</span>
        <p className="up-next__headline">{nextTarget.issue.displayLabel}</p>
        <p className="up-next__sub">{nextTarget.subtitle}</p>
      </div>

      <div className="up-next__actions">
        <button
          type="button"
          className="btn btn--primary btn--compact"
          onClick={() => onToggleIssue(nextTarget.issue.id)}
        >
          <span>Mark #{nextTarget.issue.issueNumber} Read</span>
          <span aria-hidden="true">✓</span>
        </button>

        {nextTarget.sourceGroup && (
          <button
            type="button"
            className="btn btn--secondary btn--compact"
            onClick={() => onOpenFineOrder(nextTarget.sourceGroup!.id)}
          >
            <span>Issue-by-Issue Order</span>
            <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </section>
  );
}
