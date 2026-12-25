import { ListNumbersIcon, PlayIcon } from "@phosphor-icons/react";

interface Props {
  real: string;
  started: boolean;
  label: string;
  hint: string;
  onStart: () => void;
}

export const FixedStepsNote = ({ real, started, label, hint, onStart }: Props) => (
  <div className="fixed-steps">
    <ListNumbersIcon size={20} weight="bold" />
    <p><strong>No AI model connected.</strong> {started ? "Fixed steps decide what each agent does." : `Fixed steps decide what each agent does next. ${real} Add a key under AI model settings to talk freely.`}</p>
    {!started && <button type="button" className="pill small" data-hint={hint} onClick={onStart}><PlayIcon size={16} weight="fill" /> {label}</button>}
  </div>
);
