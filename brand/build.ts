import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Shape } from "./balloon.ts";
import { balloonPaths, basketPath } from "./balloon.ts";
import wordmark from "./wordmark.json" with { type: "json" };

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const OUT = join(HERE, "logo");
const RED = "#d8412f";
const INK = "#17140f";
const CREAM = "#fffaf0";

const FULL: Shape = { basket: [32, 54.5], centre: 21.5, radius: 20, bands: [[5, 10], [13.2, 19.6], [22.8, 30.6]], crown: 33.8 };
const SMALL: Shape = { basket: [32, 53], centre: 21.5, radius: 20.5, bands: [[6.5, 15.5], [20, 30]], crown: 34.5 };

const path = (d: string, fill: string): string => `<path fill="${fill}" d="${d}"/>`;
const svg = (box: string, body: string, title = "Faint Signal"): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${title}">${body}</svg>\n`;

const mark = (envelope: string, basket: string): string => path(balloonPaths(FULL).join(""), envelope) + path(basketPath(FULL.basket, 55.2, 9, 7.3), basket);
const smallMark = (envelope: string, basket: string): string => path(balloonPaths(SMALL).join(""), envelope) + path(basketPath(SMALL.basket, 54, 12, 8.5), basket);

const lockup = (envelope: string, ink: string): string =>
  svg(
    `0 0 ${Math.ceil(wordmark.width) + 146} 166`,
    `<g transform="translate(-26 -1) scale(2.6)">${mark(envelope, ink)}</g><g transform="translate(130 34)">${path(wordmark.word, ink)}${path(wordmark.dots.join(""), envelope)}</g>`,
  );

const tile = svg("0 0 64 64", `<rect width="64" height="64" rx="15" fill="${RED}"/><g transform="translate(6.4 6.4) scale(0.8)">${smallMark(CREAM, INK)}</g>`);

const FILES: Record<string, string> = {
  "mark.svg": svg("10 0 44 64", mark(RED, INK)),
  "mark-ink.svg": svg("10 0 44 64", mark(INK, INK)),
  "mark-cream.svg": svg("10 0 44 64", mark(CREAM, CREAM)),
  "mark-small.svg": svg("10 0 44 64", smallMark(RED, INK)),
  "lockup.svg": lockup(RED, INK),
  "lockup-on-dark.svg": lockup(RED, CREAM),
  "tile.svg": tile,
};

mkdirSync(OUT, { recursive: true });
for (const [name, body] of Object.entries(FILES)) writeFileSync(join(OUT, name), body);
copyFileSync(join(OUT, "lockup.svg"), join(ROOT, "packages/signal-kit/site/static/faint-signal.svg"));
for (const folder of ["apps/officer/public", "packages/signal-kit/site/static"]) copyFileSync(join(OUT, "tile.svg"), join(ROOT, folder, "favicon.svg"));
