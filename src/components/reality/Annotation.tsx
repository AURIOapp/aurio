import type { CSSProperties, ReactNode } from "react";

type Direction = "right" | "left" | "down" | "up";

type AnnotationProps = {
  label: ReactNode;
  direction?: Direction;
  className?: string;
  style?: CSSProperties;
  lineLength?: number;
  tone?: "ink" | "light" | "blue";
};

export function Annotation({
  label,
  direction = "right",
  className = "",
  style,
  lineLength = 120,
  tone = "ink",
}: AnnotationProps) {
  const path =
    direction === "right"
      ? `M0 10 H${lineLength * 0.42} L${lineLength * 0.8} 62 H${lineLength}`
      : direction === "left"
        ? `M${lineLength} 10 H${lineLength * 0.58} L${lineLength * 0.2} 62 H0`
        : direction === "down"
          ? `M14 0 V${lineLength * 0.4} L70 ${lineLength * 0.72} V${lineLength}`
          : `M14 ${lineLength} V${lineLength * 0.6} L70 ${lineLength * 0.28} V0`;

  return (
    <div
      className={`annotation annotation--${tone} annotation--${direction} ${className}`}
      style={style}
    >
      <span className="annotation-label micro">{label}</span>
      <svg
        className="annotation-line"
        viewBox={`0 0 ${direction === "down" || direction === "up" ? 90 : lineLength} ${direction === "down" || direction === "up" ? lineLength : 72}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <rect
          x={direction === "left" ? 0 : direction === "right" ? lineLength - 5 : 8}
          y={
            direction === "down"
              ? lineLength - 5
              : direction === "up"
                ? 0
                : direction === "right"
                  ? 62 - 5
                  : 62 - 5
          }
          width="5"
          height="5"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
