import { spawn } from "node:child_process";

const experiments = ["detection", "sharing", "strategies", "cases", "newYork", "faults"];
const run = (name) =>
  new Promise((resolve) => {
    spawn("npx", ["tsx", "packages/backtest/src/run.ts", name], { stdio: "inherit" }).on("exit", resolve);
  });

const codes = await Promise.all(experiments.map(run));
process.exit(codes.some((code) => code !== 0) ? 1 : 0);
