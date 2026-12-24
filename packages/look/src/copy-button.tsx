import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

const SHOWN_FOR = 1600;

interface CopyButtonProps {
  text: string;
  label: string;
  children?: string;
}

export const CopyButton = ({ text, label, children }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [copied]);
  const Mark = copied ? CheckIcon : CopyIcon;
  const copy = (): void => void navigator.clipboard.writeText(text).then(() => setCopied(true));
  return (
    <button type="button" className={children ? "pill small quiet" : "round"} aria-label={label} data-hint={children ? undefined : copied ? "Copied" : label} data-hint-side="left" onClick={copy}>
      <Mark size={18} weight="bold" />{children && ` ${copied ? "Copied" : children}`}
    </button>
  );
};
