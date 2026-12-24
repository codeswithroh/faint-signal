import { useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import "./reveal.css";

export const useSeen = <T extends Element>(amount = 0.45): [RefObject<T | null>, boolean] => {
  const target = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: amount });
    watcher.observe(target.current!);
    return () => watcher.disconnect();
  }, [amount]);
  return [target, seen];
};

export const Title = ({ children, as: Tag = "h2", ready = true }: { children: string; as?: "h1" | "h2" | "h3"; ready?: boolean }) => {
  const [target, seen] = useSeen<HTMLHeadingElement>(0.2);
  const words = children.split(" ");
  const middle = (words.length - 1) / 2;
  return (
    <Tag ref={target} className={`title${seen && ready ? " seen" : ""}`} aria-label={children}>
      {words.map((word, i) => (
        <span key={i} aria-hidden="true" style={{ "--from": i - middle, "--turn": `${(i - middle) * 4}deg`, "--wait": `${i * 55}ms` } as object}><i>{word}</i> </span>
      ))}
    </Tag>
  );
};

export const Inked = ({ who, children }: { who: string; children: ReactNode }) => (
  <button type="button" className="inked" data-hint={`${who} knows. The number never leaves.`} aria-label={`Number withheld. Only ${who} knows it.`}>
    <span aria-hidden="true">{children}</span>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9 97 6 4 15 98 14 2 22 97 22 4 30 97 30 6 36" /></svg>
  </button>
);
