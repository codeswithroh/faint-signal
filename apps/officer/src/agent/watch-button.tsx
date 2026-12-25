import { PlayIcon } from "@phosphor-icons/react";
import { ViewLink } from "../ui/link.tsx";
import { useAssistant } from "./assistant.tsx";

export const WatchButton = ({ className = "pill", children }: { className?: string; children: string }) => {
  const { runRound } = useAssistant();
  return <ViewLink to="desk" className={className} onClick={runRound}><PlayIcon size={18} weight="fill" /> {children}</ViewLink>;
};
