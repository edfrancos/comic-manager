import type {
  Act,
  BlockProgress,
  ChronologyDataset,
  Era,
  EraProgress,
  FineOrderGroup,
  GlobalProgress,
  Issue,
  Lane,
  ReadingBlock,
} from '../domain/types';
import {
  getBlockPrintMarker,
  getClassificationLabel,
  getFineOrderRoleLabel,
  getIssuePrintMarker,
  getLanePrintGlyph,
  isStepRequired,
} from './labels';

export interface PrintArchiveViewProps {
  dataset: ChronologyDataset;
  acts: readonly Act[];
  allEras: readonly Era[];
  sortedLanes: readonly Lane[];
  globalProgress: GlobalProgress;
  eraProgressById: ReadonlyMap<string, EraProgress>;
  blockProgressById: ReadonlyMap<string, BlockProgress>;
  issueById: ReadonlyMap<string, Issue>;
  laneById: ReadonlyMap<string, Lane>;
  homeBlockByIssueId: ReadonlyMap<string, ReadingBlock>;
  readIssueSet: ReadonlySet<string>;
}

/**
 * Full 4-Act / 16-Chapter archival black-on-white checklist rendered exclusively under @media print.
 */
export function PrintArchiveView({
  dataset,
  acts,
  allEras,
  sortedLanes,
  globalProgress,
  eraProgressById,
  blockProgressById,
  issueById,
  laneById,
  homeBlockByIssueId,
  readIssueSet,
}: PrintArchiveViewProps) {
  const today = new Date().toISOString().slice(0, 10);
  const requiredGroups = dataset.fineOrderGroups.filter((group) => group.required);

  const actSections =
    acts.length > 0
      ? acts.map((act) => ({
          key: act.id,
          heading: `Act ${act.romanNumeral}: ${act.title} (${act.periodLabel})`,
          eras: allEras.filter((era) => act.eraIds.includes(era.id)),
        }))
      : [{ key: 'all', heading: '', eras: [...allEras] }];

  return (
    <div className="print-only" aria-hidden="true">
      <div className="print-masthead">
        <div className="print-masthead__title">{dataset.title}</div>
        <p className="print-masthead__meta">{dataset.subtitle}</p>
        <p className="print-masthead__meta">
          Exported: {today} · Progress: {globalProgress.read} / {globalProgress.total} unique
          issues ({globalProgress.percent}%) · {globalProgress.skippedBlocks} block
          {globalProgress.skippedBlocks === 1 ? '' : 's'} skipped · {allEras.length} chapters
        </p>
        <div className="print-legend">
          [x] Completed   [ ] Unread (or partial block with count)   [–] Skipped
        </div>
      </div>

      {actSections.map((section) => (
        <div key={section.key}>
          {section.heading && <div className="era-section__header">{section.heading}</div>}
          {section.eras.map((era) => {
            const ep = eraProgressById.get(era.id);
            const eraBlocks = dataset.blocks.filter((b) => b.eraId === era.id);

            return (
              <section key={era.id} className="era-section">
                <h2 className="era-section__header">
                  Chapter {era.code}: {era.title} ({era.periodLabel}) —{' '}
                  {ep ? `${ep.read}/${ep.total}` : '0/0'}
                </h2>

                {sortedLanes.map((lane) => {
                  const laneBlocks = eraBlocks
                    .filter((b) => b.laneId === lane.id)
                    .sort((a, b) => a.orderIndex - b.orderIndex || a.id.localeCompare(b.id));
                  if (laneBlocks.length === 0) return null;

                  const glyph = getLanePrintGlyph(lane.shape);

                  return (
                    <div key={lane.id} className="lane-section">
                      <div className="lane-section__header">
                        {glyph} {lane.title}
                      </div>

                      {laneBlocks.map((block) => {
                        const bp = blockProgressById.get(block.id);
                        const status = bp?.status ?? 'unread';
                        const isSkipped = bp?.isSkipped ?? false;
                        const marker = getBlockPrintMarker(status);
                        const ownedSet = new Set(block.issueIds);
                        const externalRefs = (block.sharedLaneRefs ?? []).filter(
                          (r) => !ownedSet.has(r.issueId),
                        );
                        const blockClasses = [
                          'reading-block',
                          block.issueIds.length > 24 ? 'reading-block--long' : '',
                          isSkipped ? 'reading-block--skipped' : '',
                        ]
                          .filter(Boolean)
                          .join(' ');

                        return (
                          <article key={block.id} className={blockClasses}>
                            <div>
                              <span className="print-marker">{marker}</span>
                              <span className="block-card__title">{block.title}</span>{' '}
                              <span className="meta-text font-mono">{block.displayRange}</span>{' '}
                              <span className="badge">
                                {getClassificationLabel(block.editorialClassification)} ·{' '}
                                {bp ? `${bp.read}/${bp.total}` : '0/0'}
                              </span>
                            </div>

                            {externalRefs.length > 0 && (
                              <p className="meta-text">
                                {externalRefs
                                  .map((r) => {
                                    const refIssue = issueById.get(r.issueId);
                                    const home = homeBlockByIssueId.get(r.issueId);
                                    return `→ ${refIssue?.displayLabel ?? r.issueId} listed under ${home?.title ?? r.label}`;
                                  })
                                  .join(' · ')}
                              </p>
                            )}

                            <div
                              className={
                                block.issueIds.length >= 10
                                  ? 'issue-checklist issue-checklist--compact'
                                  : 'issue-checklist'
                              }
                            >
                              {block.issueIds.map((issueId) => {
                                const issue = issueById.get(issueId);
                                const isRead = readIssueSet.has(issueId);
                                const rowMarker = getIssuePrintMarker(isRead, isSkipped && !isRead);
                                const rowClass =
                                  isSkipped && !isRead
                                    ? 'issue-row issue-row--skipped'
                                    : 'issue-row';
                                return (
                                  <div key={issueId} className={rowClass}>
                                    <span className="print-marker">{rowMarker}</span>
                                    <span>{issue?.displayLabel ?? issueId}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      ))}

      {requiredGroups.length > 0 && (
        <section className="era-section print-page-break">
          <h2 className="era-section__header">
            Required Issue-by-Issue Crossover Orders
          </h2>
          {requiredGroups.map((group: FineOrderGroup) => {
            const sortedSteps = [...group.steps].sort((a, b) => a.stepNumber - b.stepNumber);
            return (
              <div key={group.id} className="crossover-block">
                <div className="crossover-section__header block-card__title">{group.title}</div>
                <p className="meta-text">{group.summary}</p>
                <div className="crossover-list">
                  {sortedSteps.map((step) => {
                    const issue = issueById.get(step.issueId);
                    const home = homeBlockByIssueId.get(step.issueId);
                    const lane = home ? laneById.get(home.laneId) : undefined;
                    const isRead = readIssueSet.has(step.issueId);
                    const required = issue ? isStepRequired(issue.classification) : group.required;
                    return (
                      <div key={`${group.id}-${step.stepNumber}`} className="crossover-step">
                        <span className="print-marker">
                          {String(step.stepNumber).padStart(2, '0')}. {isRead ? '[x]' : '[ ]'}
                        </span>
                        <span>
                          [{required ? 'Required' : 'Optional'}] {issue?.displayLabel ?? step.issueId}
                        </span>{' '}
                        <span className="meta-text">
                          — {getFineOrderRoleLabel(step.role)}
                          {lane ? ` · ${lane.shortTitle}` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      <p className="print-footer">
        Zero-spoiler canonical checklist · Progress counts unique issue IDs once.
      </p>
    </div>
  );
}
