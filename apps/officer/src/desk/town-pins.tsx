import type { PartnerId } from "@faint-signal/core";
import { describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import { DotsThreeIcon, EnvelopeSimpleIcon, HandPalmIcon, WarningIcon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import type { Ask } from "../investigation/case-file.ts";
import { membersOf, nameIn } from "../investigation/panel.ts";
import { roofOf } from "../scene/stage.ts";
import { useTown } from "../scene/town-canvas.tsx";
import { Dial } from "@faint-signal/look/dial";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import type { Desk } from "./use-desk.ts";

const PROGRESS: Partial<Record<Ask["status"], { icon: typeof DotsThreeIcon; text: string }>> = {
  asking: { icon: DotsThreeIcon, text: "Asking" },
  sealed: { icon: EnvelopeSimpleIcon, text: "Sealed answer" },
  declined: { icon: HandPalmIcon, text: "You declined" },
  failed: { icon: WarningIcon, text: "No reply" },
};

const HEADER = 84;
const SIDE = 384;
const NARROW = 760;
const NARROW_HEADER = 164;

const clear = (x: number, y: number, card: HTMLElement): string => {
  const half = card.offsetWidth / 2;
  const narrow = innerWidth <= NARROW;
  const left = narrow ? 8 : SIDE;
  return `translate3d(${Math.min(Math.max(x, left + half), innerWidth - 8 - half).toFixed(1)}px, ${Math.max(y, (narrow ? NARROW_HEADER : HEADER) + card.offsetHeight).toFixed(1)}px, 0)`;
};

const Pin = ({ desk, partner }: { desk: Desk; partner: PartnerId }) => {
  const town = useTown();
  const pin = useRef<HTMLDivElement>(null);
  const { state, round, focus, setFocus } = desk;
  const latest = Object.values(state.opened).filter(({ receipt }) => receipt.partner === partner).at(-1);
  const progress = PROGRESS[round?.asks.find((ask) => ask.partner === partner)?.status ?? "planned"];
  const PinIcon = PARTNER_ICON[partner];

  useEffect(() => {
    if (!town) return;
    const roof = roofOf(partner, 1.4);
    return town.stage.onFrame(() => {
      const { x, y } = town.stage.place(roof);
      pin.current!.style.transform = clear(x, y, pin.current!.firstElementChild as HTMLElement);
    });
  }, [town, partner]);

  return (
    <div ref={pin} className={`pin${focus && focus !== partner ? " away" : ""}`}>
      <button type="button" className={progress ? `pin-card ${progress.text === "Asking" ? "asking" : ""}` : "pin-card"} aria-pressed={focus === partner} onClick={() => setFocus(focus === partner ? null : partner)}>
        <span className="pin-name"><PinIcon size={17} weight="fill" /> {nameIn(state.panel, partner)}</span>
        {progress ? (
          <span className="pin-progress" key={progress.text}><progress.icon size={20} weight="bold" /> {progress.text}</span>
        ) : latest ? (
          <span className="pin-answer" key={latest.receipt.question}>
            <Dial answer={latest.receipt.level} size={54} />
            <span><b>{levelText(latest.receipt.level)}</b>{describeQuestion(latest.receipt.question).short}<i className="visually-hidden">, {meaningOf(latest.receipt.level)}</i></span>
          </span>
        ) : null}
      </button>
    </div>
  );
};

export const TownPins = ({ desk }: { desk: Desk }) => <div className="pins">{membersOf(desk.state.panel).map(({ id }) => <Pin key={id} desk={desk} partner={id} />)}</div>;
