import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Title } from "../landing/reveal.tsx";
import "./need.css";

const NEEDS = [
  {
    figure: "They asked",
    text: "The national association of US county and city health officials wants local health departments to have school health data for surveillance and outbreak investigations. Its policy says privacy law for schools stands in the way.",
    href: "https://www.naccho.org/uploads/downloadable-resources/09-07-Access-to-School-based-Data-1.pdf",
    from: "NACCHO policy 09-07, updated 2017",
  },
  {
    figure: "July 2026",
    text: "Experts convened by the US government's auditor suggested a federated surveillance system, where each organisation stores and controls its own data. They said it could ease local governments' privacy concerns.",
    href: "https://files.gao.gov/reports/GAO-26-107610/index.html",
    from: "US GAO, views of 18 experts",
  },
  {
    figure: "Cincinnati",
    text: "A water contamination pilot looked at pharmacy sales as a fifth signal. The data provider did not allow the health department to pass the data on.",
    href: "https://www.epa.gov/sites/production/files/2015-06/documents/wsi_evaluation_of_the_public_health_surveillance_component_of_the_cincinnati_contamination_warning_system_pilot.pdf",
    from: "US EPA, page 6",
  },
  {
    figure: "40%",
    text: "of local US health departments in a 2015 survey named HIPAA, privacy or legal concerns as a barrier to exchanging health data. It was the most common one.",
    href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5049940",
    from: "Shah and others, 2016",
  },
  {
    figure: "The same idea",
    text: "Researchers at Carnegie Mellon proposed that hospitals and labs keep their records and share only a test statistic. They worked on finding surges. We ask what is causing one.",
    href: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11978105/",
    from: "Lyu and others, PLOS Computational Biology",
  },
] as const;

export const Need = () => (
  <section className="evidence-end need">
    <Title>Does anyone need this?</Title>
    <ul>
      {NEEDS.map(({ figure, text, href, from }) => (
        <li key={href}><strong>{figure}</strong><p>{text}</p><a href={href} target="_blank" rel="noreferrer">{from} <ArrowUpRightIcon size={15} weight="bold" /></a></li>
      ))}
    </ul>
    <p>Health officials have asked for the data, and experts have asked for this kind of system. Nobody has asked for this tool. No health department has used it yet, and that is the next thing to find out.</p>
  </section>
);
