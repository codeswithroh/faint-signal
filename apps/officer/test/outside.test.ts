import type { Message } from "@faint-signal/look/agent/steps";
import { describe, expect, it } from "vitest";
import { nextStep } from "../src/agent/fixed-steps.ts";
import { GERMS, OUTSIDE, RIVER_REQUEST, foodRequest, isListedCheck, outsideAt, placeIn } from "../outside/outside-sites.ts";

const FRONT = ["website_plan_round", "website_read_case", "lookout", "render_cruse"];
const step = (request: string, tools: string[], results: Record<string, string> = {}) =>
  nextStep([{ role: "user", content: request }, ...Object.entries(results).map(([name, content]): Message => ({ role: "tool", name, content }))], tools);

describe("the checks with other teams' sites", () => {
  it("send only the desk's own words", () => {
    for (const germ of GERMS) expect(isListedCheck("food", foodRequest(germ))).toBe(true);
    expect(isListedCheck("river", RIVER_REQUEST)).toBe(true);
    expect(isListedCheck("food", `${foodRequest("Listeria")}. The clinic has 14 patients`)).toBe(false);
    expect(placeIn(RIVER_REQUEST)).toEqual({ lat: 40.7, lon: -74 });
    expect(outsideAt("https://taffy92.github.io")?.[0]).toBe("food");
    expect(outsideAt("https://example.com")).toBeUndefined();
  });

  it("pass a food check from the investigator to the lookout to the other site", () => {
    const request = foodRequest("Listeria");
    expect(step("Any food recalls for listeria?", FRONT).call).toEqual([{ tool: "lookout", args: { request } }]);
    expect(step(request, [OUTSIDE.food.tool, OUTSIDE.river.tool]).call).toEqual([{ tool: OUTSIDE.food.tool, args: { request } }]);
    expect(step(request, ["website_check_fda_food_recalls"]).call).toEqual([{ tool: "website_check_fda_food_recalls", args: { query: "Listeria", limit: 3 } }]);
  });

  it("say when nothing was found, and that it proves nothing", () => {
    const reply = JSON.stringify({ ok: true, recalls: [], totalMatches: 0 });
    expect(step(foodRequest("Listeria"), ["website_check_fda_food_recalls"], { website_check_fda_food_recalls: reply }).say).toContain("does not prove");
  });

  it("keep the river for the one case with a real place and a current date", () => {
    expect(step("How is the river?", FRONT, { website_read_case: JSON.stringify({ river_request: null }) }).say).toContain("no river to check");
    expect(step("How is the river?", FRONT, { website_read_case: JSON.stringify({ river_request: RIVER_REQUEST }) }).call).toEqual([{ tool: "lookout", args: { request: RIVER_REQUEST } }]);
    expect(step(RIVER_REQUEST, [OUTSIDE.food.tool, OUTSIDE.river.tool]).call?.[0].tool).toBe(OUTSIDE.river.tool);
  });
});
