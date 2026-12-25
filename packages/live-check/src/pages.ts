import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";

const { SITE = "http://localhost:4300", CHROME = "/usr/bin/google-chrome" } = process.env;
const REFUSALS = ["refused", "level", "thrown out"];

const open = async (browser: Browser, path: string): Promise<Page> => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  page.on("pageerror", (error) => { throw new Error(`${path}: ${error.message}`); });
  await page.goto(`${SITE}${path}`);
  return page;
};

const breakIn = async (browser: Browser): Promise<string[]> => {
  const page = await open(browser, "/break-in");
  const ways = page.locator(".ways button");
  await ways.first().waitFor();
  const outcomes: string[] = [];
  for (let way = 0; way < (await ways.count()); way += 1) {
    const before = await page.locator("[data-outcome]").count() ? await page.locator("[data-outcome]").first().elementHandle() : null;
    const name = await ways.nth(way).innerText();
    await ways.nth(way).click();
    await page.waitForFunction((last) => {
      const now = document.querySelector("[data-outcome]");
      return !!now && now !== last;
    }, before);
    const outcome = (await page.locator("[data-outcome]").first().getAttribute("data-outcome"))!;
    if (!REFUSALS.includes(outcome)) throw new Error(`${name}: ${outcome}`);
    outcomes.push(`${name}: ${outcome}`);
  }
  return outcomes;
};

const liveWeek = async (browser: Browser): Promise<string[]> => {
  const page = await open(browser, "/desk");
  const live = page.locator(".own-tab", { hasText: "Live" });
  await live.click();
  await page.waitForFunction(() => document.querySelector('.own-tab[aria-pressed="true"]') || document.querySelector('.case-line[role="alert"]'), null, { timeout: 60_000 });
  if ((await live.getAttribute("aria-pressed")) !== "true") throw new Error("New York's records did not load.");
  return [`Live: ${await page.locator(".case-line").first().innerText()}`];
};

const watchAgents = async (browser: Browser): Promise<string[]> => {
  const page = await open(browser, "/");
  await page.getByRole("link", { name: "Watch the agents solve it" }).first().click();
  await page.getByRole("button", { name: /Allow all/ }).click({ timeout: 60_000 });
  await page.waitForFunction((none) => !document.body.innerText.includes(none), "Nothing asked yet", { timeout: 60_000 });
  return [`Watch the agents: ${new URL(page.url()).pathname} has answers`];
};

const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const reports = await Promise.all([breakIn(browser), liveWeek(browser), watchAgents(browser)]);
await browser.close();
console.log(reports.flat().join("\n"));
