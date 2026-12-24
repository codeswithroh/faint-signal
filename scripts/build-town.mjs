import { spawn } from "node:child_process";

const place = process.argv[2] ?? "local";
const jobs = ["tarrow-water", "tarrow-pharmacy", "tarrow-schools", "tarrow-clinic"].map((site) => ["scripts/build-partner.ts", site, place]);
jobs.push(["scripts/build-officer.ts", place]);

const run = (args) =>
  new Promise((resolve) => {
    spawn("npx", ["tsx", ...args], { stdio: "inherit" }).on("exit", resolve);
  });

const codes = await Promise.all(jobs.map(run));
process.exit(codes.some((code) => code !== 0) ? 1 : 0);
