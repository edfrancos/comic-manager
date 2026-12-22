import type { Era, GlobalProgress } from '../domain/types';

export interface PrintMastheadProps {
  title: string;
  subtitle: string;
  globalProgress: GlobalProgress;
  activeEra: Era;
  skippedIssuesCount: number;
}

/**
 * Archival black-on-white masthead visible exclusively under @media print.
 */
export function PrintMasthead({
  title,
  subtitle,
  globalProgress,
  activeEra,
  skippedIssuesCount,
}: PrintMastheadProps) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="print-only print-masthead">
      <div className="print-masthead__title">{title}</div>
      <p className="print-masthead__meta">{subtitle}</p>
      <p className="print-masthead__meta">
        Exported: {today} · Global Progress: {globalProgress.read} / {globalProgress.total} unique
        issues ({globalProgress.percent}%) · {skippedIssuesCount} block
        {skippedIssuesCount === 1 ? '' : 's'} skipped · Viewing Era {activeEra.code}:{' '}
        {activeEra.title}
      </p>
      <div className="print-legend">
        [x] Completed   [ ] Unread (or partial block with count)   [–] Skipped
      </div>
    </div>
  );
}
