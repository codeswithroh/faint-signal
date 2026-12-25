import { ListNumbersIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { sayInChat } from "./client.ts";

interface Props {
  real: string;
  first: { label: string; hint: string; say: string };
}

export const FixedStepsNote = ({ real, first }: Props) => {
  const [started, setStarted] = useState(false);
  const begin = (): void => {
    setStarted(true);
    sayInChat(first.say);
  };
  return (
    <div className="fixed-steps">
      <ListNumbersIcon size={20} weight="bold" />
      <p><strong>No AI model connected.</strong> {started ? "Fixed steps decide what each agent does." : `Fixed steps decide what each agent does next. ${real} Add a key under AI model settings to talk freely.`}</p>
      {!started && <button type="button" className="pill small" data-hint={first.hint} onClick={begin}><PlayIcon size={16} weight="fill" /> {first.label}</button>}
    </div>
  );
};
