import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { ArrowRightIcon, CheckCircleIcon, CircleNotchIcon, FileCsvIcon, FolderOpenIcon, LinkSimpleIcon, XIcon } from "@phosphor-icons/react";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { ViewLink } from "../ui/link.tsx";
import { NewYorkPicker } from "./new-york-picker.tsx";
import type { OwnCaseSetup } from "./use-own-case.ts";
import "./own-case.css";

const SlotRow = ({ setup, id }: { setup: OwnCaseSetup; id: PartnerId }) => {
  const { slots, add, addFile, clear, late } = setup;
  const { source, status, member, problem } = slots[id];
  const [address, setAddress] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const SlotIcon = PARTNER_ICON[id];
  const kind = PARTNER[id].kind;
  const behind = late.some((slot) => slot.member.id === id);

  const send = (event: FormEvent): void => {
    event.preventDefault();
    if (address.trim()) void add(id, { from: "site", address });
  };

  return (
    <li className="slot" data-status={status}>
      <span className="slot-kind"><SlotIcon size={22} weight="fill" /> {kind}</span>
      {member ? (
        <div className="slot-member"><CheckCircleIcon size={20} weight="fill" /><span><b>{member.name}</b>{source?.from === "file" ? source.label : member.origin?.replace("https://", "")}</span></div>
      ) : (
        <form onSubmit={send}>
          <LinkSimpleIcon size={17} weight="bold" />
          <input type="text" inputMode="url" aria-label={`Address of the ${kind.toLowerCase()}'s site`} placeholder="Its site address" value={address} disabled={status === "checking"} onChange={(event) => setAddress(event.target.value)} />
          <button type="submit" className="round" aria-label={`Add the ${kind.toLowerCase()}`} disabled={status === "checking" || !address.trim()}>{status === "checking" ? <CircleNotchIcon size={17} className="spin" /> : <ArrowRightIcon size={17} weight="bold" />}</button>
        </form>
      )}
      {member
        ? <button type="button" className="round" aria-label={`Remove ${member.name}`} data-hint="Remove" data-hint-side="below-left" onClick={() => clear(id)}><XIcon size={16} weight="bold" /></button>
        : <button type="button" className="round" aria-label={`Use a CSV for the ${kind.toLowerCase()}`} data-hint="No site? Use a CSV" data-hint-side="below-left" onClick={() => file.current?.click()}><FileCsvIcon size={19} weight="bold" /></button>}
      <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(event) => { const [picked] = event.target.files ?? []; if (picked) void addFile(id, picked); event.target.value = ""; }} />
      {(problem || behind) && <p role="alert">{problem ?? "Its records stop a week or more before the others. Its answers would be refused."}</p>}
    </li>
  );
};

export const OwnCaseSheet = ({ setup, onClose }: { setup: OwnCaseSetup; onClose: () => void }) => {
  const { ready, late, start } = setup;
  const count = ready.length - late.length;
  const begin = (): void => {
    start(ready.filter((slot) => !late.includes(slot)));
    onClose();
  };
  return (
    <section className="panel own-case" aria-label="Open your own case">
      <header>
        <h2>Open a case of your own.</h2>
        <button type="button" className="round" aria-label="Close" onClick={onClose}><XIcon size={18} weight="bold" /></button>
      </header>
      <ul>{PARTNERS.map((id) => <SlotRow key={id} setup={setup} id={id} />)}</ul>
      <div className="own-start">
        <button type="button" className="pill" disabled={!count} onClick={begin}><FolderOpenIcon size={18} weight="bold" /> {count > 1 ? `Open the case with ${count}` : count ? "Open the case with one" : "Open the case"}</button>
        <p>Files stay in this browser. To give an organisation a site, <ViewLink to="kit">use the kit</ViewLink>.</p>
      </div>
      <NewYorkPicker onOpen={onClose} />
    </section>
  );
};
