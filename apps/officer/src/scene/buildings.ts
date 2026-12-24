import type { Pen, Spot, Style } from "./pen.ts";
import { INK } from "./palette.ts";

const GLASS: Style = { color: INK.line, finish: "lit", weight: 1 };
const PANE: Style = { color: INK.pale, finish: "lit", weight: 1.1 };
const WOOD: Style = { color: INK.sand };

const windowRow = (pen: Pen, count: number, width: number, y: number, z: number, size: readonly [number, number] = [0.7, 1], style: Style = GLASS): void => {
  for (let i = 0; i < count; i += 1) {
    const x = (i - (count - 1) / 2) * (width / count);
    pen.box([size[0], size[1], 0.06], [x, y, z], style);
    pen.line([[x - size[0] / 2 - 0.1, y - 0.06, z + 0.08], [x + size[0] / 2 + 0.1, y - 0.06, z + 0.08]], 1.8);
  }
};

const door = (pen: Pen, x: number, z: number, height = 1.7, color: string = INK.deepTeal): void => pen.box([0.95, height, 0.08], [x, 0, z], { color, weight: 1.4 });

const chimney = (pen: Pen, spot: Spot, height = 1): void => {
  pen.box([0.42, height, 0.42], spot, { color: INK.blush });
  pen.box([0.56, 0.14, 0.56], [spot[0], spot[1] + height, spot[2]], { color: INK.white });
};

const awning = (pen: Pen, width: number, y: number, z: number, color: string): void => {
  const stripes = Math.round(width / 0.55);
  const step = width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    const x = -width / 2 + i * step;
    pen.slab([[x, z], [x + step, z], [x + step, z + 0.02], [x, z + 0.02]], y, { color: i % 2 ? INK.white : color, bare: true });
    pen.at([x + step / 2, y, z], 0, () => {
      pen.box([step, 0.07, 1.15], [0, -0.34, 0.55], { color: i % 2 ? INK.white : color, weight: 1 });
    });
  }
};

const bricks = (pen: Pen, wide: number, tall: number, z: number, count: number): void => {
  for (let i = 0; i < count; i += 1) {
    const x = pen.random.range(-wide / 2 + 0.15, wide / 2 - 0.5);
    const y = pen.random.range(0.2, tall - 0.2);
    pen.line([[x, y, z], [x + 0.28, y, z]], 0.9);
    pen.line([[x + 0.1, y - 0.12, z], [x + 0.38, y - 0.12, z]], 0.9);
  }
};

const tiles = (pen: Pen, wide: number, rise: number, deep: number, base: number): void => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i += 1) {
      const t = pen.random.range(0.15, 0.85);
      const z = pen.random.range(-deep / 2 + 0.2, deep / 2 - 0.7);
      const x = side * (wide / 2) * t;
      const y = base + rise * (1 - t) + 0.03;
      pen.line([[x, y, z], [x, y, z + 0.45]], 0.9);
    }
  }
};

export const house = (pen: Pen, seed: number): void => {
  const wide = 2.6 + (seed % 3) * 0.35;
  const deep = 2.8 + (seed % 2) * 0.5;
  const tall = seed % 4 === 0 ? 3.4 : 2.1;
  const wall = [INK.white, INK.sand, INK.white, INK.peach][seed % 4];
  const roof = [INK.blush, INK.white, INK.peach, INK.sand][(seed * 3) % 4];
  pen.box([wide, tall, deep], [0, 0, 0], { color: wall });
  pen.gable([wide + 0.5, 1.35, deep + 0.4], [0, tall, 0], { color: roof });
  door(pen, seed % 2 ? 0.55 : -0.55, deep / 2 + 0.03, 1.4, seed % 3 ? INK.line : INK.deepTeal);
  pen.box([0.6, 0.75, 0.06], [seed % 2 ? -0.6 : 0.6, 0.75, deep / 2 + 0.02], GLASS);
  if (tall > 3) windowRow(pen, 2, wide, 2.1, deep / 2 + 0.02, [0.6, 0.75]);
  bricks(pen, wide, tall, deep / 2 + 0.02, 4);
  tiles(pen, wide + 0.5, 1.35, deep, tall);
  chimney(pen, [wide * 0.28, tall + 0.55, -deep * 0.2], 1.1);
};

