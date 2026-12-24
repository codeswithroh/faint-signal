import { ChartBarHorizontalIcon, ChatCircleTextIcon, PlugsConnectedIcon, SealQuestionIcon } from "@phosphor-icons/react";
import { useAssistant } from "./agent/assistant.tsx";
import type { View } from "./route.ts";
import { Balloon } from "./ui/logo.tsx";
import { ViewLink } from "./ui/link.tsx";

const LINKS = [
  { to: "desk", label: "The desk", icon: SealQuestionIcon },
  { to: "evidence", label: "Evidence", icon: ChartBarHorizontalIcon },
  { to: "kit", label: "Add a partner", icon: PlugsConnectedIcon },
] as const;

export const Header = ({ view }: { view: View }) => {
  const { toggle, open } = useAssistant();
  return (
    <header className="bar">
      <ViewLink to="story" className="home" aria-label="Faint Signal, home"><span className="wordmark"><Balloon size={32} /> <span className="word">Faint Signal</span></span></ViewLink>
      <nav aria-label="Pages">
        {LINKS.map(({ to, label, icon: LinkIcon }) => (
          <ViewLink key={to} to={to} aria-current={view === to ? "page" : undefined}><LinkIcon size={18} weight="bold" /><span>{label}</span></ViewLink>
        ))}
      </nav>
      <button type="button" className="pill small ask" aria-expanded={open} aria-controls="assistant" onClick={toggle}><ChatCircleTextIcon size={18} weight="bold" /> Ask<span className="wide"> the investigator</span></button>
    </header>
  );
};
