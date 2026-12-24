import type { Cause } from "@faint-signal/core";
import { CAUSE_TEXT } from "@faint-signal/core";
import { FlaskIcon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { caseFile } from "../session.ts";
import { useAssistant } from "./assistant.tsx";

export const SampleQuestion = ({ cause, onAnswer }: { cause: Cause | null; onAnswer: (yes: boolean) => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="confirm" onCancel={(event) => { event.preventDefault(); onAnswer(false); }}>
      <FlaskIcon size={34} weight="duotone" />
      <h2>Send this sample request?</h2>
      <p>{cause ? CAUSE_TEXT[cause].sample : "There is no brief yet, so the desk will refuse this."}</p>
      <p className="fine">This desk has no laboratory behind it, so nothing leaves the page.</p>
      <div>
        <button type="button" className="pill red" onClick={() => onAnswer(true)}>Send the request</button>
        <button type="button" className="pill quiet" onClick={() => onAnswer(false)}>Don't send</button>
      </div>
    </dialog>
  );
};

export const ConfirmDialog = () => {
  const { confirm } = useAssistant();
  if (!confirm) return null;
  return <SampleQuestion cause={caseFile.snapshot().brief?.cause ?? null} onAnswer={confirm.answer} />;
};
