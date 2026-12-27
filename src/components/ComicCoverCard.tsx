import type { BlockProgress, Issue, Lane, ReadingBlock } from '../domain/types';
import { getLaneCssKey, splitBlockTitle } from './labels';

export interface ComicCoverCardProps {
  block: ReadingBlock;
  lane: Lane;
  progress: BlockProgress;
  firstIssue?: Issue;
  hasOwnedSharedRefs?: boolean;
  headingLevel?: 3 | 4;
  isHighlighted?: boolean;
  onOpenVolume: (blockId: string) => void;
}

/**
 * Tactile 2:3 graphic-novel comic cover card:
 * - Authentic halftone dot overlay, corner box (track mark + issue range + year),
 *   minimal special stamp, bold Barlow Condensed masthead, and bottom progress strip.
 * - Single clean tap target opening VolumeSheet (zero button walls on cover face).
 */
export function ComicCoverCard({
  block,
  lane,
  progress,
  firstIssue,
  hasOwnedSharedRefs = false,
  headingLevel = 4,
  isHighlighted = false,
  onOpenVolume,
}: ComicCoverCardProps) {
  const cssKey = getLaneCssKey(lane.colorToken);
  const { masthead, subtitle, year } = splitBlockTitle(block.title, firstIssue?.coverYear);
  const isCompleted = progress.status === 'completed';
  const isSkipped = progress.isSkipped;

  const stamp = isCompleted
    ? { text: '✓ READ', cls: 'cover-stamp cover-stamp--done' }
    : isSkipped
      ? { text: 'SKIPPED', cls: 'cover-stamp cover-stamp--muted' }
      : block.isUltimateCoreTrunk
        ? { text: 'ULTIMATE', cls: 'cover-stamp' }
        : hasOwnedSharedRefs
          ? { text: 'SHARED', cls: 'cover-stamp' }
          : block.editorialClassification === 'essential-precursor'
            ? { text: 'PRELUDE', cls: 'cover-stamp' }
            : null;

  const progressFillClass = isCompleted
    ? 'progress__fill progress__fill--completed'
    : `progress__fill progress__fill--${cssKey}`;

  const classes = [
    'cover-card',
    `cover-card--${cssKey}`,
    isCompleted ? 'cover-card--completed' : '',
    isSkipped ? 'cover-card--skipped' : '',
    isHighlighted ? 'jump-target--active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const HeadingTag = headingLevel === 3 ? 'h3' : 'h4';

  return (
    <button
      id={block.id}
      type="button"
      className={classes}
      onClick={() => onOpenVolume(block.id)}
    >
      <span className="cover-card__halftone" aria-hidden="true" />
      <span className="cover-card__spine" aria-hidden="true" />

      <span className="cover-card__top">
        <span className="corner-box">
          <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
          <span className="corner-box__text">
            <span className="corner-box__range">{block.displayRange}</span>
            {year && <span className="corner-box__year">{year}</span>}
          </span>
        </span>

        {stamp && <span className={stamp.cls}>{stamp.text}</span>}
      </span>

      <span className="cover-card__center">
        <HeadingTag className="cover-card__masthead">{masthead}</HeadingTag>
        {subtitle && <span className="cover-card__subtitle">{subtitle}</span>}
      </span>

      <span className="cover-card__bottom">
        <span className="cover-card__bar progress__track progress__track--thin" aria-hidden="true">
          <span className={progressFillClass} style={{ width: `${progress.percent}%` }} />
        </span>
        <span className="cover-card__meta">
          <span className="cover-card__lane-name">{lane.shortTitle}</span>
          <span
            className={
              isCompleted
                ? 'cover-card__count cover-card__count--done'
                : 'cover-card__count'
            }
          >
            {isSkipped
              ? 'Skipped'
              : `${progress.read}/${progress.total}${isCompleted ? ' ✓' : ''}`}
            {!isSkipped && <span className="sr-only"> read</span>}
          </span>
        </span>
      </span>
    </button>
  );
}
