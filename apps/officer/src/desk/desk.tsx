import { useEffect, useState } from "react";
import { useTown } from "../scene/town-canvas.tsx";
import { BriefSheet } from "./brief-sheet.tsx";
import { CaseTabs } from "./case-tabs.tsx";
import { deskShot } from "./desk-shots.ts";
import { FindingPanel } from "./finding-panel.tsx";
import { PartnerSheet } from "./partner-sheet.tsx";
import { RoundTray } from "./round-tray.tsx";
import { TownPins } from "./town-pins.tsx";
import { useDesk } from "./use-desk.ts";
import { OwnCaseSheet } from "../own-case/own-case-sheet.tsx";
import { hasOwnCase, reopenNewYork } from "../own-case/open-case.ts";
import { forgetOwnCase } from "../own-case/remembered.ts";
import { useOwnCase } from "../own-case/use-own-case.ts";
import "./desk.css";

const DeskPage = () => {
  const town = useTown();
  const desk = useDesk();
  const [reading, setReading] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const ownCase = useOwnCase();
  const { focus, setFocus, state } = desk;

  useEffect(() => town?.stage.aim(deskShot(focus), 0.055), [town, focus]);
  useEffect(() => setReading(true), [state.brief?.writtenAt]);
  useEffect(() => {
    const leave = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      setFocus(null);
      setChoosing(false);
    };
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [setFocus]);

  useEffect(() => {
    if (hasOwnCase()) return;
    reopenNewYork().catch(forgetOwnCase);
    void ownCase.restore();
  }, []);

  return (
    <div className="desk">
      <h1 className="visually-hidden">The desk</h1>
      <TownPins desk={desk} />
      <div className="desk-side">
        <CaseTabs state={state} choosing={choosing} onChoose={() => { setFocus(null); setChoosing(!choosing); }} />
        <FindingPanel desk={desk} />
      </div>
      {choosing && <OwnCaseSheet setup={ownCase} onClose={() => setChoosing(false)} />}
      {focus && <PartnerSheet desk={desk} partner={focus} />}
      <RoundTray desk={desk} onRead={() => setReading(true)} />
      {state.brief && reading && <BriefSheet state={state} brief={state.brief} onClose={() => setReading(false)} />}
    </div>
  );
};

export default DeskPage;
