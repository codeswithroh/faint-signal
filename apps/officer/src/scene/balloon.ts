import type { Group } from "three";
import { LatheGeometry, Vector2 } from "three";
import { INK } from "./palette.ts";
import { Pen } from "./pen.ts";
import type { Spot } from "./pen.ts";

const PROFILE = [[0.34, 0], [0.62, 0.5], [1.25, 1.35], [1.8, 2.3], [2.02, 3.2], [1.9, 4.1], [1.4, 4.9], [0.7, 5.35], [0.02, 5.5]] as const;

const BANDS = [[0, 1], [1.5, 2.3], [2.85, 4.05], [4.6, 5.5]] as const;

const widthAt = (height: number): number => {
  const next = Math.max(1, PROFILE.findIndex(([, y]) => y >= height));
  const [[x0, y0], [x1, y1]] = [PROFILE[next - 1], PROFILE[next]];
  return x0 + ((x1 - x0) * (height - y0)) / (y1 - y0);
};

const slice = (from: number, to: number): LatheGeometry => {
  const between = PROFILE.filter(([, y]) => y > from && y < to);
  return new LatheGeometry([[widthAt(from), from], ...between, [widthAt(to), to]].map(([x, y]) => new Vector2(x, y)), 28).translate(0, 1.7, 0);
};

export const drawBalloon = (): Group => {
  const pen = new Pen();
  BANDS.forEach(([from, to], i) => {
    pen.shape(slice(from, to), { color: INK.red, bare: true, finish: "vivid" });
    if (BANDS[i + 1]) pen.shape(slice(to, BANDS[i + 1][0]), { color: INK.white, bare: true });
  });
  for (let gore = 0; gore < 10; gore += 1) {
    const angle = (gore / 10) * Math.PI * 2;
    pen.line(PROFILE.map(([x, y]): Spot => [Math.cos(angle) * x * 1.01, y + 1.7, Math.sin(angle) * x * 1.01]), 1.5);
    if (gore % 2) pen.line([[Math.cos(angle) * 0.34, 1.7, Math.sin(angle) * 0.34], [Math.cos(angle) * 0.42, 0.72, Math.sin(angle) * 0.42]], 1.1);
  }
  pen.drum(0.36, 0.7, [0, 0, 0], { color: INK.sand, weight: 1.8 }, 0.46, 12);
  pen.drum(0.5, 0.1, [0, 0.68, 0], { color: INK.line, bare: true }, 0.5, 12);
  return pen.finish();
};
