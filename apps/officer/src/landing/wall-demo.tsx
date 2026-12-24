import { countScore, levelOf, meaningOf } from "@faint-signal/core";
import { HandGrabbingIcon, LockKeyIcon } from "@phosphor-icons/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useMemo, useState } from "react";
import { Dial } from "@faint-signal/look/dial";
import { ViewLink } from "../ui/link.tsx";
import { Title } from "./reveal.tsx";
import "./wall-demo.css";

const PAST_WEEKS = [168, 152, 181, 160, 174, 149, 170, 163];
const TALLEST = 320;
const START = 246;
const BAR = 34;
const STEP = 44;
const BASE = 210;

const height = (value: number): number => (value / TALLEST) * 190;
const wobble = (i: number): string => {
  const x = 12 + i * STEP;
  const top = BASE - height(PAST_WEEKS[i]);
  return `M${x} ${BASE}L${x + 1} ${top + 1}L${x + BAR - 1} ${top - 1}L${x + BAR} ${BASE}Z`;
};

export const WallDemo = () => {
  const [now, setNow] = useState(START);
  const level = useMemo(() => levelOf(countScore([...PAST_WEEKS, now].flatMap((week) => new Array<number>(7).fill(week / 7)))), [now]);
  const limit = (value: number): number => Math.round(Math.min(TALLEST, Math.max(40, value)));
  const drag = (event: PointerEvent<SVGSVGElement>): void => {
    if (event.type === "pointermove" && !event.buttons) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const box = event.currentTarget.getBoundingClientRect();
    const y = ((event.clientY - box.top) / box.height) * 250;
    setNow(limit(((BASE - y) / 190) * TALLEST));
  };
  const nudge = (event: KeyboardEvent): void => {
    const change = { ArrowUp: 6, ArrowRight: 6, ArrowDown: -6, ArrowLeft: -6 }[event.key];
    if (!change) return;
    event.preventDefault();
    setNow((value) => limit(value + change));
  };
  const x = 12 + PAST_WEEKS.length * STEP + 8;
  const top = BASE - height(now);
  return (
    <div className="sheet wide wall-demo">
      <Title>The records stay inside. One level goes out.</Title>
      <div className="wall-stage">
        <figure>
          <figcaption>Inside the pharmacy</figcaption>
          <svg viewBox="0 0 420 250" onPointerDown={drag} onPointerMove={drag} role="slider" tabIndex={0} aria-label="Boxes sold this week" aria-valuemin={40} aria-valuemax={TALLEST} aria-valuenow={now} onKeyDown={nudge}>
            {PAST_WEEKS.map((_, i) => <path key={i} d={wobble(i)} className="past" />)}
            <path d={`M4 ${BASE}H414`} className="floor" />
            <path d={`M${x} ${BASE}V${top}H${x + BAR}V${BASE}Z`} className="now" />
            <g transform={`translate(${x + BAR / 2} ${top})`} className="handle"><circle r="13" /><path d="M-5 -2 0 -7 5 -2M-5 2 0 7 5 2" /></g>
            <text x="188" y="238">the last eight weeks</text>
            <text x={x + BAR / 2} y="238">this week</text>
          </svg>
          <p className="try"><HandGrabbingIcon size={20} weight="fill" /> Drag this week's bar. {now} boxes.</p>
        </figure>
        <div className="bricks" aria-hidden="true" />
        <figure className="outside">
          <figcaption>Outside</figcaption>
          <Dial answer={level} size={190} label="What leaves" />
          <output key={level}><strong>Level {level}</strong> {meaningOf(level)}</output>
        </figure>
      </div>
      <p>The pharmacy compares this week with its own last eight weeks and shares the result as 0, 1, 2 or 3. The window and the zones are fixed, so nobody can ask narrower questions until one customer shows.</p>
      <ViewLink to="break-in" className="pill"><LockKeyIcon size={18} weight="fill" /> Try to break in</ViewLink>
    </div>
  );
};
