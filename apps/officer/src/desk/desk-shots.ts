import type { PartnerId } from "@faint-signal/core";
import type { Shot } from "../scene/stage.ts";
import { SHOTS } from "../landing/shots.ts";

const OVERVIEW: Shot = { eye: [-1, 51, 70], look: [-2, 0, -4], lens: 34, balloon: [2, 13, 1], night: 0, shift: [0.07, 0.0] };
const NARROW: Shot = { ...OVERVIEW, eye: [0, 66, 90], look: [0, 0, -2], shift: [0, 0.03] };
const HOVER: Record<PartnerId, readonly [number, number, number]> = { water: [-19, 11, -8], pharmacy: [-4, 7.5, 8], school: [9, 10, -9], clinic: [13, 7.5, 11] };

export const deskShot = (focus: PartnerId | null): Shot => {
  const narrow = innerWidth <= 760;
  if (!focus) return narrow ? NARROW : OVERVIEW;
  const near = SHOTS[focus];
  return {
    ...near,
    eye: [near.eye[0] + (near.eye[0] - near.look[0]) * 0.3, near.eye[1] + 7, near.eye[2] + (near.eye[2] - near.look[2]) * 0.3],
    balloon: HOVER[focus],
    shift: narrow ? [0, 0.12] : [0.02, -0.06],
  };
};
