import type { Cause } from "@faint-signal/core";
import type { Icon } from "@phosphor-icons/react";
import { DropIcon, ForkKnifeIcon, HandshakeIcon, ShuffleIcon } from "@phosphor-icons/react";

export const CAUSE_LOOK: Record<Cause, { icon: Icon; fill: string }> = {
  water: { icon: DropIcon, fill: "var(--teal)" },
  food: { icon: ForkKnifeIcon, fill: "var(--peach)" },
  contagion: { icon: HandshakeIcon, fill: "var(--red)" },
  coincidence: { icon: ShuffleIcon, fill: "var(--sand)" },
};
