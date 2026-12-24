import type { Answer, Belief, PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { askRoundByHand } from "../agent/by-hand.ts";
import { useTown } from "../scene/town-canvas.tsx";
import { caseActions, caseFile, useCase } from "../session.ts";

export type Picks = Partial<Record<PartnerId, string>>;

const suggested = (): Picks => Object.fromEntries(caseFile.suggestions().map(({ question }) => [question.partner, question.id]));

export const useDesk = () => {
  const state = useCase();
  const town = useTown();
  const [picks, setPicks] = useState<Picks>(suggested);
  const [focus, setFocus] = useState<PartnerId | null>(null);
  const [ghost, setGhost] = useState<Belief | null>(null);
  const [viewed, setViewed] = useState<number | null>(null);
  const answered = Object.keys(state.opened).length;
  const round = state.rounds.at(-1);
  const busy = !!round && !round.after && round.asks.some((ask) => ask.status === "asking" || ask.status === "sealed");

  useEffect(() => {
    setPicks(suggested());
    setGhost(null);
    setViewed(null);
  }, [state.drill, state.prior, answered]);

  useEffect(() => setGhost(null), [focus]);

  useEffect(() => {
    town?.mail.clear();
    setFocus(null);
  }, [state.drill, town]);

  const ask = useCallback(async () => {
    setFocus(null);
    const chosen = PARTNERS.flatMap((id) => picks[id] ?? []);
    if (!chosen.length) return;
    await askRoundByHand(caseFile, caseActions, chosen, { deliver: (partner, way) => town?.mail.send(partner, way) ?? Promise.resolve() });
  }, [picks, town]);

  const imagine = useCallback((questionId: string | null, answer: Answer = null) => setGhost(questionId ? caseFile.beliefIf(questionId, answer) : null), []);
  const finding = useMemo(() => caseFile.finding(viewed === null ? undefined : caseFile.answersThrough(viewed)), [state, viewed]);

  return { state, round, busy, picks, setPicks, focus, setFocus, ghost, imagine, viewed, setViewed, ask, finding, answered };
};

export type Desk = ReturnType<typeof useDesk>;
