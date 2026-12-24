import { HandPalmIcon, LockKeyIcon } from "@phosphor-icons/react";
import type { PartnerFile } from "../src/partner.ts";
import type { DeskAnswers } from "./use-desk-answers.ts";

const OFF_THE_LIST = "daily numbers, please";
const LINES = [68, 82, 54, 90, 73, 61, 86, 58, 77, 66, 84];

export const WhatLeft = ({ desk, partner }: { desk: DeskAnswers; partner: PartnerFile }) => {
  const { last, ask, waiting } = desk;
  const refused = last && !last.reply.ok;
  return (
    <section className="what-left">
      <figure className="ledger-book">
        <figcaption><LockKeyIcon size={19} weight="fill" /> Stays in our server</figcaption>
        <div aria-hidden="true">{LINES.map((width, i) => <i key={i} style={{ width: `${width}%` }} />)}</div>
        <p>{partner.owns[0].toUpperCase() + partner.owns.slice(1)}</p>
      </figure>
      <div className="letter" key={last ? JSON.stringify(last) : "none"} data-refused={!!refused}>
        <h2>{refused ? "Refused." : "This is everything that leaves."}</h2>
        <pre>{last ? JSON.stringify(last.reply.ok ? last.reply.receipt : last.reply, null, 2) : "Ask a question above and the exact reply shows up here."}</pre>
        <button type="button" className="pill red small" disabled={waiting.has(OFF_THE_LIST)} onClick={() => void ask(OFF_THE_LIST)}><HandPalmIcon size={17} weight="bold" /> Try to get the daily numbers</button>
      </div>
    </section>
  );
};
