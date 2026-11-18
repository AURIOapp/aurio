const ROOT_W = 900;
const ROOT_H = 90;
const CENTER_GAP: [number, number] = [384, 516];

const ROOT_COLORS = {
  cyan: "#78f7ff",
  mint: "#7dffb0",
  violet: "#b58cff",
  magenta: "#ff6fe5",
};

type Point = { x: number; y: number };

export type RootNode = {
  x: number;
  y: number;
  r: number;
  color: string;
  delay: number;
  duration: number;
  hot: boolean;
  hub: boolean;
};

export type RootLink = {
  d: string;
  color: string;
  delay: number;
  duration: number;
};

export type RootPulse = {
  d: string;
  color: string;
  duration: number;
  begin: number;
  reverse: boolean;
  radius: number;
};

export type RootLabel = {
  x: number;
  y: number;
  text: string;
  anchor: "start" | "middle" | "end";
  color: string;
};

export type RootMesh = {
  nodes: RootNode[];
  links: RootLink[];
  pulses: RootPulse[];
  labels: RootLabel[];
};

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function curve(a: Point, b: Point, bend = 0.5, lift = 0): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const mx = (a.x + b.x) / 2 - (dy / length) * bend * length * 0.14;
  const my = (a.y + b.y) / 2 + (dx / length) * bend * length * 0.14 - lift;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function pickColor(random: () => number, allowMagenta = true) {
  const roll = random();
  if (roll < 0.4) return ROOT_COLORS.cyan;
  if (roll < 0.72) return ROOT_COLORS.mint;
  if (roll < 0.9 || !allowMagenta) return ROOT_COLORS.violet;
  return ROOT_COLORS.magenta;
}

type Side = "left" | "right";

type ClusterSpec = { x: number; y: number; count: number };

export function generateRootMesh(seed = 0x725eed): RootMesh {
  const random = mulberry32(seed);
  const nodes: RootNode[] = [];
  const links: RootLink[] = [];
  const pulses: RootPulse[] = [];

  const left: ClusterSpec[] = [
    { x: 342, y: 48, count: 11 },
    { x: 280, y: 22, count: 10 },
    { x: 222, y: 70, count: 12 },
    { x: 162, y: 32, count: 10 },
    { x: 100, y: 64, count: 11 },
    { x: 42, y: 34, count: 9 },
  ];
  const right: ClusterSpec[] = [
    { x: 558, y: 50, count: 11 },
    { x: 620, y: 24, count: 10 },
    { x: 678, y: 68, count: 12 },
    { x: 738, y: 34, count: 10 },
    { x: 800, y: 62, count: 11 },
    { x: 858, y: 36, count: 9 },
  ];

  const clampForSide = (side: Side, x: number) =>
    side === "left"
      ? clamp(x, 14, CENTER_GAP[0] - 4)
      : clamp(x, CENTER_GAP[1] + 4, 886);

  const addLink = (
    a: Point,
    b: Point,
    color: string,
    bend: number,
    lift = 0,
    withPulse = false,
  ) => {
    const d = curve(a, b, bend, lift);
    links.push({
      d,
      color,
      delay: random() * 3,
      duration: 1.45 + random() * 1.9,
    });
    if (withPulse || random() > 0.7) {
      pulses.push({
        d,
        color,
        duration: 1.5 + random() * 1.6,
        begin: random() * 2.2,
        reverse: random() > 0.56,
        radius: 1.1 + random() * 1.05,
      });
    }
    return d;
  };

  const buildSide = (specs: ClusterSpec[], side: Side) => {
    const hubs: Point[] = [];
    for (let clusterIndex = 0; clusterIndex < specs.length; clusterIndex += 1) {
      const spec = specs[clusterIndex];
      const hub: Point = {
        x: clampForSide(side, spec.x + (random() - 0.5) * 10),
        y: clamp(spec.y + (random() - 0.5) * 8, 10, 80),
      };
      hubs.push(hub);

      const hubColor = pickColor(random, clusterIndex === 0);
      nodes.push({
        x: hub.x,
        y: hub.y,
        r: 4.4 + random() * 1.9,
        color: hubColor,
        delay: random() * 3,
        duration: 1.6 + random() * 1.7,
        hot: true,
        hub: true,
      });

      const members: RootNode[] = [];
      for (let member = 0; member < spec.count; member += 1) {
        const angle = (member / spec.count) * Math.PI * 2 + random() * 0.72;
        const distance = 29 + random() * 26;
        const point: RootNode = {
          x: clampForSide(side, hub.x + Math.cos(angle) * distance),
          y: clamp(hub.y + Math.sin(angle) * distance * 0.62, 7, 84),
          r: 1.5 + random() * 1.9,
          color: random() > 0.25 ? hubColor : pickColor(random, random() > 0.6),
          delay: random() * 3,
          duration: 1.5 + random() * 2.1,
          hot: random() > 0.24,
          hub: false,
        };
        nodes.push(point);
        members.push(point);
        addLink(hub, point, point.color, (random() - 0.5) * 0.9, 0, random() > 0.82);
        if (member > 1 && random() > 0.58) {
          addLink(
            members[member - 2],
            point,
            pickColor(random, false),
            (random() - 0.5) * 1.2,
            0,
            random() > 0.88,
          );
        }
      }

      if (clusterIndex > 0) {
        addLink(
          hubs[clusterIndex - 1],
          hub,
          hubColor,
          (random() - 0.5) * 1.2,
          4,
          clusterIndex === 1,
        );
      }
    }

    // Side-to-side cluster bridges, still entirely away from the centerline.
    addLink(hubs[0], hubs[2], pickColor(random, false), 0.8, 6, true);
    addLink(hubs[2], hubs[4], pickColor(random, false), -0.7, 5, random() > 0.4);

    // Root tendrils rise from the innermost hubs, leaving the center open.
    const tendrilCount = 3;
    for (let index = 0; index < tendrilCount; index += 1) {
      const hub = hubs[Math.min(index, 2)];
      const target = {
        x: side === "left" ? 296 - index * 54 : 604 + index * 54,
        y: -34 - random() * 28,
      };
      addLink(
        hub,
        target,
        index === 0 ? ROOT_COLORS.cyan : pickColor(random, index === 2),
        0.5 + random() * 0.5,
        0,
        true,
      );
    }

    return hubs;
  };

  buildSide(left, "left");
  buildSide(right, "right");

  const labels: RootLabel[] = [
    {
      x: 24,
      y: 13,
      text: "LEFT CLUSTER FIELD / L1-L6",
      anchor: "start",
      color: ROOT_COLORS.cyan,
    },
    {
      x: 876,
      y: 13,
      text: "RIGHT CLUSTER FIELD / R1-R6",
      anchor: "end",
      color: ROOT_COLORS.violet,
    },
    {
      x: 450,
      y: 87,
      text: "BILATERAL ROOT INTELLIGENCE",
      anchor: "middle",
      color: ROOT_COLORS.mint,
    },
  ];

  return { nodes, links, pulses, labels };
}

export const ROOT_MESH = generateRootMesh();
export const ROOT_VIEWBOX = { width: ROOT_W, height: ROOT_H };
export const ROOT_CENTER_GAP = CENTER_GAP;
