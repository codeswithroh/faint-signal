import { GithubLogoIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { SHOTS } from "../landing/shots.ts";
import { Title } from "../landing/reveal.tsx";
import { useTown } from "../scene/town-canvas.tsx";
import { useSmoothScroll } from "../ui/use-smooth-scroll.ts";
import { AlarmChart } from "./alarm-chart.tsx";
import { FaultChart } from "./fault-chart.tsx";
import { MissChart } from "./miss-chart.tsx";
import { Need } from "./need.tsx";
import { OrderChart } from "./order-chart.tsx";
import { RealCity } from "./real-city.tsx";
import { Sources } from "./sources.tsx";
import { TownLab } from "./town-lab.tsx";
import { TrustChart } from "./trust-chart.tsx";
import "./evidence.css";

const NIGHT = { ...SHOTS.night, balloon: [25, 42, -10] as const };
const REPOSITORY = "https://github.com/codeswithroh/faint-signal";

const EvidencePage = () => {
  const town = useTown();
  useSmoothScroll();
  useEffect(() => town?.stage.aim(NIGHT, 0.04), [town]);
  return (
    <div className="evidence">
      <header className="evidence-top">
        <Title as="h1">Don’t take our word for it. Make 200 towns and check.</Title>
        <p>Each house is a new simulated town with a cause we hide from the desk. Its window lights up when four sets of levels are enough to find it.</p>
      </header>
      <TownLab />
      <div className="findings">
        <RealCity />
        <OrderChart />
        <TrustChart />
        <MissChart />
        <FaultChart />
        <AlarmChart />
      </div>
      <Need />
      <section className="evidence-end">
        <Title>What real outbreaks say.</Title>
        <Sources />
        <p>Every outbreak above is simulated, even the ones placed in real New York weeks, so this shows how the method behaves and not how a real outbreak would. The tests, their seeds and their results are in the repository.</p>
        <a className="pill" href={`${REPOSITORY}/tree/main/packages/backtest`} target="_blank" rel="noreferrer"><GithubLogoIcon size={19} weight="fill" /> Run the tests yourself</a>
      </section>
    </div>
  );
};

export default EvidencePage;
