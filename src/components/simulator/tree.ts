const TAU = Math.PI * 2;
const TREE_W = 900;
const TREE_H = 1100;

const COLORS = {
  red: "#ff5c6c",
  green: "#7dffb0",
  cyan: "#78f7ff",
  magenta: "#ff6fe5",
  violet: "#b58cff",
};

type Branch = {
  d: string;
  width: number;
  depth: number;
  x: number;
  y: number;
  endX: number;
  endY: number;
};

export type TreeNode = {
  x: number;
  y: number;
  r: number;
  color: string;
  delay: number;
  duration: number;
  hot: boolean;
};

export type TreeFlow = {
  d: string;
  color: string;
  delay: number;
  duration: number;
};

export type TreeSignal = {
  d: string;
  color: string;
  duration: number;
  begin: number;
  reverse: boolean;
  radius: number;
};

export type TreeLink = {
  d: string;
  color: string;
  delay: number;
  duration: number;
};

export type TreeData = {
  branches: Branch[];
  roots: Branch[];
  nodes: TreeNode[];
  rootNodes: TreeNode[];
  flows: TreeFlow[];
  links: TreeLink[];
  signals: TreeSignal[];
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

function pickColor(random: () => number, bias = 0.5) {
  const roll = random();
  if (roll < 0.36 + bias * 0.1) return COLORS.red;
  if (roll < 0.75 + bias * 0.05) return COLORS.green;
  if (roll < 0.9) return COLORS.cyan;
  return COLORS.magenta;
}

function makeBranch(
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  depth: number,
  random: () => number,
): { branch: Branch; endX: number; endY: number } {
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  const bend = (random() - 0.5) * length * 0.32;
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const c1x = x + Math.cos(angle) * length * 0.36 + nx * bend * 0.55;
  const c1y = y + Math.sin(angle) * length * 0.36 + ny * bend * 0.55;
  const c2x = x + Math.cos(angle) * length * 0.74 + nx * bend;
  const c2y = y + Math.sin(angle) * length * 0.74 + ny * bend;
  return {
    branch: {
      d: `M${x.toFixed(1)} ${y.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
      width,
      depth,
      x,
      y,
      endX,
      endY,
    },
    endX,
    endY,
  };
}

export function generateTree(seed = 0xa0f10): TreeData {
  const random = mulberry32(seed);
  const branches: Branch[] = [];
  const roots: Branch[] = [];
  const nodes: TreeNode[] = [];
  const rootNodes: TreeNode[] = [];
  const flows: TreeFlow[] = [];
  const links: TreeLink[] = [];
  const signals: TreeSignal[] = [];

  const pushNode = (
    x: number,
    y: number,
    r: number,
    color: string,
    hot = false,
  ) => {
    nodes.push({
      x,
      y,
      r,
      color,
      delay: random() * 6,
      duration: 2.8 + random() * 4.2,
      hot,
    });
  };

  const grow = (
    x: number,
    y: number,
    angle: number,
    length: number,
    width: number,
    depth: number,
    budget: { remaining: number },
  ) => {
    if (budget.remaining <= 0 || depth > 6) return;
    budget.remaining -= 1;
    const { branch, endX, endY } = makeBranch(
      x,
      y,
      angle,
      length,
      width,
      depth,
      random,
    );
    branches.push(branch);

    if (depth >= 2) {
      const along = depth >= 4 ? 2 : 1;
      for (let index = 0; index < along; index += 1) {
        const t = 0.28 + random() * 0.58;
        pushNode(
          x + (endX - x) * t + (random() - 0.5) * 9,
          y + (endY - y) * t + (random() - 0.5) * 9,
          0.8 + random() * 1.5,
          pickColor(random, depth / 6),
          random() > 0.9,
        );
      }
    }
    if (depth >= 2) {
      if (random() > 0.18) {
        pushNode(
          endX + (random() - 0.5) * 10,
          endY + (random() - 0.5) * 10,
          0.9 + random() * 1.9,
          pickColor(random, depth / 6),
          random() > 0.9,
        );
      }
      if (depth >= 4) {
        const cluster = 2 + Math.floor(random() * 4);
        for (let index = 0; index < cluster; index += 1) {
          pushNode(
            endX + (random() - 0.5) * 20,
            endY + (random() - 0.5) * 20,
            0.7 + random() * 1.6,
            pickColor(random, depth / 6),
            random() > 0.92,
          );
        }
      }
    }

    if (depth < 6) {
      const children = depth < 2 ? 2 : random() > 0.4 ? 2 : 3;
      const spread = depth < 2 ? 0.5 : 0.36 + random() * 0.12;
      for (let index = 0; index < children; index += 1) {
        const offset =
          (index - (children - 1) / 2) * spread + (random() - 0.5) * 0.18;
        const childAngle = angle + offset;
        const childLength = length * (0.68 + random() * 0.12);
        const childWidth = width * (0.58 + random() * 0.08);
        grow(
          endX,
          endY,
          childAngle,
          childLength,
          Math.max(0.62, childWidth),
          depth + 1,
          budget,
        );
      }
    }
  };

  // Trunk and low crown anchors.
  const trunkBaseY = 1000;
  const trunkTopY = 690;
  const trunkBend = (random() - 0.5) * 12;
  branches.push({
    d: `M450 ${trunkBaseY} C${(450 + trunkBend).toFixed(1)} 870 446 780 450 ${trunkTopY}`,
    width: 25,
    depth: 0,
    x: 450,
    y: trunkBaseY,
    endX: 450,
    endY: trunkTopY,
  });

  // Two clean lateral twigs, no dense lower canopy.
  grow(442, 820, -2.16, 108, 3.2, 4, { remaining: 1 });
  grow(459, 878, -0.94, 96, 3, 4, { remaining: 1 });

  // Main limbs. Each limb has its own budget so the crown stays balanced.
  const limbs: Array<[number, number, number]> = [
    [-2.32, 200, 11],
    [-2.05, 230, 12],
    [-1.78, 255, 13],
    [-1.57, 270, 13],
    [-1.36, 258, 13],
    [-1.12, 235, 12],
    [-0.9, 210, 11],
  ];
  for (const [angle, length, width] of limbs) {
    grow(450, trunkTopY, angle, length, width, 1, { remaining: 66 });
  }

  // Roots, with fine terminal hairs.
  const rootStems: Array<[angle: number, length: number]> = [
    [0.34, 108],
    [0.62, 132],
    [0.9, 152],
    [1.18, 164],
    [1.48, 174],
    [1.78, 166],
    [2.06, 150],
    [2.36, 132],
    [2.64, 110],
  ];

  const growRoot = (
    x: number,
    y: number,
    angle: number,
    length: number,
    width: number,
    depth: number,
    budget: { remaining: number },
  ) => {
    if (budget.remaining <= 0) return;
    budget.remaining -= 1;
    const { branch, endX, endY } = makeBranch(
      x,
      y,
      angle,
      length,
      width,
      depth,
      random,
    );
    roots.push(branch);
    if (depth >= 1) {
      rootNodes.push({
        x: endX + (random() - 0.5) * 12,
        y: endY + (random() - 0.5) * 12,
        r: 0.8 + random() * 1.5,
        color: random() > 0.55 ? COLORS.red : COLORS.green,
        delay: random() * 5,
        duration: 3 + random() * 3,
        hot: random() > 0.75,
      });
      if (depth >= 2) {
        const cluster = 2 + Math.floor(random() * 2);
        for (let index = 0; index < cluster; index += 1) {
          rootNodes.push({
            x: endX + (random() - 0.5) * 22,
            y: endY + (random() - 0.5) * 22,
            r: 0.6 + random() * 1.2,
            color: random() > 0.58 ? COLORS.red : COLORS.green,
            delay: random() * 4,
            duration: 3 + random() * 2.5,
            hot: random() > 0.8,
          });
        }
      }
    }
    if (depth >= 4) return;
    const children = depth === 0 ? 2 : random() > 0.3 ? 2 : 3;
    for (let index = 0; index < children; index += 1) {
      const offset = (index - (children - 1) / 2) * (0.28 + random() * 0.16);
      growRoot(
        endX,
        endY,
        angle + offset,
        length * (0.62 + random() * 0.12),
        Math.max(0.7, width * 0.55),
        depth + 1,
        budget,
      );
    }
  };

  for (const [angle, length] of rootStems) {
    growRoot(450, 990, angle, length, 9, 0, { remaining: 22 });
  }
  // Root flare at the base.
  roots.push({
    d: "M414 994 C410 1006 402 1014 392 1022",
    width: 7,
    depth: 0,
    x: 414,
    y: 994,
    endX: 392,
    endY: 1022,
  });
  roots.push({
    d: "M486 994 C490 1006 498 1014 508 1022",
    width: 7,
    depth: 0,
    x: 486,
    y: 994,
    endX: 508,
    endY: 1022,
  });

  // Larger junction nodes.
  for (const branch of branches) {
    if (branch.depth === 1) {
      pushNode(
        branch.endX,
        branch.endY,
        2.2 + random() * 2,
        random() > 0.55 ? COLORS.cyan : COLORS.green,
        true,
      );
    }
  }

  // Active pathways and routed signals.
  for (const branch of branches) {
    if (branch.depth < 2) continue;
    if (random() > 0.62) {
      const color = pickColor(random, 0.4);
      flows.push({
        d: branch.d,
        color,
        delay: random() * 4,
        duration: 2.4 + random() * 3.2,
      });
    }
  }

  const candidateBranches = branches.filter((branch) => branch.depth >= 2);
  const step = Math.max(2, Math.floor(candidateBranches.length / 26));
  for (let index = 0; index < candidateBranches.length; index += step) {
    const branch = candidateBranches[index];
    signals.push({
      d: branch.d,
      color: pickColor(random, 0.5),
      duration: 2.8 + random() * 3.6,
      begin: random() * 3.5,
      reverse: random() > 0.48,
      radius: 1.7 + random() * 1.4,
    });
  }
  for (let index = 0; index < roots.length; index += Math.max(3, Math.floor(roots.length / 8))) {
    const root = roots[index];
    signals.push({
      d: root.d,
      color: random() > 0.58 ? COLORS.red : COLORS.green,
      duration: 3.6 + random() * 3,
      begin: random() * 3,
      reverse: true,
      radius: 1.4 + random() * 1.2,
    });
  }

  // Fine cross-links between nearby twigs turn the canopy into a network.
  const tips = branches
    .filter((branch) => branch.depth >= 4)
    .map((branch) => ({ x: branch.endX, y: branch.endY }));
  for (let index = 0; index < tips.length && links.length < 42; index += 1) {
    const from = tips[index];
    let to: { x: number; y: number } | null = null;
    let bestDistance = 92;
    for (let other = index + 1; other < tips.length; other += 1) {
      const dx = tips[other].x - from.x;
      const dy = tips[other].y - from.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 14 && distance < bestDistance) {
        bestDistance = distance;
        to = tips[other];
      }
    }
    if (!to) continue;
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2 - 8 - random() * 22;
    links.push({
      d: `M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q${midX.toFixed(1)} ${midY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
      color: pickColor(random, 0.3),
      delay: random() * 4,
      duration: 2.8 + random() * 3,
    });
  }

  return {
    branches,
    roots,
    nodes,
    rootNodes,
    flows,
    links,
    signals,
  };
}

export const SIM_TREE = generateTree();

export const TREE_VIEWBOX = { width: TREE_W, height: TREE_H };

export const TREE_COLORS = COLORS;

export { TAU };
