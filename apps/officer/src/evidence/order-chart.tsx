import type { PointerEvent } from "react";
import { useState } from "react";
import { Figure } from "./figure.tsx";
import type { Order } from "./results.ts";
import { ORDERS, percent } from "./results.ts";

const BOX = { width: 640, height: 320, left: 40, right: 150, top: 14, bottom: 34 };
const RANGE = [0.3, 0.8] as const;
const COUNT = ORDERS[0].rates.length;
const TICKS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
const LABEL_AT: Record<Order, number> = { planned: 3, random: 5, fixed: 7 };

const x = (index: number): number => BOX.left + (index / (COUNT - 1)) * (BOX.width - BOX.left - BOX.right);
const y = (rate: number): number => BOX.top + ((RANGE[1] - rate) / (RANGE[1] - RANGE[0])) * (BOX.height - BOX.top - BOX.bottom);
const line = (rates: readonly number[]): string => rates.map((rate, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(rate).toFixed(1)}`).join("");

export const OrderChart = () => {
  const [at, setAt] = useState(5);
  const follow = (event: PointerEvent<SVGSVGElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const spot = ((event.clientX - box.left) / box.width) * BOX.width;
    setAt(Math.min(COUNT - 1, Math.max(0, Math.round(((spot - BOX.left) / (BOX.width - BOX.left - BOX.right)) * (COUNT - 1)))));
  };
  return (
    <Figure
      wide
      title="Three planned questions do the work of seven random ones."
      note="The desk always asks what should settle the most doubt. This is how often it names the right cause after each question."
      numbers={{ head: ["Questions", ...ORDERS.map((order) => order.label)], rows: ORDERS[0].rates.map((_, i) => [i + 1, ...ORDERS.map((order) => percent(order.rates[i]))]) }}
    >
      <svg className="order-chart" viewBox={`0 0 ${BOX.width} ${BOX.height}`} role="img" aria-label="Accuracy by number of questions for three orders" onPointerMove={follow} onPointerDown={follow}>
        {TICKS.map((tick) => <g key={tick}><line className="grid" x1={BOX.left} x2={x(COUNT - 1)} y1={y(tick)} y2={y(tick)} /><text x={BOX.left - 8} y={y(tick) + 4} textAnchor="end">{percent(tick)}</text></g>)}
        {ORDERS[0].rates.map((_, i) => <text key={i} className={i === at ? "now" : ""} x={x(i)} y={BOX.height - 10} textAnchor="middle">{i + 1}</text>)}
        <line className="cross" x1={x(at)} x2={x(at)} y1={BOX.top} y2={BOX.height - BOX.bottom} />
        {[...ORDERS].reverse().map((order) => (
          <g key={order.id} className={`line-${order.id}`}>
            <path d={line(order.rates)} pathLength={1} />
            <circle cx={x(at)} cy={y(order.rates[at])} r={6} />
          </g>
        ))}
        {ORDERS.map((order, i) => (
          <g key={order.id} className="reading" transform={`translate(${x(COUNT - 1) + 22} ${BOX.top + 30 + i * 78})`}>
            <line className={`key-${order.id}`} x1={0} x2={22} y1={-20} y2={-20} />
            <text className="big" y={12}>{percent(order.rates[at])}</text>
            <text y={30}>{order.label}</text>
          </g>
        ))}
        {ORDERS.map((order) => order.id === "planned" && <text key={order.id} className="tag" x={x(LABEL_AT.planned)} y={y(order.rates[LABEL_AT.planned]) - 14} textAnchor="end">Planned</text>)}
      </svg>
    </Figure>
  );
};
