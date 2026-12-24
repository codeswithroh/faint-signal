import { FolderOpenIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useAssistant } from "../agent/assistant.tsx";
import { REAL_WEEKS } from "./new-york-weeks.ts";
import { openNewYorkWeek } from "./open-case.ts";

const LOUDEST = REAL_WEEKS.map((week) => week.settled).lastIndexOf(true);
const shortDate = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const NewYorkPicker = ({ onOpen }: { onOpen: () => void }) => {
  const { forget } = useAssistant();
  const [at, setAt] = useState(LOUDEST);
  const [opening, setOpening] = useState(false);
  const open = async (): Promise<void> => {
    setOpening(true);
    forget();
    await openNewYorkWeek(REAL_WEEKS[at].sunday);
    onOpen();
  };
  return (
    <div className="real-weeks">
      <h3>Or work a real week in New York.</h3>
      <div className="week-strip">
        <div aria-hidden="true">{REAL_WEEKS.map(({ sunday, highest }, i) => <i key={sunday} data-level={highest} data-on={i === at} />)}</div>
        <input type="range" aria-label="Week" min={0} max={REAL_WEEKS.length - 1} value={at} aria-valuetext={shortDate(REAL_WEEKS[at].sunday)} onChange={(event) => setAt(Number(event.target.value))} />
      </div>
      <div className="own-start">
        <button type="button" className="pill quiet" disabled={opening} onClick={() => void open()}><FolderOpenIcon size={18} weight="bold" /> {opening ? "Opening" : `Week to ${shortDate(REAL_WEEKS[at].sunday)}`}</button>
        <p>Public records of ambulance calls, absent pupils and tap water. Taller bars had higher levels.</p>
      </div>
    </div>
  );
};
