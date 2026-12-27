import type {
  Act,
  Era,
  FineOrderGroup,
  GlobalProgress,
  Issue,
  LinearOrderResult,
} from '../domain/types';
import { getShortGroupTitle } from './labels';

export interface UpNextBannerProps {
  activeFocusEra: Era | null;
  activeFocusAct: Act | null;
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

function findNextUnreadTarget(
  activeFocusEra: Era | null,
  fineOrderGroupById: ReadonlyMap<string, FineOrderGroup>,
  issueById: ReadonlyMap<string, Issue>,
  linearOrder: LinearOrderResult,
  readIssueSet: ReadonlySet<string>,
  skippedBlockSet: ReadonlySet<string>,
): NextUnreadTarget | null {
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
              subtitle: `Step ${step.stepNumber} of ${sortedSteps.length} · ${getShortGroupTitle(group.title)} Reading Order`,
              sourceGroup: group,
            };
          }
        }
      }
    }
  }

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
 * Cinematic graphic-novel hero banner backed by the active focus Act artwork
 * with a miniature Corner-Box comic cover for the exact next unread issue.
 */
export function UpNextBanner({
  activeFocusEra,
  activeFocusAct,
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
      <section className="hero-slim hero-slim--done no-print" aria-label="Reading complete">
        <div className="hero-slim__copy">
          <h2 className="hero-slim__title">All {globalProgress.total} issues completed ✓</h2>
        </div>
        <button type="button" className="btn btn--completed btn--compact" onClick={onOpenAnalytics}>
          Stats
        </button>
      </section>
    );
  }

  const isViewingFocus = activeFocusEra ? viewingEra.id === activeFocusEra.id : true;
  const focusLabel = activeFocusEra
    ? `Ch ${activeFocusEra.code} ${activeFocusEra.shortTitle}`
    : 'Reading Guide';
  const focusShort = activeFocusEra?.shortTitle ?? 'Reading Guide';

  if (!isViewingFocus) {
    return (
      <section className="hero-slim no-print" aria-label="Continue reading">
        <div className="hero-slim__copy">
          <h2 className="hero-slim__title">
            <span className="hero-slim__tag">Next · {focusShort}:</span>{' '}
            <span>{nextTarget.issue.displayLabel}</span>
          </h2>
        </div>
        <button
          type="button"
          className="btn btn--secondary btn--compact hero-slim__btn"
          onClick={onResumeFocusEra}
        >
          <span>Resume {focusShort}</span>
          <span aria-hidden="true">→</span>
        </button>
      </section>
    );
  }

  const cleanSeries = nextTarget.issue.seriesTitle.replace(/\s*\(\d{4}\)\s*/, '').trim();

  return (
    <section className="hero-banner no-print" aria-label="Up next reading guide">
      {activeFocusAct?.artwork && (
        <img
          src={activeFocusAct.artwork}
          alt=""
          className="hero-banner__art"
          loading="eager"
          decoding="async"
        />
      )}
      <div className="hero-banner__scrim" aria-hidden="true" />

      <div className="hero-banner__content">
        <div className="hero-cover" aria-hidden="true">
          <span className="hero-cover__badge">#{nextTarget.issue.issueNumber}</span>
          <span className="hero-cover__series">{cleanSeries}</span>
          <span className="hero-cover__year">{nextTarget.issue.coverYear}</span>
        </div>

        <div className="hero-banner__text">
          <span className="hero-banner__eyebrow">Up Next · {focusLabel}</span>
          <h2 className="hero-banner__title">{nextTarget.issue.displayLabel}</h2>
          <p className="hero-banner__sub">{nextTarget.subtitle}</p>

          <div className="hero-banner__actions">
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
                <span>Issue-by-Issue</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
