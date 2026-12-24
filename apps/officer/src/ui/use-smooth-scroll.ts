import Lenis from "lenis";
import { useEffect } from "react";
import { isStill, useTown } from "../scene/town-canvas.tsx";

export const startSmoothScroll = (): Lenis | null => (isStill() ? null : new Lenis({ lerp: 0.09, anchors: true }));

export const useSmoothScroll = (): void => {
  const town = useTown();
  useEffect(() => {
    if (!town) return;
    const lenis = startSmoothScroll();
    const stop = town.stage.onFrame((now) => lenis?.raf(now));
    return () => {
      stop();
      lenis?.destroy();
    };
  }, [town]);
};
