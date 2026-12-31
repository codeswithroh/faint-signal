import { chromium } from "playwright-core";
import type { BrowserContext } from "playwright-core";

const { SITE = "http://localhost:4300", CHROME = "/usr/bin/google-chrome" } = process.env;
const CHECKS = [{ say: "Check US food recalls for Salmonella", expect: /FDA food recall/ }];

const check = async (context: BrowserContext, { say, expect }: (typeof CHECKS)[number]): Promise<string> => {
  const page = await context.newPage();
  await page.goto(`${SITE}/desk`);
  await page.waitForFunction(() => "__nsweb" in window);
  const reply = page.evaluate((text) => (window as unknown as { __nsweb: { engine: { run(text: string): Promise<string> } } }).__nsweb.engine.run(text), say);
  await page.locator('[data-d="allow"]').click({ timeout: 30_000 });
  const text = await reply;
  if (!expect.test(text)) throw new Error(`${say}: ${text}`);
  return text;
};

export const checkOutside = async (prepare: (context: BrowserContext) => Promise<void> = async () => undefined): Promise<string[]> => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
  const context = await browser.newContext();
  await prepare(context);
  try {
    return await Promise.all(CHECKS.map((item) => check(context, item)));
  } finally {
    await browser.close();
  }
};

if (import.meta.main) console.log((await checkOutside()).join("\n"));
