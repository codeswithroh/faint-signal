import { useEffect, useRef, useState } from "react";
import { useTown } from "../scene/town-canvas.tsx";
import "./opening.css";

const DRAWING_TIME = 2100;
const QUICK_TIME = 500;
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const Opening = ({ quick }: { quick: boolean }) => {
  const town = useTown();
  const [done, setDone] = useState(false);
  const count = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    if (!town || done) return;
    const length = quick ? QUICK_TIME : DRAWING_TIME;
    const begins = performance.now();
    let frame = 0;
    town.stage.drawn = 0;
    const step = (now: number): void => {
      const t = Math.min(1, (now - begins) / length);
      town.stage.drawn = smooth(t);
      if (count.current) count.current.value = String(Math.round(t * 100));
      if (t < 1) frame = requestAnimationFrame(step);
      else {
        setDone(true);
        document.documentElement.classList.add("drawn");
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [town, quick, done]);

  return (
    <div className="opening" data-done={done} aria-hidden={done}>
      <p>Drawing Tarrow</p>
      <output ref={count}>0</output>
    </div>
  );
};
