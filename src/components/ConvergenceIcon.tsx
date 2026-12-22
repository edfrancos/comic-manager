export interface ConvergenceIconProps {
  size?: number;
  className?: string;
}

/**
 * Neutral two-arrow convergence milestone icon (⇄) in currentColor.
 * Intentionally distinct from the rotated diamond reserved for the Hickman lane.
 */
export function ConvergenceIcon({ size = 14, className }: ConvergenceIconProps) {
  return (
    <svg
      className={className ? `convergence-glyph ${className}` : 'convergence-glyph'}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2.5 5.25H13M13 5.25L10.25 2.5M13 5.25L10.25 8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 10.75H3M3 10.75L5.75 8M3 10.75L5.75 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
