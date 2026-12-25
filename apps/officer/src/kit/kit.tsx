import { HISTORY_DAYS, PARTNERS, describeQuestion, levelText, meaningOf, questionsFor } from "@faint-signal/core";
import { Dial } from "@faint-signal/look/dial";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { measureOf } from "@faint-signal/signal-kit";
import { DownloadSimpleIcon, FileCsvIcon, LockKeyIcon, ShuffleIcon, WarningIcon } from "@phosphor-icons/react";
import type { DragEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { deskShot } from "../desk/desk-shots.ts";
import { PARTNER } from "../investigation/partners.ts";
import { useTown } from "../scene/town-canvas.tsx";
import { useSmoothScroll } from "../ui/use-smooth-scroll.ts";
import { AssistantCard } from "./assistant-card.tsx";
import { CheckSite } from "./check-site.tsx";
import { CodingAgentCard } from "./coding-agent-card.tsx";
import type { Kit } from "./use-kit.ts";
import { useKit } from "./use-kit.ts";
import "./kit.css";

const NEXT = ["Unzip the folder and run “npx vercel” inside it.", "Save the text in SIGNING_JWK.txt as the secret SIGNING_JWK, then delete the file.", "Paste your new address in the test on this page."];

const DropZone = ({ kit }: { kit: Kit }) => {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const take = (file?: File): void => {
    if (file) void kit.open(file);
  };
  const drop = (event: DragEvent): void => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files[0]);
  };
  return (
    <div className="drop" data-over={over} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
      <FileCsvIcon size={40} />
      <p>{kit.records ? <b>{kit.records.label}</b> : <>Drop a CSV of daily totals, at least {HISTORY_DAYS} days</>}</p>
      <div>
        <button type="button" className="pill small quiet" onClick={() => input.current!.click()}>Choose a file</button>
        <button type="button" className="pill small quiet" onClick={kit.useSample}><ShuffleIcon size={16} weight="bold" /> {kit.records?.sample ? "Another sample" : "Use a sample"}</button>
      </div>
      <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(event) => { take(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
};

const Format = ({ kit }: { kit: Kit }) => {
  const [first] = questionsFor(kit.partner);
  const measures = [...new Set(questionsFor(kit.partner).map(({ id }) => measureOf(id)))];
  return (
    <details className="format">
      <summary>What the file looks like</summary>
      <pre>{`date,measure,zone,value,whole\n2026-03-01,${measureOf(first.id)},north,24,`}</pre>
      <p>Measures for this kind of site: {measures.join(", ")}. Zones are north, south or all. The last column is only for shares, such as 4 of 31 patients.</p>
    </details>
  );
};

const Levels = ({ kit }: { kit: Kit }) => {
  const { result } = kit;
  if (!result) return <p className="kit-hint">Your levels will show up here. The file never leaves this tab.</p>;
  if (result.error) return <p className="kit-error"><WarningIcon size={20} weight="fill" /> {result.error}</p>;
  return (
    <>
      <div className="stays"><LockKeyIcon size={20} weight="fill" /><b>{result.rows.length.toLocaleString("en")} rows</b> stay with you. <b>{result.answers.length} levels</b> can leave.</div>
      <ul className="kit-levels">
        {result.answers.map(({ id, level }) => (
          <li key={id} data-hint={describeQuestion(id).ask}><Dial answer={level} size={84} plain /><strong>{levelText(level)}</strong><span>{describeQuestion(id).short}<br />{meaningOf(level)}</span></li>
        ))}
      </ul>
    </>
  );
};

const KitPage = () => {
  const town = useTown();
  const kit = useKit();
  const { partner, choose, name, setName, result, progress, problem, download } = kit;
  useSmoothScroll();
  useEffect(() => town?.stage.aim({ ...deskShot(partner), shift: [-0.24, 0] }, 0.05), [town, partner]);
  const packing = progress !== null && progress < 1;
  return (
    <div className="kit">
      <div className="kit-sheet">
        <h1>Turn a CSV into a site that keeps it private.</h1>
        <section>
          <h2>What kind of place is it?</h2>
          <div className="kinds" role="radiogroup" aria-label="Kind of organisation">
            {PARTNERS.map((id) => {
              const KindIcon = PARTNER_ICON[id];
              return <button key={id} type="button" role="radio" aria-checked={partner === id} onClick={() => choose(id)}><KindIcon size={30} weight="fill" /> {PARTNER[id].kind}</button>;
            })}
          </div>
          <label className="kit-name"><span>Its name</span><input type="text" maxLength={60} value={name} placeholder={`My ${PARTNER[partner].kind.toLowerCase()}`} onChange={(event) => setName(event.target.value)} /></label>
        </section>
        <section>
          <h2>What does it record every day?</h2>
          <DropZone kit={kit} />
          <Format kit={kit} />
        </section>
        <section>
          <h2>What will it say?</h2>
          <Levels kit={kit} />
        </section>
        <section className="kit-end">
          <button type="button" className="pill red" disabled={!result?.answers.length || packing} onClick={() => void download()}><DownloadSimpleIcon size={20} weight="bold" /> {packing ? "Packing your site" : "Download the finished site"}</button>
          {progress !== null && <span className="packing" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ scale: `${progress} 1` }} /></span>}
          {problem && <p className="kit-error"><WarningIcon size={20} weight="fill" /> {problem}</p>}
          {progress === 1 ? <ol className="next">{NEXT.map((line) => <li key={line}>{line}</li>)}</ol> : <p>You get the page, its agent, the private server function and a fresh signing key made in this browser.</p>}
        </section>
      </div>
      <CodingAgentCard />
      <CheckSite />
      <AssistantCard />
    </div>
  );
};

export default KitPage;
