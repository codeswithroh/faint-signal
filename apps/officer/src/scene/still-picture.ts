import type { Camera, Scene } from "three";
import { WebGLRenderer } from "three";
import { INK } from "./palette.ts";
import type { Shot } from "./stage.ts";

export type TownRenderer = Pick<WebGLRenderer, "domElement" | "setPixelRatio" | "setSize" | "dispose"> & {
  render(scene: Scene, camera: Camera): void;
};

const HIGH_VIEW = 40;

const pictureFor = ({ night, eye }: Shot): string => {
  if (night > 0.5) return "night";
  return eye[1] > HIGH_VIEW ? "above" : "day";
};

const stillPicture = (canvas: HTMLCanvasElement, shot: () => Shot): TownRenderer => ({
  domElement: canvas,
  setPixelRatio: () => undefined,
  setSize: () => undefined,
  dispose: () => undefined,
  render: () => {
    canvas.dataset.picture = pictureFor(shot());
  },
});

export const createRenderer = (canvas: HTMLCanvasElement, shot: () => Shot): TownRenderer => {
  try {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(INK.paper);
    return renderer;
  } catch {
    return stillPicture(canvas, shot);
  }
};
