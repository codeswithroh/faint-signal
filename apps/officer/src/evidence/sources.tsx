import { ArrowUpRightIcon, MinusCircleIcon, PlusCircleIcon } from "@phosphor-icons/react";

const SOURCES = [
  { helps: true, title: "Milwaukee, 1993", text: "The outbreak was recognised from absent workers and pupils and from shops running out of remedies.", href: "https://www.cdc.gov/mmwr/preview/mmwrhtml/00040818.htm", from: "CDC, MMWR" },
  { helps: true, title: "Two Canadian outbreaks", text: "Sales of stomach remedies tracked the illness in both waterborne outbreaks studied.", href: "https://link.springer.com/doi/10.1007/BF03403991", from: "Canadian Journal of Public Health" },
  { helps: false, title: "San Francisco Bay Area", text: "Pharmacy sales did not predict illness or outbreaks. This is why no single organisation is trusted alone here.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2920250", from: "PubMed Central" },
];

export const Sources = () => (
  <ul className="sources">
    {SOURCES.map(({ helps, title, text, href, from }) => {
      const Mark = helps ? PlusCircleIcon : MinusCircleIcon;
      return (
        <li key={href}><a href={href} target="_blank" rel="noreferrer">
          <span className="source-side"><Mark size={20} weight="fill" /> {helps ? "Supports the idea" : "Speaks against it"}</span>
          <strong>{title}</strong><p>{text}</p><span className="source-from">{from} <ArrowUpRightIcon size={15} weight="bold" /></span>
        </a></li>
      );
    })}
  </ul>
);
