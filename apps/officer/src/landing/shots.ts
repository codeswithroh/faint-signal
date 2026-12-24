import type { Shot } from "../scene/stage.ts";

export const SHOTS = {
  hero: { eye: [0, 15, 72], look: [0, 15.6, 0], lens: 32, balloon: [24, 17, 8], night: 0 },
  water: { eye: [-19, 8, 13], look: [-27, 4.6, -13], lens: 34, balloon: [-19.5, 9.5, -6], night: 0, shift: [0.17, 0.02] },
  pharmacy: { eye: [-4, 5, 32], look: [-11, 3.8, 9], lens: 32, balloon: [-3.5, 5.4, 9], night: 0, shift: [-0.18, 0.02] },
  school: { eye: [8.5, 8, 18], look: [18, 5, -13], lens: 32, balloon: [8.5, 7, -6], night: 0, shift: [0.17, 0.02] },
  clinic: { eye: [11, 6, 37], look: [21, 4, 10], lens: 32, balloon: [13, 5.6, 13], night: 0, shift: [-0.18, 0.02] },
  history: { eye: [-34, 24, 60], look: [-6, 6, 0], lens: 34, balloon: [-8, 18, 14], night: 0 },
  wall: { eye: [34, 13, 40], look: [20, 5, 8], lens: 40, balloon: [27, 13, 14], night: 0 },
  weigh: { eye: [2, 46, 46], look: [0, 2, 0], lens: 34, balloon: [2, 9, 1], night: 0 },
  night: { eye: [-8, 21, 72], look: [-2, 23, 0], lens: 36, balloon: [-3, 40, -10], night: 1 },
  parts: { eye: [18, 34, 70], look: [4, 14, 0], lens: 36, balloon: [30, 37, 4], night: 1 },
  finale: { eye: [0, 12, 74], look: [0, 14, 0], lens: 34, balloon: [27, 19, 12], night: 0 },
} satisfies Record<string, Shot>;

export type ShotName = keyof typeof SHOTS;
