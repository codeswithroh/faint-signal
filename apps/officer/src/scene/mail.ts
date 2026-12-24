import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import type { Group } from "three";
import { Vector3 } from "three";
import { INK } from "./palette.ts";
import { Pen } from "./pen.ts";
import type { Stage } from "./stage.ts";
import { roofOf } from "./stage.ts";

type Way = "out" | "back";

interface Trip {
  letter: Group;
  partner: PartnerId;
  way: Way;
  begins: number;
  lasts: number;
  arrive?: () => void;
}

const FLIGHT = 1400;
const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const drawLetter = (color: string): Group => {
  const pen = new Pen();
  pen.box([1.7, 1.1, 0.1], [0, -0.55, 0], { color: INK.white, weight: 2, finish: "vivid" });
  pen.line([[-0.85, 0.55, 0.08], [0, -0.05, 0.08], [0.85, 0.55, 0.08]], 1.8);
  pen.drum(0.2, 0.06, [0, 0, 0], { color, bare: true, finish: "vivid" }, 0.2, 12);
  pen.at([0, -0.05, 0.1], 0, () => pen.box([0.34, 0.34, 0.06], [0, -0.17, 0], { color, weight: 1.4, finish: "vivid" }));
  return pen.finish();
};

export class Mail {
  private readonly trips = new Set<Trip>();
  private readonly letters: Record<Way, Record<PartnerId, Group>>;

  constructor(private readonly stage: Stage) {
    const set = (color: string) => Object.fromEntries(PARTNERS.map((id) => [id, drawLetter(color)])) as Record<PartnerId, Group>;
    this.letters = { out: set(INK.teal), back: set(INK.red) };
    const all = Object.values(this.letters).flatMap((group) => Object.values(group));
    all.forEach((letter) => (letter.visible = false));
    stage.add(...all);
    stage.onFrame((now) => this.move(now));
  }

  send(partner: PartnerId, way: Way, delay = 0): Promise<void> {
    this.stage.wake();
    return new Promise((arrive) => {
      this.trips.add({ letter: this.letters[way][partner], partner, way, begins: performance.now() + delay, lasts: FLIGHT, arrive });
    });
  }

  clear(): void {
    this.trips.forEach((trip) => (trip.letter.visible = false));
    this.trips.clear();
  }

  private move(now: number): void {
    for (const trip of this.trips) {
      const t = (now - trip.begins) / trip.lasts;
      trip.letter.visible = t > 0 && t < 1;
      if (t >= 1) {
        this.trips.delete(trip);
        trip.arrive?.();
        continue;
      }
      if (t <= 0) continue;
      const ends = [new Vector3(...this.stage.basket), new Vector3(...roofOf(trip.partner))];
      const [from, to] = trip.way === "out" ? ends : ends.reverse();
      const along = ease(t);
      trip.letter.position.lerpVectors(from, to, along);
      trip.letter.position.y += Math.sin(along * Math.PI) * 5;
      trip.letter.rotation.set(Math.sin(now / 130) * 0.2, Math.sin(now / 260) * 0.5, Math.sin(now / 170) * 0.3);
      trip.letter.scale.setScalar(Math.min(1, Math.sin(t * Math.PI) * 4) * 1.2);
    }
  }
}
