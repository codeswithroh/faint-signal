import type { PartnerId } from "@faint-signal/core";
import { Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3 } from "three";
import { drawBalloon } from "./balloon.ts";
import { inkUniforms, skyMaterial } from "./ink.ts";
import type { Spot } from "./pen.ts";
import { createRenderer } from "./still-picture.ts";
import type { TownRenderer } from "./still-picture.ts";
import { PLOTS, SQUARE, drawTown } from "./town.ts";

export interface Shot {
  eye: Spot;
  look: Spot;
  lens: number;
  balloon: Spot;
  night: number;
  shift?: readonly [number, number];
}

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixSpot = (a: Spot, b: Spot, t: number): Spot => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const NO_SHIFT = [0, 0] as const;

export const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  eye: mixSpot(a.eye, b.eye, t),
  look: mixSpot(a.look, b.look, t),
  balloon: mixSpot(a.balloon, b.balloon, t),
  lens: mix(a.lens, b.lens, t),
  night: mix(a.night, b.night, t),
  shift: [mix((a.shift ?? NO_SHIFT)[0], (b.shift ?? NO_SHIFT)[0], t), mix((a.shift ?? NO_SHIFT)[1], (b.shift ?? NO_SHIFT)[1], t)],
});

const FASTEST_FRAME = 1000 / 90;
const SLOW_GAP = 70;
const SLOW_TICKS = 5;
const PAUSE_GAP = 3000;
const SLOW_RATIO = { moving: 0.5, resting: 1 } as const;
const NEARLY_THERE = 0.05;
const AWAKE_FOR = 2500;
const LONGEST_STEP = { fast: 3, slow: 20 } as const;

const placeOf = ({ eye, look, balloon, night }: Shot): number[] => [...eye, ...look, ...balloon, night];
const apart = (from: Shot, to: Shot): number => {
  const goal = placeOf(to);
  return Math.max(...placeOf(from).map((value, i) => Math.abs(value - goal[i])));
};

