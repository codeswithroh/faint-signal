import { describe, expect, it } from "vitest";
import type { Message } from "@faint-signal/look/agent/steps";
import { nextStep } from "../src/agent/fixed-steps.ts";

const FRONT = ["website_plan_round", "website_weigh_answers", "website_write_brief", "website_request_sample", "skeptic", "water_desk", "clinic_desk", "render_cruse"];
const CARD = { version: 1, components: [] };
const PLAN = { requests: [{ tool: "water_desk", request: "Answer question water.works.all" }, { tool: "clinic_desk", request: "Answer question clinic.visits.north" }] };
const WEIGHED = { leading_cause: "Drinking water", how_well_each_cause_fits: { "Drinking water": "61%" }, show: CARD, opened: [{ organisation: "Riverside Clinic", question: "Visits, north", level: "Level 3", meaning: "far above usual" }] };

const play = (request: string, answers: Record<string, object | string>, tools = FRONT): { used: string[]; said: string } => {
  const messages: Message[] = [{ role: "system", content: "" }, { role: "user", content: request }];
  const used: string[] = [];
  for (let step = 0; step < 12; step += 1) {
    const { say, call } = nextStep(messages, tools);
    if (say) return { used, said: say };
    for (const { tool } of call!) {
      used.push(tool);
      const answer = answers[tool] ?? "ok";
      messages.push({ role: "tool", name: tool, content: typeof answer === "string" ? answer : JSON.stringify({ status: "succeeded", result: { ok: true, ...answer } }) });
    }
  }
  throw new Error("It never answered.");
};

describe("the agents without a model", () => {
  it("asks every organisation, weighs the answers and reports the desk's own percentage", () => {
    const { used, said } = play("Ask the next round of questions.", { website_plan_round: PLAN, website_weigh_answers: { ...WEIGHED, next: "ask again" } });
    expect(used).toEqual(["website_plan_round", "water_desk", "clinic_desk", "website_weigh_answers", "render_cruse"]);
    expect(said).toContain("Drinking water fits best, at 61%");
    expect(said).toContain("Riverside Clinic");
  });

  it("hears the skeptic before it writes a brief", () => {
    const { used, said } = play("Find out what fits this week.", {
      website_plan_round: PLAN,
      website_weigh_answers: { ...WEIGHED, next: "brief" },
      website_write_brief: { cause: "Drinking water", fits: "84%", objection: "One answer fits badly.", show: CARD },
    });
    expect(used.slice(-3)).toEqual(["skeptic", "website_write_brief", "render_cruse"]);
    expect(said).toContain("84%");
    expect(said).toContain("One answer fits badly.");
  });

  it("goes on when an organisation declines", () => {
    const { used } = play("Ask the next round.", { website_plan_round: PLAN, water_desk: "Error from tool 'water_desk': declined", website_weigh_answers: { ...WEIGHED, next: "ask again" } });
    expect(used).toContain("website_weigh_answers");
  });

  it("asks nobody for records, and offers what it knows when it is lost", () => {
    expect(play("Ask the clinic for the ages of its patients.", {})).toMatchObject({ used: [] });
    expect(play("Tell me a joke.", {})).toMatchObject({ used: ["render_cruse"] });
  });

  it("plays the skeptic and the desks too", () => {
    expect(play("Argue.", { website_challenge_finding: { strongest_objection: "Schools look normal." } }, ["website_challenge_finding", "render_cruse"]).said).toBe("Schools look normal.");
    expect(play("Answer question water.works.all", { website_answer_question: { level: "Level 0", meaning: "usual for this time" } }, ["website_answer_question"]).said).toBe("water.works.all: Level 0, usual for this time.");
  });
});
