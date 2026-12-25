import { useKeptOpen } from "@faint-signal/look/use-kept-open";
import type { PartnerId } from "@faint-signal/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { partnerAt } from "../investigation/partners.ts";
import { useTown } from "../scene/town-canvas.tsx";
import { caseActions, caseFile } from "../session.ts";
import { isPlannedRequest } from "./request-check.ts";
import type { ConfirmItem, ConsentAnswer, ConsentInfo, Engine, TraceEvent } from "./runtime.ts";
import { bootRuntime } from "./runtime.ts";
import { hasModel, workWithoutModel } from "./without-model.ts";

interface Waiting<Item, Answer> {
  item: Item;
  answer: (value: Answer) => void;
}

interface Assistant {
  open: boolean;
  close: () => void;
  show: () => void;
  mount: () => void;
  state: "sleeping" | "waking" | "ready" | "broken";
  consent: Waiting<ConsentInfo, ConsentAnswer> | null;
  confirm: Waiting<ConfirmItem[], boolean> | null;
  fixedSteps: boolean;
  say: (text: string) => void;
  allowRound: () => void;
  forget: () => void;
}

const AssistantContext = createContext<Assistant | null>(null);

export const useAssistant = (): Assistant => {
  const assistant = useContext(AssistantContext);
  if (!assistant) throw new Error("The assistant provider is missing.");
  return assistant;
};

const SETTINGS = "#agent-app [data-ns-slot='settings'] details";

const WELCOME = "I question four organisations for you and work out which cause fits. They answer in levels, never in numbers.";

const settle = (): void => {
  document.querySelectorAll<HTMLDetailsElement>(SETTINGS).forEach((box) => { box.open = false; });
  const welcome = document.querySelector("#agent-app .ns-msgs > .bot");
  if (welcome) welcome.textContent = WELCOME;
};

const sayInChat = (text: string): void => {
  const input = document.querySelector<HTMLInputElement>("#agent-app #ns-input");
  if (!input) return;
  input.value = text;
  document.querySelector<HTMLButtonElement>("#agent-app #ns-send")?.click();
};

const roundKey = (): string => `${caseFile.snapshot().drill.id}:${caseFile.currentRound?.number ?? 0}`;

export const AssistantProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useKeptOpen();
  const [state, setState] = useState<Assistant["state"]>("sleeping");
  const [fixedSteps, setFixedSteps] = useState(false);
  const [consent, setConsent] = useState<Assistant["consent"]>(null);
  const [confirm, setConfirm] = useState<Assistant["confirm"]>(null);
  const engine = useRef<Engine | null>(null);
  const started = useRef(false);
  const allowedRound = useRef<string | null>(null);
  const town = useTown();
  const townNow = useRef(town);
  townNow.current = town;
  caseActions.courier = { deliver: (partner, way) => townNow.current?.mail.send(partner, way) ?? Promise.resolve() };

  const ask = useCallback(<Item, Answer>(put: (waiting: Waiting<Item, Answer> | null) => void, item: Item): Promise<Answer> => {
    setOpen(true);
    return new Promise((resolve) => {
      put({ item, answer: (value) => { put(null); resolve(value); } });
    });
  }, []);

  const watch = useCallback((event: TraceEvent) => {
    if (event.phase === "start" && !event.peerOrigin) {
      if (engine.current) setFixedSteps(!hasModel(engine.current));
      document.querySelectorAll<HTMLDetailsElement>(SETTINGS).forEach((box) => { box.open = false; });
    }
    const partner = event.peerOrigin ? partnerAt(event.peerOrigin)?.id : undefined;
    if (!partner || event.kind !== "remote_call" || event.phase === "update") return;
    const travel = (way: "out" | "back"): void => void townNow.current?.mail.send(partner as PartnerId, way);
    if (event.phase === "end" && event.status === "ok") {
      caseFile.mark(partner, "sealed");
      travel("back");
    } else if (event.phase === "end") caseFile.mark(partner, "failed");
    else {
      caseFile.mark(partner, "asking");
      travel("out");
    }
  }, []);

  const mount = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setState("waking");
    bootRuntime("#agent-app")
      .then(({ engine: booted, trace }) => {
        engine.current = booted;
        workWithoutModel(booted);
        setFixedSteps(!hasModel(booted));
        if (!hasModel(booted)) settle();
        booted.onConsent = async (info) => {
          if (allowedRound.current === roundKey() && isPlannedRequest(info, caseFile.currentRound)) return "allow";
          const answer = await ask<ConsentInfo, ConsentAnswer>(setConsent, info);
          const partner = partnerAt(info.peerOrigin);
          if (answer === "decline" && partner) caseFile.mark(partner.id, "declined");
          return answer;
        };
        booted.onActionConfirm = (items) => ask<ConfirmItem[], boolean>(setConfirm, items);
        trace.addEventListener("event", (event) => watch((event as CustomEvent<TraceEvent>).detail));
        setState("ready");
      })
      .catch((error: unknown) => {
        console.error("The assistant could not start", error);
        setState("broken");
      });
  }, [ask, watch]);

  useEffect(() => {
    document.documentElement.classList.toggle("assistant-open", open);
  }, [open]);

  const allowRound = useCallback(() => {
    allowedRound.current = roundKey();
  }, []);

  const value = useMemo<Assistant>(
    () => ({ open, close: () => setOpen(false), show: () => setOpen(true), mount, state, fixedSteps, say: sayInChat, consent, confirm, allowRound, forget: () => engine.current?.resetHistory() }),
    [open, setOpen, mount, state, fixedSteps, consent, confirm, allowRound],
  );
  return <AssistantContext value={value}>{children}</AssistantContext>;
};
