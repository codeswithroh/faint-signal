import { describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import { CheckCircleIcon, CircleDashedIcon, CircleNotchIcon, MagnifyingGlassIcon, XCircleIcon } from "@phosphor-icons/react";
import type { FormEvent } from "react";
import { useState } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { joinSite } from "../own-case/join-site.ts";

const STEPS = ["The site has a desk", "Its desk answers this officer", "The signature matches"] as const;

interface Outcome {
  passed: number;
  failed: string | null;
  found: string | null;
}

const check = async (address: string, step: (passed: number) => void): Promise<Omit<Outcome, "failed">> => {
  const { member, receipt } = await joinSite(address, step);
  return { passed: STEPS.length, found: `${member.name}. ${describeQuestion(receipt.question).short}: ${levelText(receipt.level).toLowerCase()}, ${meaningOf(receipt.level)}.` };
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
      setOutcome({ passed, failed: (error as Error).message, found: null });
    }
    setBusy(false);
  };
  return (
    <section className="check-site">
      <h2>Already have one? Test it.</h2>
      <form onSubmit={(event) => void run(event)}>
        <label className="visually-hidden" htmlFor="site-address">Site address</label>
        <input id="site-address" type="text" inputMode="url" required value={address} onFocus={(event) => event.target.select()} onChange={(event) => setAddress(event.target.value)} placeholder="your-site.vercel.app" />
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
