const STEM_PATH = "M48.1 21.4 C48 26.6 47.5 32.8 47.1 39.2";
const LEFT_PATH = "M48.1 21.4 C43.2 23.2 38.6 27.1 34.2 32.4";
const RIGHT_PATH = "M48.1 21.4 C53.2 23.8 57.6 28.2 62.1 34.2";
const LOWER_LEFT_PATH = "M47.1 39.2 C43.2 44.8 36.8 50.2 30.2 53.2";
const LOWER_RIGHT_PATH = "M47.1 39.2 C52.2 44.6 58.6 49.2 64.4 51.4";

const CIRCUIT_TOP = "M48.1 21.4 L48.1 16.2 L55.4 16.2 L55.4 13.1";
const CIRCUIT_LEFT = "M48.1 21.4 L41.2 21.4 L41.2 27.4 L36.2 27.4";
const CIRCUIT_LOWER = "M47.1 39.2 L53.8 39.2 L53.8 45.3";

const ARC_TOP = "M42.6 17.2 A7.6 7.6 0 0 1 53.5 16.9";
const ARC_LOWER = "M40.9 24.1 A8.2 8.2 0 0 0 46.9 28.9";

export function SynapseLayer() {
  return (
    <div className="synapse-layer" aria-hidden="true">
      <span className="synapse-halo" />
      <span className="synapse-core" />
      <span className="synapse-ring synapse-ring--1" />
      <span className="synapse-ring synapse-ring--2" />
      <span className="synapse-ring synapse-ring--3" />

      <svg
        className="synapse-paths"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="synapse-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd4a0" />
            <stop offset="52%" stopColor="#ffe8c4" />
            <stop offset="100%" stopColor="#8dffd0" />
          </linearGradient>
          <linearGradient id="synapse-circuit" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd9a5" />
            <stop offset="100%" stopColor="#b9ffdf" />
          </linearGradient>
        </defs>

        <g className="synapse-vectors">
          <path className="synapse-arc" d={ARC_TOP} />
          <path className="synapse-arc synapse-arc--lower" d={ARC_LOWER} />
        </g>

        <g className="synapse-circuit">
          <path d={CIRCUIT_TOP} />
          <path d={CIRCUIT_LEFT} />
          <path d={CIRCUIT_LOWER} />
          <rect x="55.1" y="12.8" width="0.6" height="0.6" />
          <rect x="35.9" y="27.1" width="0.6" height="0.6" />
          <rect x="53.5" y="45" width="0.6" height="0.6" />
        </g>

        <g className="synapse-trace">
          <path d={STEM_PATH} />
          <path d={LEFT_PATH} />
          <path d={RIGHT_PATH} />
          <path d={LOWER_LEFT_PATH} />
          <path d={LOWER_RIGHT_PATH} />
        </g>

        <g className="synapse-terminals">
          <circle cx="34.2" cy="32.4" r="0.5" />
          <circle cx="62.1" cy="34.2" r="0.5" />
          <circle cx="30.2" cy="53.2" r="0.42" />
          <circle cx="64.4" cy="51.4" r="0.42" />
        </g>

        <g className="synapse-signals">
          <circle r="0.5">
            <animateMotion dur="6.8s" begin="0s" repeatCount="indefinite" path={STEM_PATH} />
          </circle>
          <circle r="0.42">
            <animateMotion dur="8.4s" begin="1.6s" repeatCount="indefinite" path={LEFT_PATH} />
          </circle>
          <circle r="0.42">
            <animateMotion dur="9.2s" begin="3.1s" repeatCount="indefinite" path={RIGHT_PATH} />
          </circle>
          <circle r="0.38">
            <animateMotion dur="10.6s" begin="4.4s" repeatCount="indefinite" path={LOWER_LEFT_PATH} />
          </circle>
          <circle r="0.4">
            <animateMotion dur="7.8s" begin="2.4s" repeatCount="indefinite" path={CIRCUIT_TOP} />
          </circle>
          <circle r="0.36">
            <animateMotion dur="11.2s" begin="5.8s" repeatCount="indefinite" path={CIRCUIT_LEFT} />
          </circle>
        </g>
      </svg>
    </div>
  );
}
