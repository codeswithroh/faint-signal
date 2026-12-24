import Lenis from "lenis";
import { useEffect } from "react";
import { isStill, useTown } from "../scene/town-canvas.tsx";
import { mixShot } from "../scene/stage.ts";
import type { ShotName } from "./shots.ts";
import { SHOTS } from "./shots.ts";

interface Stop {
  name: ShotName;
  start: number;
  end: number;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

const measure = (): Stop[] =>
  [...document.querySelectorAll<HTMLElement>("[data-shot]")].map((section) => {
    const top = section.getBoundingClientRect().top + scrollY;
    const room = Math.max(0, section.offsetHeight - innerHeight);
    return { name: section.dataset.shot as ShotName, start: top, end: top + room };
  });

const shotAt = (stops: readonly Stop[], y: number) => {
  const next = stops.findIndex((stop) => stop.start > y);
  if (next === 0) return SHOTS[stops[0].name];
  if (next === -1) return SHOTS[stops[stops.length - 1].name];
  const [from, to] = [stops[next - 1], stops[next]];
  const t = Math.min(1, Math.max(0, (y - from.end) / Math.max(1, to.start - from.end)));
  return mixShot(SHOTS[from.name], SHOTS[to.name], smooth(t));
};

export const useScrollStory = (): void => {
  const town = useTown();
  useEffect(() => {
    if (!town) return;
    let stops = measure();
    let first = true;
    const lenis = isStill() ? null : new Lenis({ lerp: 0.09, anchors: true });
    const aim = (): void => {
      const drawn = document.documentElement.classList.contains("drawn");
      if (!drawn && scrollY < 10) return;
      town.stage.aim(shotAt(stops, scrollY), first ? 0.035 : 0.14);
      if (scrollY > 40) first = false;
      const night = stops.some((stop) => SHOTS[stop.name].night && scrollY > stop.start - innerHeight * 0.45 && scrollY < stop.end + innerHeight * 0.55);
      document.documentElement.classList.toggle("dusk", night);
    };
    const size = new ResizeObserver(() => {
      stops = measure();
    });
    size.observe(document.body);
    const stopWork = town.stage.onFrame((now) => {
      lenis?.raf(now);
      aim();
    });
    return () => {
      stopWork();
      size.disconnect();
      lenis?.destroy();
      document.documentElement.classList.remove("dusk");
    };
  }, [town]);
};