export const waterWorks = (pen: Pen): void => {
  const tank = (x: number, z: number, radius: number): void => {
    pen.drum(radius, 0.9, [x, 0, z], { color: INK.white }, radius, 36);
    pen.drum(radius - 0.35, 0.05, [x, 0.88, z], { color: INK.teal, weight: 1.2 }, radius - 0.35, 36);
    pen.box([radius * 2 + 0.4, 0.12, 0.4], [x, 1, z], { color: INK.sand });
    pen.drum(0.28, 0.75, [x, 1, z], { color: INK.white }, 0.28, 10);
    for (let ring = 1; ring < 3; ring += 1) {
      const r = (radius - 0.35) * (ring / 3);
      pen.line(Array.from({ length: 13 }, (_, i): Spot => [x + Math.cos(i * 0.24 + ring) * r, 0.95, z + Math.sin(i * 0.24 + ring) * r]), 1);
    }
  };
  tank(-4.6, 2.4, 2.7);
  tank(1.6, 3.6, 2.7);
  pen.box([7, 3.2, 3.6], [0.4, 0, -2.4], { color: INK.peach });
  pen.gable([7.6, 1.7, 4], [0.4, 3.2, -2.4], { color: INK.white });
  windowRow(pen, 5, 6.2, 1.1, -0.56, [0.6, 1.4], PANE);
  chimney(pen, [-2.2, 3.6, -3], 3.6);
  pen.at([6.6, 0, -1.6], 0.3, () => {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      pen.line([[x * 1.25, 0, z * 1.25], [x * 0.85, 5.6, z * 0.85]], 2.4);
      pen.line([[x * 1.05, 2.8, z * 1.05], [-x * 1.05, 2.8, z * 1.05]], 1.2);
      pen.line([[x * 1.25, 0, z * 1.25], [-x * 1.05, 2.8, z * 1.05]], 1);
      pen.line([[x * 1.05, 2.8, z * 1.05], [-x * 0.85, 5.6, z * 0.85]], 1);
    }
    pen.drum(1.75, 2.5, [0, 5.6, 0], { color: INK.teal }, 1.75, 20);
    pen.cone(2, 1.1, [0, 8.1, 0], { color: INK.white, crease: 10 }, 20);
    pen.drum(1.79, 0.12, [0, 6.1, 0], { color: INK.line, bare: true }, 1.79, 20);
    pen.drum(1.79, 0.12, [0, 7.5, 0], { color: INK.line, bare: true }, 1.79, 20);
  });
};

export const pharmacy = (pen: Pen): void => {
  pen.box([6, 4.4, 4.4], [0, 0, 0], { color: INK.white });
  pen.box([6.5, 0.35, 4.9], [0, 4.4, 0], { color: INK.sand });
  pen.box([6, 0.7, 0.2], [0, 4.75, 2.2], { color: INK.white });
  pen.box([6.1, 0.72, 0.16], [0, 2.35, 2.25], { color: INK.deepTeal });
  windowRow(pen, 3, 5.2, 3.35, 2.23, [0.75, 0.75]);
  pen.box([2, 1.5, 0.06], [-1.6, 0.55, 2.24], PANE);
  pen.box([1.5, 1.5, 0.06], [1.95, 0.55, 2.24], PANE);
  for (let i = 0; i < 6; i += 1) pen.drum(0.1, 0.36, [-2.35 + i * 0.3, 0.6, 2.33], { color: i % 2 ? INK.red : INK.teal, weight: 0.9 }, 0.1, 6);
  door(pen, 0.45, 2.24, 2, INK.line);
  awning(pen, 5.8, 2.35, 2.3, INK.red);
  pen.at([3.35, 2.9, 1.7], 0, () => {
    pen.line([[-0.3, 1.15, 0], [0.9, 1.15, 0]], 2.4);
    pen.drum(0.5, 0.95, [0.6, -0.1, 0], { color: INK.teal }, 0.5, 14);
    pen.drum(0.24, 0.24, [0.6, 0.85, 0], { color: INK.white }, 0.24, 12);
    pen.drum(0.52, 0.34, [0.6, 0.16, 0], { color: INK.white, weight: 1 }, 0.52, 14);
  });
  chimney(pen, [-2, 4.75, -1], 1.2);
};

