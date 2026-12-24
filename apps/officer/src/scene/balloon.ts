import type { Group } from "three";
import { LatheGeometry, Vector2 } from "three";
import { INK } from "./palette.ts";
import { Pen } from "./pen.ts";
import type { Spot } from "./pen.ts";

const PROFILE = [[0.34, 0], [0.62, 0.5], [1.25, 1.35], [1.8, 2.3], [2.02, 3.2], [1.9, 4.1], [1.4, 4.9], [0.7, 5.35], [0.02, 5.5]] as const;

export const drawBalloon = (): Group => {
  const pen = new Pen();
  const envelope = new LatheGeometry(PROFILE.map(([x, y]) => new Vector2(x, y)), 28).translate(0, 1.7, 0);
  pen.shape(envelope, { color: INK.red, bare: true, finish: "vivid" });
  for (let gore = 0; gore < 10; gore += 1) {
    const angle = (gore / 10) * Math.PI * 2;
    pen.line(PROFILE.map(([x, y]): Spot => [Math.cos(angle) * x * 1.01, y + 1.7, Math.sin(angle) * x * 1.01]), 1.5);
    if (gore % 2) pen.line([[Math.cos(angle) * 0.34, 1.7, Math.sin(angle) * 0.34], [Math.cos(angle) * 0.42, 0.72, Math.sin(angle) * 0.42]], 1.1);
  }
  pen.drum(0.36, 0.7, [0, 0, 0], { color: INK.sand, weight: 1.8 }, 0.46, 12);
  pen.drum(0.5, 0.1, [0, 0.68, 0], { color: INK.line, bare: true }, 0.5, 12);
  return pen.finish();
};
