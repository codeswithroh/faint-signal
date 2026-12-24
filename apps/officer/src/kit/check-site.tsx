import type { Receipt } from "@faint-signal/core";
import { describeQuestion, levelText, meaningOf, verifyReceipt } from "@faint-signal/core";
import type { PartnerFile } from "@faint-signal/signal-kit";
import { readingKey } from "@faint-signal/signal-kit";
import { CheckCircleIcon, CircleDashedIcon, CircleNotchIcon, MagnifyingGlassIcon, XCircleIcon } from "@phosphor-icons/react";
import type { FormEvent } from "react";
import { useState } from "react";
import { askSite } from "../agent/by-hand.ts";
import { PARTNER } from "../investigation/partners.ts";

const STEPS = ["The site has a desk", "Its desk answers this officer", "The signature matches"] as const;
const PATIENCE = 12_000;

interface Outcome {
  passed: number;
  failed: string | null;
  found: string | null;
}

const soon = <T,>(work: Promise<T>): Promise<T> =>
  Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("It took too long to reply.")), PATIENCE))]);

const check = async (address: string, step: (passed: number) => void): Promise<Omit<Outcome, "failed">> => {
  const { origin } = new URL(address.includes("://") ? address : `https://${address}`);
  const partner: PartnerFile = await soon(fetch(`${origin}/partner.json`).then((response) => response.json())).catch(() => {
    throw new Error("No partner.json was found at that address.");
  });
  step(1);
  const [question] = partner.questions;
  const result = await soon(askSite(origin, partner.name, question, partner.caseRef));
  const receipt = result.sly_data?.[readingKey(partner.partner)] as Receipt | undefined;
  if (!receipt) throw new Error(result.reason ?? "The desk sent no level.");
  step(2);
  if (!(await verifyReceipt(receipt, partner.publicKey))) throw new Error("The level was not signed with the key in partner.json.");
  return { passed: 3, found: `${partner.name}. ${describeQuestion(question).short}: ${levelText(receipt.level).toLowerCase()}, ${meaningOf(receipt.level)}.` };
};

export const CheckSite = () => {
  const [address, setAddress] = useState(PARTNER.pharmacy.origin);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ passed: 0, failed: null, found: null });
  const run = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    let passed = 0;
    setBusy(true);
    setOutcome({ passed, failed: null, found: null });
    try {
      const done = await check(address, (count) => {
        passed = count;
        setOutcome({ passed, failed: null, found: null });
      });
      setOutcome({ ...done, failed: null });
    } catch (error) {
      setOutcome({ passed, failed: (error as Error).message.replace(/^Failed to construct.*/, "That is not a web address."), found: null });
    }
    setBusy(false);
  };
  return (
    <section className="check-site">
      <h2>Already have one? Test it.</h2>
      <form onSubmit={(event) => void run(event)}>
        <label className="visually-hidden" htmlFor="site-address">Site address</label>
        <input id="site-address" type="text" inputMode="url" required value={address} onChange={(event) => setAddress(event.target.value)} placeholder="your-site.vercel.app" />
        <button type="submit" className="pill" disabled={busy}><MagnifyingGlassIcon size={18} weight="bold" /> Test</button>
      </form>
      <ol>
        {STEPS.map((label, i) => {
          const state = i < outcome.passed ? "passed" : i === outcome.passed && outcome.failed ? "failed" : i === outcome.passed && busy ? "busy" : "idle";
          const Mark = { passed: CheckCircleIcon, failed: XCircleIcon, busy: CircleNotchIcon, idle: CircleDashedIcon }[state];
          return <li key={label} data-state={state}><Mark size={24} weight={state === "idle" || state === "busy" ? "regular" : "fill"} className={state === "busy" ? "spin" : ""} /> {label}</li>;
        })}
      </ol>
      <p aria-live="polite">{outcome.failed ?? outcome.found ?? "It asks one question and checks the signed answer."}</p>
    </section>
  );
};
