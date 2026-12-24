import type { Receipt } from "@faint-signal/core";
import { verifyReceipt } from "@faint-signal/core";
import { useCallback, useEffect, useState } from "react";
import type { PartnerFile } from "../src/partner.ts";
import type { Reply } from "./answer-action.ts";
import { askDesk } from "./answer-action.ts";

export interface Exchange {
  sent: { question: string; caseRef: string };
  reply: Reply;
}

export interface Answered {
  receipt: Receipt;
  genuine: boolean;
}

export const useDeskAnswers = (partner: PartnerFile) => {
  const [answers, setAnswers] = useState<Record<string, Answered>>({});
  const [waiting, setWaiting] = useState<ReadonlySet<string>>(new Set());
  const [last, setLast] = useState<Exchange | null>(null);

  const keep = useCallback(async (receipt: Receipt) => {
    const genuine = await verifyReceipt(receipt, partner.publicKey);
    setAnswers((now) => ({ ...now, [receipt.question]: { receipt, genuine } }));
  }, [partner]);

  useEffect(() => {
    const heard = (event: Event): void => void keep((event as CustomEvent<Receipt>).detail);
    window.addEventListener("desk-answer", heard);
    return () => window.removeEventListener("desk-answer", heard);
  }, [keep]);

  const ask = useCallback(async (question: string) => {
    const sent = { question, caseRef: partner.caseRef };
    setWaiting((now) => new Set(now).add(question));
    const reply = await askDesk(sent.question, sent.caseRef);
    if (reply.ok) await keep(reply.receipt);
    setLast({ sent, reply });
    setWaiting((now) => new Set([...now].filter((id) => id !== question)));
  }, [partner, keep]);

  return { answers, waiting, last, ask };
};

export type DeskAnswers = ReturnType<typeof useDeskAnswers>;
