export function AurioMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`aurio-mark ${className}`}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeOpacity="0.55" />
      <circle cx="24" cy="24" r="15.4" stroke="currentColor" strokeOpacity="0.14" />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <ellipse
          key={angle}
          cx="24"
          cy="16.6"
          rx="5.1"
          ry="9.4"
          transform={`rotate(${angle} 24 24)`}
          stroke="currentColor"
          strokeOpacity="0.8"
          strokeWidth="0.9"
        />
      ))}
      <circle cx="24" cy="24" r="1.7" fill="currentColor" />
    </svg>
  );
}
