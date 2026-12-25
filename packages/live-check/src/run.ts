import { appendFileSync } from "node:fs";
import { chromium } from "playwright-core";
import type { Page } from "playwright-core";
import { bridgeModel } from "./model-bridge.ts";
import { watchTools } from "./trace-calls.ts";
import type { TurnResult } from "./turns.ts";
import { NEW_YORK_TURNS, TURNS } from "./turns.ts";

const { SITE = "http://localhost:4300", MODEL_URL = "", MODEL_TOKEN = "", MODEL = "", GITHUB_STEP_SUMMARY, NEW_YORK_WEEK } = process.env;
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";
const PATIENCE = Number(process.env.PATIENCE ?? 1);
const TURN_LIMIT = 100_000 * PATIENCE;
const LONG_WAIT = 5000;

const allowEverything = (page: Page): NodeJS.Timeout =>
  setInterval(() => {
    void page.evaluate(() => document.querySelector<HTMLButtonElement>('[data-d="round"], [data-d="allow"]')?.click()).catch(() => undefined);
  }, 400);

const slowClock = ({ patience, longWait }: { patience: number; longWait: number }): void => {
  const begins = Date.now();
  const realNow = Date.now.bind(Date);
  const realTimeout = window.setTimeout.bind(window);
  Date.now = () => begins + (realNow() - begins) / patience;
  window.setTimeout = ((work: () => void, wait = 0, ...rest: unknown[]) => realTimeout(work, wait > longWait ? wait * patience : wait, ...rest)) as typeof window.setTimeout;
};

const readDesk = (page: Page): Promise<Pick<TurnResult, "leader" | "answers">> =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll<HTMLElement>("[data-cause]")].map((row) => ({ cause: row.dataset.cause!, percent: Number(row.dataset.percent) }));
    const leader = rows.sort((a, b) => b.percent - a.percent)[0] ?? null;
    return { leader, answers: Number(document.querySelector<HTMLElement>("[data-answers]")?.dataset.answers ?? 0) };
  });

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
page.on("pageerror", (error) => console.log("Page error:", error.message));
const modelCalls = MODEL_URL ? await bridgeModel(page, { url: MODEL_URL, token: MODEL_TOKEN, model: MODEL }) : null;
if (PATIENCE > 1) await page.addInitScript(slowClock, { patience: PATIENCE, longWait: LONG_WAIT });
if (NEW_YORK_WEEK) await page.addInitScript((sunday) => sessionStorage.setItem("own-case", JSON.stringify({ kind: "new-york", sunday })), NEW_YORK_WEEK);
await page.goto(`${SITE}/desk`);
await page.waitForFunction(() => "__nsweb" in window);
if (modelCalls) await page.evaluate(() => {
  const { engine } = (window as unknown as { __nsweb: { engine: { byokKey: string; top: { llm: { apiKey: string } } } } }).__nsweb;
  engine.byokKey = "live-check";
  engine.top.llm.apiKey = "live-check";
});
const toolsRun = await watchTools(page);
const calls = modelCalls ?? toolsRun;
const clicking = allowEverything(page);

const lines = [`## ${MODEL || "Fixed steps, no model"}`, ""];
let before: TurnResult | null = null;
let failures = 0;
for (const { say, expect } of NEW_YORK_WEEK ? NEW_YORK_TURNS : TURNS) {
  const [from, toolsFrom] = [calls.length, toolsRun.length];
  const begins = Date.now();
  const reply = await Promise.race([
    page.evaluate((text) => (window as unknown as { __nsweb: { engine: { run(text: string): Promise<string> } } }).__nsweb.engine.run(text).catch((error: Error) => `ERROR ${error.message}`), say),
    new Promise<string>((resolve) => setTimeout(() => resolve("ERROR the turn took too long"), TURN_LIMIT)),
  ]);
  await page.waitForTimeout(1500);
  const now: TurnResult = { reply: String(reply), calls: calls.slice(from), toolsRun: toolsRun.slice(toolsFrom), ...(await readDesk(page)) };
  const checks = Object.entries(expect).map(([name, test]) => ({ name, ok: test(now, before) }));
  failures += checks.filter(({ ok }) => !ok).length;
  lines.push(
    `### ${say}`, "", `> ${now.reply.replaceAll("\n", "\n> ")}`, "",
    ...checks.map(({ name, ok }) => `- ${ok ? "PASS" : "FAIL"}: ${name}`), "",
    `${Math.round((Date.now() - begins) / 1000)} s, ${now.calls.length} model calls, ${now.answers} answers on the desk, leading: ${now.leader?.cause} ${now.leader?.percent}%`, "",
    ...now.calls.map((call) => `    ${call.agent} ${call.status} ${call.seconds.toFixed(1)}s ${call.asked.join(" ; ") || call.said.slice(0, 200)}`), "",
  );
  before = now;
}
clearInterval(clicking);
await browser.close();

console.log(lines.join("\n"));
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, lines.join("\n"));
process.exit(failures ? 1 : 0);
