import { TableIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useSeen } from "../landing/reveal.tsx";

export interface Numbers {
  head: string[];
  rows: (string | number)[][];
}

interface FigureProps {
  title: string;
  note: ReactNode;
  numbers: Numbers;
  tint?: string;
  wide?: boolean;
  children: ReactNode;
}

export const Figure = ({ title, note, numbers, tint, wide, children }: FigureProps) => {
  const [listed, setListed] = useState(false);
  const [box, seen] = useSeen<HTMLElement>(0.2);
  return (
    <figure ref={box} className={`finding-card${wide ? " wide" : ""}${seen ? " seen" : ""}`} style={{ background: tint }}>
      <figcaption>
        <h2>{title}</h2>
        <button type="button" className="round" aria-pressed={listed} aria-label={listed ? "Show the chart" : "Show the numbers"} data-hint={listed ? "Show the chart" : "Show the numbers"} data-hint-side="below-left" onClick={() => setListed(!listed)}><TableIcon size={18} weight="bold" /></button>
      </figcaption>
      <p>{note}</p>
      {listed ? (
        <div className="numbers"><table>
          <thead><tr>{numbers.head.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{numbers.rows.map((row) => <tr key={String(row[0])}>{row.map((cell, i) => (i ? <td key={i}>{cell}</td> : <th key={i} scope="row">{cell}</th>))}</tr>)}</tbody>
        </table></div>
      ) : children}
    </figure>
  );
};
