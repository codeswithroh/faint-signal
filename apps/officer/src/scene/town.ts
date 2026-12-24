import type { PartnerId } from "@faint-signal/core";
import type { Group } from "three";
import { CatmullRomCurve3, Vector3 } from "three";
import { clinic, fir, house, pharmacy, roundTree, school, telegraphPole, waterWorks } from "./buildings.ts";
import { INK } from "./palette.ts";
import { Pen } from "./pen.ts";
import type { Spot } from "./pen.ts";

interface Plot {
  spot: Spot;
  turn: number;
  roof: number;
  clear: number;
  draw: (pen: Pen) => void;
}

export const PLOTS: Record<PartnerId, Plot> = {
  water: { spot: [-27, 0, -14], turn: 0.35, roof: 10, clear: 10, draw: waterWorks },
  pharmacy: { spot: [-11, 0, 9], turn: 0.25, roof: 6.4, clear: 5.5, draw: pharmacy },
  school: { spot: [18, 0, -13], turn: -0.25, roof: 10, clear: 8.5, draw: school },
  clinic: { spot: [21, 0, 10], turn: -0.35, roof: 7.6, clear: 6.5, draw: clinic },
};

export const SQUARE: Spot = [2, 0, 1];

const RIVER: readonly Spot[] = [[-75, 0, 2], [-44, 0, 4], [-30, 0, 14], [-12, 0, 24], [8, 0, 27], [34, 0, 24], [75, 0, 34]];
const ROADS: readonly (readonly Spot[])[] = [
  [[-24, 0, -5], [-12, 0, -2], [2, 0, 1], [12, 0, -3], [19, 0, -6]],
  [[-9, 0, 14], [-3, 0, 8], [2, 0, 1], [6, 0, -14], [12, 0, -34]],
  [[2, 0, 1], [10, 0, 9], [19, 0, 15], [36, 0, 13], [70, 0, 8]],
];
const WIRES: readonly Spot[] = [[-17, 0, -10], [-9, 0, -5], [-3, 0, 3.5], [6, 0, 4], [12.5, 0, 6], [27.5, 0, 0], [28, 0, -9]];

const curveOf = (points: readonly Spot[]): CatmullRomCurve3 => new CatmullRomCurve3(points.map((point) => new Vector3(...point)));

const ribbon = (pen: Pen, points: readonly Spot[], width: number, y: number, color: string, edge = 1.8): void => {
  const curve = curveOf(points);
  const steps = 64;
  const sides: [Spot[], Spot[]] = [[], []];
  for (let i = 0; i <= steps; i += 1) {
    const point = curve.getPoint(i / steps);
    const along = curve.getTangent(i / steps);
    const wide = (width / 2) * (1 + 0.12 * Math.sin(i * 0.9));
    sides[0].push([point.x - along.z * wide, y, point.z + along.x * wide]);
    sides[1].push([point.x + along.z * wide, y, point.z - along.x * wide]);
  }
  for (let i = 0; i < steps; i += 1) {
    const corners = [sides[0][i], sides[0][i + 1], sides[1][i + 1], sides[1][i]];
    pen.slab(corners.map(([x, , z]) => [x, z] as const), y, { color, bare: true });
  }
  if (edge) sides.forEach((side) => pen.line(side, edge));
};

const hills = (pen: Pen): void => {
  const ranges = [
    { z: -58, height: 11, color: INK.peach, rough: 0.9, phase: 0.4 },
    { z: -76, height: 19, color: INK.sand, rough: 1.1, phase: 2.1 },
    { z: -98, height: 30, color: INK.blush, rough: 1.4, phase: 4.2 },
  ];
  for (const { z, height, color, rough, phase } of ranges) {
    const top: Spot[] = Array.from({ length: 91 }, (_, i) => {
      const x = (i - 45) * 4.4;
      const y = height * (0.55 + 0.3 * Math.sin(x * 0.03 * rough + phase) + 0.15 * Math.sin(x * 0.083 + phase * 2));
      return [x, y, z];
    });
    for (let i = 1; i < top.length; i += 1) {
      const [a, b] = [top[i - 1], top[i]];
      pen.facet([[a[0], -1, z], [b[0], -1, z], b, a], { color, bare: true });
    }
    pen.line(top, 1.8);
    for (let i = 4; i < 88; i += 5) {
      const [x, y] = top[i];
      pen.line([[x, y - 0.8, z + 0.3], [x + 1.4, y * 0.62, z + 0.3]], 1);
      pen.line([[x + 1.2, y - 1, z + 0.3], [x + 2.2, y * 0.7, z + 0.3]], 0.9);
    }
  }
};

const fields = (pen: Pen): void => {
  const field = (x: number, z: number, turn: number, wide: number, deep: number, color: string): void =>
    pen.at([x, 0, z], turn, () => {
      pen.slab([[-wide, -deep], [wide, -deep], [wide * 1.15, deep], [-wide * 1.15, deep]], 0.03, { color, weight: 1.4 });
      const rows = Math.round(wide * 0.9);
      for (let i = 1; i < rows; i += 1) {
        const t = (i / rows) * 2 - 1;
        pen.line([[t * wide, 0.05, -deep], [t * wide * 1.15, 0.05, deep]], 1);
      }
    });
  field(-44, 24, 0.3, 9, 7, INK.sand);
  field(-22, 38, -0.15, 13, 7, INK.peach);
  field(10, 41, 0.1, 14, 8, INK.sand);
  field(42, -8, 0.25, 9, 9, INK.peach);
  field(-50, -34, 0.2, 10, 8, INK.sand);
  field(44, 42, -0.2, 14, 9, INK.peach);
};

