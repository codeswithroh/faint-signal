import { describe, expect, it } from "vitest";
import { isGenuine } from "../src/investigation/panel.ts";
import type { Complaint } from "../src/own-case/new-york-live.ts";
import { lastFullWeek, livePanelFrom } from "../src/own-case/new-york-live.ts";
import { shift } from "../src/own-case/real-records.ts";

const LATEST = "2026-12-23";
const complaints = (surge: number): Complaint[] =>
  Array.from({ length: 110 }, (_, i) => shift(LATEST, i - 109)).flatMap((day) => [
    { day: `${day}T00:00:00.000`, borough: "MANHATTAN", complaint_type: "Food Poisoning", n: String(day >= "2026-12-14" && day <= "2026-12-20" ? surge : 4 + (Number(day.slice(-1)) % 2)) },
    { day: `${day}T00:00:00.000`, borough: "QUEENS", complaint_type: "Drinking Water", n: "2" },
    { day: `${day}T00:00:00.000`, borough: "Unspecified", complaint_type: "Food Poisoning", n: "50" },
  ]);

describe("the live New York week", () => {
  it("uses the last week that is certainly complete", () => {
    expect(lastFullWeek("2026-12-23")).toBe("2026-12-20");
    expect(lastFullWeek("2026-12-20")).toBe("2026-12-13");
    expect(lastFullWeek("2026-12-21")).toBe("2026-12-20");
  });

  it("turns complaints into signed levels by zone", async () => {
    const { panel, sunday } = await livePanelFrom(complaints(15));
    const ask = (zone: string) => panel.members.clinic!.ask(`clinic.visits.${zone}`, "live-test");
    const [north, south] = await Promise.all([ask("north"), ask("south")]);
    expect(north.level).toBe(3);
    expect(south.level).toBeNull();
    expect(await isGenuine(panel, north, "live-test", sunday)).toBe(true);
  });

  it("refuses an empty feed", async () => {
    await expect(livePanelFrom([])).rejects.toThrow("empty");
  });
});
