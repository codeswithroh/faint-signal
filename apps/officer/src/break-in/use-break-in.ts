import type { PartnerId } from "@faint-signal/core";
import { useCallback, useMemo, useState } from "react";
import type { Exchange, Target } from "./attacks.ts";
import { liveTarget } from "./target.ts";

export interface Try extends Exchange {
  number: number;
  partner: PartnerId;
  name: string;
  ms: number;
}

export const useBreakIn = () => {
  const [partner, setPartner] = useState<PartnerId>("pharmacy");
  const [tries, setTries] = useState<Try[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const target = useMemo(() => liveTarget(partner), [partner]);

  const attempt = useCallback(async (id: string, name: string, run: (target: Target) => Promise<Exchange>) => {
    setBusy(id);
    setProblem(null);
    const begins = performance.now();
    try {
      const exchange = await run(target);
      const ms = Math.round(performance.now() - begins);
      setTries((before) => [...before, { ...exchange, number: before.length + 1, partner, name, ms }]);
    } catch {
      setProblem("That site did not reply, so this try does not count. Try again.");
    }
    setBusy(null);
  }, [target, partner]);

  return { partner, setPartner, tries, busy, problem, attempt };
};