const square = (pen: Pen): void => {
  pen.at(SQUARE, 0, () => {
    pen.drum(4.6, 0.12, [0, 0, 0], { color: INK.sand }, 4.6, 40);
    pen.drum(1.5, 0.55, [0, 0.1, 0], { color: INK.white }, 1.5, 24);
    pen.drum(1.28, 0.04, [0, 0.55, 0], { color: INK.teal, weight: 1 }, 1.28, 24);
    pen.drum(0.16, 1.5, [0, 0.4, 0], { color: INK.white }, 0.12, 8);
    pen.drum(0.5, 0.12, [0, 1.7, 0], { color: INK.white }, 0.6, 14);
  });
};

const far = (x: number, z: number, points: readonly Spot[], gap: number): boolean => points.every(([a, , b]) => Math.hypot(x - a, z - b) > gap);

const sampled = (points: readonly Spot[]): Spot[] => curveOf(points).getPoints(40).map(({ x, z }) => [x, 0, z]);

const settle = (pen: Pen): void => {
  const { random } = pen;
  const paths = [...ROADS, RIVER].flatMap(sampled);
  const taken: Spot[] = [];
  const isFree = (x: number, z: number, gap: number, pathGap: number): boolean =>
    Object.values(PLOTS).every(({ spot, clear }) => Math.hypot(x - spot[0], z - spot[2]) > clear + gap * 0.4) &&
    far(x, z, [SQUARE], 6.5) && far(x, z, paths, pathGap) && far(x, z, taken, gap) && far(x, z, WIRES, 2.2);
  const inView = (x: number, z: number): boolean =>
    Object.values(PLOTS).some(({ spot, turn }) => {
      const [dx, dz] = [x - spot[0], z - spot[2]];
      const ahead = dx * Math.sin(turn) + dz * Math.cos(turn);
      const aside = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
      return ahead > 0 && ahead < 17 && aside < 7;
    });
  const scatter = (count: number, reach: Spot, centre: Spot, gap: number, pathGap: number, draw: (index: number) => void): void => {
    let placed = 0;
    for (let tries = 0; tries < 4000 && placed < count; tries += 1) {
      const x = centre[0] + random.range(-reach[0], reach[0]);
      const z = centre[2] + random.range(-reach[2], reach[2]);
      if (!isFree(x, z, gap, pathGap) || inView(x, z)) continue;
      taken.push([x, 0, z]);
      pen.at([x, 0, z], random.range(-0.5, 0.5), () => draw(placed));
      placed += 1;
    }
  };
  scatter(44, [46, 0, 22], [0, 0, -3], 4.4, 3.4, (i) => house(pen, i + random.integer(0, 6)));
  scatter(46, [44, 0, 26], [0, 0, 0], 2.4, 2.4, (i) => (i % 3 ? roundTree(pen, random.range(0.9, 1.5)) : fir(pen, random.range(2.6, 4))));
  scatter(120, [90, 0, 9], [0, 0, -46], 1.5, 2.4, () => fir(pen, random.range(3.5, 8)));
  scatter(26, [30, 0, 8], [-60, 0, 14], 2, 3.5, () => fir(pen, random.range(3, 6)));
  scatter(26, [22, 0, 16], [68, 0, 16], 2, 3.5, () => fir(pen, random.range(3, 6)));
};

const wires = (pen: Pen): void => {
  WIRES.forEach((spot) => pen.at(spot, 0.4, () => telegraphPole(pen)));
  for (let i = 1; i < WIRES.length; i += 1) {
    const [a, b] = [WIRES[i - 1], WIRES[i]];
    for (const [side, height] of [[-0.7, 5.95], [0.7, 5.95], [0, 5.45]] as const) {
      pen.line(Array.from({ length: 9 }, (_, j): Spot => {
        const t = j / 8;
        return [a[0] + (b[0] - a[0]) * t + side, height - Math.sin(t * Math.PI) * 0.8, a[2] + (b[2] - a[2]) * t];
      }), 0.9);
    }
  }
};

const mainPipe = (pen: Pen): void => {
  const reach: readonly Spot[] = [[-22, 0, -9], [-14, 0, 2], [-9, 0, 5], [2, 0, 4.5], [12, 0, 4], [17, 0, 6]];
  const branch: readonly Spot[] = [[2, 0, 4.5], [8, 0, 0], [15, 0, -8]];
  [reach, branch].forEach((points) => ribbon(pen, points, 0.7, 0.07, INK.teal, 1.2));
};

export const drawTown = (): Group => {
  const pen = new Pen();
  pen.slab([[-260, -120], [260, -120], [260, 200], [-260, 200]], 0, { color: INK.paper, bare: true });
  hills(pen);
  fields(pen);
  ribbon(pen, RIVER, 5.5, 0.05, INK.pale, 2);
  ROADS.forEach((road) => ribbon(pen, road, 2.3, 0.06, INK.white, 1.3));
  mainPipe(pen);
  square(pen);
  for (const { spot, turn, draw } of Object.values(PLOTS)) pen.at(spot, turn, () => draw(pen));
  wires(pen);
  settle(pen);
  return pen.finish();
};
