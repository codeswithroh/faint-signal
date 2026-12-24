import type { PartnerId } from "@faint-signal/core";
import { ArrowDownIcon, ArrowRightIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { Dial } from "@faint-signal/look/dial";
import { ViewLink } from "../ui/link.tsx";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { NightTest } from "./night-test.tsx";
import { Parts } from "./parts.tsx";
import { Inked, Title, useSeen } from "./reveal.tsx";
import type { ShotName } from "./shots.ts";
import { STORY_LEVELS } from "./story-levels.ts";
import { useScrollStory } from "./use-scroll-story.ts";
import { WallDemo } from "./wall-demo.tsx";
import { WeighDemo } from "./weigh-demo.tsx";
import "./story.css";

const Scene = ({ shot, className = "", children }: { shot: ShotName; className?: string; children: ReactNode }) => (
  <section data-shot={shot} className={`scene ${className}`}>{children}</section>
);

const DeskButton = ({ children }: { children: string }) => (
  <ViewLink to="desk" className="pill">{children} <ArrowRightIcon size={18} weight="bold" /></ViewLink>
);

interface NoteProps {
  partner: PartnerId;
  side: "left" | "right";
  title: ReactNode;
  children: ReactNode;
}

const Note = ({ partner, side, title, children }: NoteProps) => {
  const [note, seen] = useSeen<HTMLDivElement>(0.5);
  const NoteIcon = PARTNER_ICON[partner];
  return (
    <Scene shot={partner} className={`stop ${side}`}>
      <div ref={note} className={`note${seen ? " seen" : ""}`}>
        <p className="who"><NoteIcon size={20} weight="fill" /> {PARTNER[partner].name}</p>
        <h2>{title}</h2>
        <p>{children}</p>
        <div className="note-level">
          <Dial answer={seen ? STORY_LEVELS[partner].level : 0} size={92} label={PARTNER[partner].name} />
          <p>{STORY_LEVELS[partner].says}</p>
        </div>
      </div>
    </Scene>
  );
};

const Story = () => {
  useScrollStory();
  return (
    <>
      <Scene shot="hero" className="hero">
        <Title as="h1">Four small things happened in one town this week.</Title>
        <p>Faint Signal asks a water utility, a pharmacy, a school and a clinic what fits together. They answer in levels, so no records change hands.</p>
        <div className="hero-actions">
          <DeskButton>Open the desk</DeskButton>
          <a href="#water" className="pill quiet">Follow the balloon <ArrowDownIcon size={18} weight="bold" /></a>
        </div>
      </Scene>

      <div id="water" />
      <Note partner="water" side="left" title={<>The water ran cloudy for <Inked who={PARTNER.water.name}>some</Inked> days.</>}>
        It stayed inside the legal limit, so nobody had to file a report.
      </Note>
      <Note partner="pharmacy" side="right" title={<>They sold <Inked who={PARTNER.pharmacy.name}>many</Inked> boxes of stomach remedies.</>}>
        The manager ordered more stock and got on with the day.
      </Note>
      <Note partner="school" side="left" title={<><Inked who={PARTNER.school.name}>some</Inked> desks were empty on Monday.</>}>
        The office put it down to the season.
      </Note>
      <Note partner="clinic" side="right" title="The waiting room was full by nine.">
        Hardly anyone had a sick person at home first. That quiet detail turns out to matter most.
      </Note>

      <Scene shot="history" className="history">
        <div className="sheet narrow">
          <Title>This has happened before.</Title>
          <p>In spring 1993 about 403,000 people in greater Milwaukee fell ill from their drinking water. What gave it away was empty classrooms, hospital staff off sick, and pharmacies running out of stomach medicine.</p>
          <p className="source"><a href="https://www.cdc.gov/mmwr/preview/mmwrhtml/00040818.htm" target="_blank" rel="noreferrer">CDC, Surveillance for Waterborne-Disease Outbreaks</a></p>
        </div>
      </Scene>

      <Scene shot="wall" className="wall">
        <WallDemo />
      </Scene>

      <Scene shot="weigh" className="weigh">
        <WeighDemo />
      </Scene>

      <Scene shot="night" className="night">
        <NightTest />
      </Scene>

      <Scene shot="parts" className="parts-scene">
        <Parts />
      </Scene>

      <Scene shot="finale" className="finale">
        <Title>Something is going on in Tarrow. Find out what.</Title>
        <DeskButton>Open the desk</DeskButton>
        <footer>
          <p>Tarrow, its organisations and its records are simulated. Faint Signal suggests what is worth checking. It does not diagnose anyone or declare an outbreak.</p>
          <p><a href="https://github.com/codeswithroh/faint-signal" target="_blank" rel="noreferrer">Source on GitHub</a></p>
        </footer>
      </Scene>
    </>
  );
};

export default Story;
