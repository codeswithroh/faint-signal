import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Mail } from "./mail.ts";
import type { Shot } from "./stage.ts";
import { Stage } from "./stage.ts";
import "./town-canvas.css";

export interface TownView {
  stage: Stage;
  mail: Mail;
}

const TownContext = createContext<TownView | null>(null);
export const useTown = (): TownView | null => useContext(TownContext);

export const isStill = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

const OPENING: Shot = { eye: [6, 17, 24], look: [6, 17.6, 4], lens: 30, balloon: [6, 14, 4], night: 0 };

export const TownCanvas = ({ children }: { children: ReactNode }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [town, setTown] = useState<TownView | null>(null);

  useEffect(() => {
    let stage: Stage;
    try {
      stage = new Stage(canvas.current!, OPENING, isStill());
    } catch {
      document.documentElement.classList.add("no-canvas");
      return;
    }
    const follow = (event: PointerEvent): void => stage.point((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
    const size = new ResizeObserver(stage.resize);
    size.observe(canvas.current!);
    window.addEventListener("pointermove", follow, { passive: true });
    stage.start();
    setTown({ stage, mail: new Mail(stage) });
    if (import.meta.env.DEV) Object.assign(window, { town: stage });
    return () => {
      size.disconnect();
      window.removeEventListener("pointermove", follow);
      stage.dispose();
    };
  }, []);

  return (
    <TownContext value={town}>
      <canvas ref={canvas} className="town" aria-hidden="true" />
      {children}
    </TownContext>
  );
};
