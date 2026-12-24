export interface Rate {
  rate: number;
  low: number;
  high: number;
  runs: number;
}

export const wilson = (hits: number, runs: number): Rate => {
  const z = 1.96;
  const p = hits / runs;
  const scale = 1 + (z * z) / runs;
  const centre = (p + (z * z) / (2 * runs)) / scale;
  const half = (z * Math.sqrt((p * (1 - p)) / runs + (z * z) / (4 * runs * runs))) / scale;
  const round = (value: number): number => Number(value.toFixed(4));
  return { rate: round(p), low: round(centre - half), high: round(centre + half), runs };
};

export const quantile = (values: readonly number[], q: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
};

export const median = (values: readonly number[]): number => quantile(values, 0.5);
