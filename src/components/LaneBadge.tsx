import type { Lane } from '../domain/types';
import { getLaneCssKey, getLanePrintGlyph } from './labels';

export interface LaneBadgeProps {
  lane: Lane;
  compact?: boolean;
  prefix?: string;
  suffix?: string;
}

/**
 * Semantic lane chip encoding shape + color + text label (never color alone).
 * Renders a geometric CSS shape on screen and a monochrome Unicode glyph in print.
 */
export function LaneBadge({ lane, compact = false, prefix, suffix }: LaneBadgeProps) {
  const cssKey = getLaneCssKey(lane.colorToken);
  const glyph = getLanePrintGlyph(lane.shape);
  const displayName = compact ? lane.shortTitle : lane.title;
  const labelText = [prefix, displayName, suffix].filter(Boolean).join(' ');
  const fullLabel = [prefix, lane.title, suffix].filter(Boolean).join(' ');

  return (
    <span
      className={`badge badge--lane-${cssKey}`}
      aria-label={compact || prefix || suffix ? fullLabel : undefined}
    >
      <span className={`lane-shape lane-shape--${cssKey}`} aria-hidden="true" />
      <span className="print-only-inline" aria-hidden="true">
        {glyph}
      </span>
      <span>{labelText}</span>
    </span>
  );
}