export class Stage {
  private readonly renderer: TownRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 1, 500);
  private readonly balloon = drawBalloon();
  private readonly pointer = { x: 0, y: 0, dx: 0, dy: 0 };
  private readonly frameWork = new Set<(time: number) => void>();
  private shot: Shot | null = null;
  private target: Shot;
  private ease = 0.12;
  private last = 0;
  private running = false;
  private lastTick = 0;
  private slowTicks = 0;
  private slow = false;
  private awakeUntil = 0;
  private resting = false;
  readonly props = new Group();

  constructor(canvas: HTMLCanvasElement, start: Shot, private readonly still: boolean) {
    this.renderer = createRenderer(canvas, () => this.target);
    const sky = new Mesh(new PlaneGeometry(), skyMaterial());
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.scene.add(sky, drawTown(), this.balloon, this.props);
    this.target = start;
    this.resize();
  }

  readonly resize = (): void => {
    const { clientWidth: width, clientHeight: height } = this.renderer.domElement;
    const ratio = this.slow ? SLOW_RATIO[this.resting ? "resting" : "moving"] : Math.min(devicePixelRatio, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    inkUniforms.resolution.value.set(width * ratio, height * ratio);
    inkUniforms.scale.value = ratio;
    if (this.shot) this.draw(this.last);
  };

  readonly point = (x: number, y: number): void => {
    this.pointer.x = x;
    this.pointer.y = y;
  };

  aim(shot: Shot, ease = 0.12): void {
    this.target = shot;
    this.ease = this.still ? 1 : ease;
  }

  onFrame(work: (time: number) => void): () => void {
    this.frameWork.add(work);
    this.wake();
    return () => this.frameWork.delete(work);
  }

  wake(): void {
    this.awakeUntil = performance.now() + AWAKE_FOR;
  }

  set drawn(amount: number) {
    this.wake();
    inkUniforms.draw.value = amount;
  }

  get basket(): Spot {
    const { x, y, z } = this.balloon.position;
    return [x, y + 0.4, z];
  }

  add(...objects: Group[]): void {
    this.props.add(...objects);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    const tick = (now: number): void => {
      if (!this.running) return;
      requestAnimationFrame(tick);
      this.watchSpeed(now);
      if (document.hidden || now - this.last < FASTEST_FRAME) return;
      if (this.slow) this.drawSparingly(now);
      else this.draw(now);
    };
    requestAnimationFrame(tick);
  }

  private drawSparingly(now: number): void {
    if (this.resting) this.frameWork.forEach((work) => work(now));
    const settled = !!this.shot && now > this.awakeUntil && apart(this.shot, this.target) < NEARLY_THERE;
    if (settled && this.resting) return;
    if (settled === this.resting) return this.draw(now);
    this.resting = settled;
    this.last = now;
    this.resize();
  }

  private watchSpeed(now: number): void {
    const gap = now - this.lastTick;
    this.lastTick = now;
    if (this.slow || document.hidden || gap > PAUSE_GAP) return;
    this.slowTicks = gap > SLOW_GAP ? this.slowTicks + 1 : Math.max(0, this.slowTicks - 1);
    if (this.slowTicks < SLOW_TICKS) return;
    this.slow = true;
    document.documentElement.classList.add("slow-machine");
    this.resize();
  }

  stop(): void {
    this.running = false;
  }

  draw(now: number): void {
    const step = Math.min(LONGEST_STEP[this.slow ? "slow" : "fast"], Math.max(0.2, (now - this.last) / 16.7));
    this.last = now;
    const follow = 1 - (1 - this.ease) ** step;
    this.shot = this.shot ? mixShot(this.shot, this.target, follow) : this.target;
    this.pointer.dx = mix(this.pointer.dx, this.pointer.x, 0.05 * step);
    this.pointer.dy = mix(this.pointer.dy, this.pointer.y, 0.05 * step);
    this.frameWork.forEach((work) => work(now));
    this.pose(this.shot, now);
    this.renderer.render(this.scene, this.camera);
  }

  private pose({ eye, look, lens, balloon, night, shift = NO_SHIFT }: Shot, now: number): void {
    const { camera } = this;
    const distance = Math.hypot(eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]);
    const sway = this.still ? 0 : distance * 0.02;
    camera.position.set(eye[0] + this.pointer.dx * sway, eye[1] - this.pointer.dy * sway * 0.6, eye[2]);
    camera.lookAt(...look);
    const narrow = camera.aspect < 1 ? Math.min(1.9, 1 / camera.aspect ** 0.75) : 1;
    camera.fov = Math.min(80, lens * narrow);
    const { x, y } = inkUniforms.resolution.value;
    const across = camera.aspect < 1 ? 0 : shift[0];
    camera.setViewOffset(x, y, -across * x, -shift[1] * y, x, y);
    camera.updateProjectionMatrix();
    const bob = this.still ? 0 : now / 1000;
    this.balloon.position.set(balloon[0] + Math.sin(bob * 0.5) * 0.25, balloon[1] + Math.sin(bob * 0.8) * 0.3, balloon[2]);
    this.balloon.rotation.y = bob * 0.12;
    inkUniforms.night.value = night;
    inkUniforms.time.value = bob;
    inkUniforms.fog.value.set(distance + 45, distance + 150);
  }

  place(spot: Spot): { x: number; y: number; visible: boolean } {
    const point = new Vector3(...spot).project(this.camera);
    const { clientWidth, clientHeight } = this.renderer.domElement;
    return { x: ((point.x + 1) / 2) * clientWidth, y: ((1 - point.y) / 2) * clientHeight, visible: point.z < 1 };
  }

  dispose(): void {
    this.stop();
    this.renderer.dispose();
  }
}

export const roofOf = (partner: PartnerId, lift = 0): Spot => {
  const { spot, roof } = PLOTS[partner];
  return [spot[0], roof + lift, spot[2]];
};

export { SQUARE };