export const school = (pen: Pen): void => {
  pen.box([10, 3.3, 4], [0, 0, 0], { color: INK.sand });
  pen.at([0, 3.3, 0], Math.PI / 2, () => pen.gable([4.6, 1.8, 10.5], [0, 0, 0], { color: INK.blush }));
  windowRow(pen, 4, 3.9, 1.05, 2.04, [0.62, 1.4], GLASS);
  pen.at([-3.4, 0, 0], 0, () => windowRow(pen, 3, 3, 1.05, 2.04, [0.62, 1.4], PANE));
  pen.at([3.4, 0, 0], 0, () => windowRow(pen, 3, 3, 1.05, 2.04, [0.62, 1.4], PANE));
  pen.box([2.3, 5.8, 2.3], [0, 0, 1.3], { color: INK.white });
  pen.box([1.15, 1.35, 0.1], [0, 4, 2.46], GLASS);
  pen.cone(2, 2.4, [0, 5.8, 1.3], { color: INK.teal });
  door(pen, 0, 2.48, 2, INK.red);
  pen.line([[0, 8.2, 1.3], [0, 9.9, 1.3]], 2);
  pen.box([1.1, 0.6, 0.03], [0.56, 9.2, 1.3], { color: INK.red });
  for (const x of [-4.8, -3.6, -2.4, 2.4, 3.6, 4.8]) pen.line([[x, 0, 4.4], [x, 0.8, 4.4]], 1.8);
  pen.line([[-5.4, 0.65, 4.4], [-1.6, 0.65, 4.4]], 1.4);
  pen.line([[1.6, 0.65, 4.4], [5.4, 0.65, 4.4]], 1.4);
  pen.at([5.9, 0, 5.4], 0.4, () => {
    pen.line([[-1, 0, 0], [-0.8, 1.8, 0], [0.8, 1.8, 0], [1, 0, 0]], 1.8);
    pen.line([[-0.35, 1.8, 0], [-0.4, 0.55, 0.2]], 1);
    pen.line([[0.1, 1.8, 0], [0.05, 0.55, 0.2]], 1);
    pen.box([0.6, 0.06, 0.25], [-0.17, 0.5, 0.2], { color: INK.red, weight: 1 });
  });
};

export const clinic = (pen: Pen): void => {
  pen.box([5.2, 4.8, 4.4], [-1, 0, 0], { color: INK.white });
  pen.box([5.7, 0.35, 4.9], [-1, 4.8, 0], { color: INK.teal });
  pen.box([3.6, 2.7, 3.8], [3.4, 0, 0], { color: INK.pale });
  pen.box([4, 0.3, 4.2], [3.4, 2.7, 0], { color: INK.white });
  pen.at([-1, 0, 0], 0, () => {
    windowRow(pen, 4, 4.6, 3.3, 2.23, [0.65, 0.85]);
    windowRow(pen, 2, 5, 0.85, 2.23, [1.1, 1.1], PANE);
  });
  door(pen, -1, 2.25, 2, INK.deepTeal);
  pen.box([1.9, 0.12, 1.3], [-1, 2.2, 2.8], { color: INK.teal });
  pen.line([[-1.8, 0, 3.35], [-1.8, 2.2, 3.35]], 1.8);
  pen.line([[-0.2, 0, 3.35], [-0.2, 2.2, 3.35]], 1.8);
  pen.at([3.4, 0, 0], 0, () => windowRow(pen, 3, 3.2, 0.9, 1.93, [0.65, 1.1], GLASS));
  pen.box([1.9, 0.1, 0.45], [3.2, 0.45, 2.7], WOOD);
  pen.box([1.9, 0.5, 0.08], [3.2, 0.6, 2.46], WOOD);
  for (const x of [2.4, 4]) pen.line([[x, 0, 2.7], [x, 0.45, 2.7]], 1.8);
  pen.at([-1, 5.15, 0], 0, () => {
    pen.box([1.5, 1, 0.9], [0, 0, 0], { color: INK.sand });
    pen.line([[0, 1, 0], [0, 2.8, 0]], 1.8);
  });
};

export const telegraphPole = (pen: Pen): void => {
  pen.drum(0.09, 6.4, [0, 0, 0], { color: INK.line, bare: true, finish: "flat" }, 0.07, 6);
  pen.line([[-0.8, 5.9, 0], [0.8, 5.9, 0]], 2.4);
  pen.line([[-0.55, 5.4, 0], [0.55, 5.4, 0]], 2);
};

export const fir = (pen: Pen, height: number): void => {
  pen.line([[0, 0, 0], [0, height * 0.2, 0]], 2.4);
  for (let layer = 0; layer < 4; layer += 1) {
    const y = height * (0.12 + layer * 0.21);
    pen.cone(height * (0.24 - layer * 0.045), height * 0.32, [0, y, 0], { color: INK.line, finish: "flat", bare: true }, 7);
  }
};

export const roundTree = (pen: Pen, size: number): void => {
  pen.line([[0, 0, 0], [0, size * 1.1, 0]], 2.6);
  pen.ball(size * 0.62, [0, size * 1.5, 0], { color: INK.pale, bare: true });
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.7;
    pen.line(Array.from({ length: 5 }, (_, j): Spot => [Math.cos(a + j * 0.22) * size * 0.64, size * (1.15 + (i % 4) * 0.24), Math.sin(a + j * 0.22) * size * 0.64]), 1.3);
  }
};
