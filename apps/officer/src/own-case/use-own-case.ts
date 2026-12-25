import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import { weekEndingOf } from "@faint-signal/signal-kit";
import { useCallback, useMemo, useState } from "react";
import type { Member } from "../investigation/panel.ts";
import { recordsMember } from "../investigation/panel.ts";
import { PARTNER } from "../investigation/partners.ts";
import { readRecords, textOf } from "@faint-signal/signal-kit";
import { joinSite } from "./join-site.ts";
import { openOwnCase } from "./open-case.ts";
import type { Source, Sources } from "./remembered.ts";
import { recall, remember } from "./remembered.ts";

export interface Slot {
  source: Source | null;
  status: "empty" | "checking" | "ready" | "failed";
  member?: Member;
  weekEnding?: string;
  problem?: string;
}

type Slots = Record<PartnerId, Slot>;
type Ready = Slot & { member: Member; weekEnding: string };

const EMPTY: Slot = { source: null, status: "empty" };
const isReady = (slot: Slot): slot is Ready => slot.status === "ready";

const fill = async (id: PartnerId, source: Source): Promise<Pick<Ready, "member" | "weekEnding">> => {
  if (source.from === "file") {
    const { rows } = readRecords(id, source.csv);
    const about = `${source.label}, read in this browser and sent nowhere.`;
    return { member: await recordsMember(id, `My ${PARTNER[id].kind.toLowerCase()}`, about, rows), weekEnding: weekEndingOf(rows) };
  }
  const { member, receipt } = await joinSite(source.address);
  if (member.id !== id) throw new Error(`That site is a ${PARTNER[member.id].kind.toLowerCase()}. Put it on the matching line.`);
  return { member, weekEnding: receipt.weekEnding };
};

export const useOwnCase = () => {
  const [slots, setSlots] = useState<Slots>(() => Object.fromEntries(PARTNERS.map((id) => [id, EMPTY])) as Slots);
  const put = useCallback((id: PartnerId, slot: Slot): void => setSlots((now) => ({ ...now, [id]: slot })), []);

  const add = useCallback(async (id: PartnerId, source: Source): Promise<Slot> => {
    put(id, { source, status: "checking" });
    const slot: Slot = await fill(id, source).then(
      (found) => ({ source, status: "ready", ...found }),
      (error: Error) => ({ source, status: "failed", problem: error.message }),
    );
    put(id, slot);
    return slot;
  }, [put]);

  const addFile = useCallback(async (id: PartnerId, file: File) => {
    try {
      await add(id, { from: "file", label: file.name, csv: await textOf(file) });
    } catch (error) {
      put(id, { source: null, status: "failed", problem: (error as Error).message });
    }
  }, [add, put]);

  const clear = useCallback((id: PartnerId) => put(id, EMPTY), [put]);

  const ready = useMemo(() => PARTNERS.flatMap((id) => (isReady(slots[id]) ? [slots[id] as Ready] : [])), [slots]);
  const weekEnding = ready.map((slot) => slot.weekEnding).sort().at(-1) ?? null;
  const late = ready.filter((slot) => slot.weekEnding !== weekEnding);

  const start = useCallback((chosen: readonly Ready[] = ready) => {
    const week = chosen.map((slot) => slot.weekEnding).sort().at(-1);
    if (!week) return;
    openOwnCase({ place: "Your own organisations", simulated: false, own: true, members: Object.fromEntries(chosen.map(({ member }) => [member.id, member])) }, week);
    remember({ kind: "own", sources: Object.fromEntries(chosen.map(({ member, source }) => [member.id, source!])) });
  }, [ready]);

  const restore = useCallback(async () => {
    const kept = recall();
    if (kept?.kind !== "own") return;
    const entries = Object.entries(kept.sources as Sources) as [PartnerId, Source][];
    const filled = await Promise.all(entries.map(([id, source]) => add(id, source)));
    start(filled.filter(isReady));
  }, [add, start]);

  return { slots, add, addFile, clear, ready, late, weekEnding, start, restore };
};

export type OwnCaseSetup = ReturnType<typeof useOwnCase>;
