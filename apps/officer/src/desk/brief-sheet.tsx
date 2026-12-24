import { CAUSE_TEXT, describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import type { Cause } from "@faint-signal/core";
import { DownloadSimpleIcon, EyeIcon, FlaskIcon, PrinterIcon, SealCheckIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { SampleQuestion } from "../agent/confirm-dialog.tsx";
import type { Brief, CaseState } from "../investigation/case-file.ts";
import { nameIn } from "../investigation/panel.ts";
import { caseFile } from "../session.ts";
import { CAUSE_LOOK } from "../ui/causes.ts";
import { saveFile } from "../ui/save-file.ts";
import { IfWrong } from "./if-wrong.tsx";
import "./brief-sheet.css";

const Truth = ({ brief, drillId }: { brief: Brief; drillId: string }) => {
  const [truth, setTruth] = useState<Cause | null>(null);
  const open = async (): Promise<void> => setTruth((await import("@faint-signal/core/drill-truth")).drillCause(drillId));
  if (!truth) return <button type="button" className="pill quiet small" data-hint="This is a drill, so the real cause is on file" onClick={() => void open()}><EyeIcon size={17} weight="bold" /> Open the real cause</button>;
  const verdict = truth === brief.cause ? (brief.settled ? "The brief was right" : "The lead was right, unsettled") : brief.settled ? "The brief was wrong" : "The lead was wrong, unsettled";
  return <p className="truth" data-right={truth === brief.cause}><b>{CAUSE_TEXT[truth].name}</b>{verdict}</p>;
};

export const BriefSheet = ({ state, brief, onClose }: { state: CaseState; brief: Brief; onClose: () => void }) => {
  const [asking, setAsking] = useState(false);
  const { drill, panel } = state;
  const cause = CAUSE_TEXT[brief.cause];
  const { icon: CauseIcon, fill } = CAUSE_LOOK[brief.cause];
  const receipts = Object.values(state.opened).map(({ receipt }) => receipt);
  const download = (): void =>
    saveFile(`faint-signal-${drill.id}.json`, JSON.stringify({ place: panel.place, week: drill.week, finding: brief, receipts }, null, 2), "application/json");
  return (
    <article className="brief" aria-label="The brief">
      <div className="brief-actions">
        <button type="button" className="round" aria-label="Print or save as PDF" data-hint="Print or save as PDF" data-hint-side="below" onClick={() => print()}><PrinterIcon size={18} weight="bold" /></button>
        <button type="button" className="round" aria-label="Download with signatures" data-hint="Download with signatures" data-hint-side="below" onClick={download}><DownloadSimpleIcon size={18} weight="bold" /></button>
        <button type="button" className="round" aria-label="Close the brief" onClick={onClose}><XIcon size={18} weight="bold" /></button>
      </div>
      <p className="brief-top">{panel.place}. {drill.week}</p>
      <h2>{brief.settled ? `${cause.name} is worth checking${brief.zone ? ` in the ${brief.zone}` : ""}.` : `Not settled. ${cause.name} fits best so far.`}</h2>
      <div className="brief-score"><span style={{ background: fill }}><CauseIcon size={30} weight="fill" /></span><strong>{Math.round(brief.probability * 100)}%</strong><p>{cause.line}</p></div>
      <h3>What they answered</h3>
      <ul>
        {receipts.map((receipt) => (
          <li key={receipt.question}><span>{describeQuestion(receipt.question).short}<small>{nameIn(panel, receipt.partner)}</small></span><b data-level={receipt.level ?? "none"}>{levelText(receipt.level)}<small>{meaningOf(receipt.level)}</small></b><SealCheckIcon size={20} weight="fill" aria-label="Signature checked" /></li>
        ))}
      </ul>
      <h3>The best argument against</h3>
      <p className="against">{brief.objection}</p>
      <IfWrong brief={brief} panel={panel} />
      <h3>What to do next</h3>
      <p>{cause.sample}</p>
      <div className="brief-end">
        {brief.cause !== "coincidence" && (brief.sampleRequested
          ? <p className="sent"><FlaskIcon size={18} weight="fill" /> Noted here. This site has no lab to send it to</p>
          : <button type="button" className="pill red small" onClick={() => setAsking(true)}><FlaskIcon size={17} weight="bold" /> Request the sample</button>)}
        {!panel.own && <Truth key={drill.id} brief={brief} drillId={drill.id} />}
      </div>
      <p className="fine">This says what is worth checking. It is not a diagnosis and does not declare an outbreak.</p>
      {asking && <SampleQuestion cause={brief.cause} onAnswer={(yes) => { setAsking(false); if (yes) caseFile.requestSample(); }} />}
    </article>
  );
};
