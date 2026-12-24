import { Random } from "./random.ts";
import type { Area } from "./questions.ts";
import { AREAS } from "./questions.ts";
import type { HiddenState } from "./causes.ts";
import type { SharePoint } from "./levels.ts";
import { HISTORY_DAYS } from "./levels.ts";

type ByArea<T> = Record<Area, T>;

export interface TownRecords {
  water: { cloudiness: ByArea<number[]>; works: number[] };
  pharmacy: { remedies: ByArea<number[]> };
  school: { absence: ByArea<number[]>; largestSchool: SharePoint[] };
  clinic: { visits: ByArea<number[]>; household: SharePoint[]; sharedMeal: SharePoint[] };
}

export interface World {
  dispersion: number;
  spikeChance: number;
  spikeSize: [number, number];
  effect: number;
  spill: number;
  stormChance: number;
  pharmacyResponse: number;
}

export interface Background {
  absence: ByArea<number[]>;
  visits: ByArea<number[]>;
  cloudiness: ByArea<number[]>;
}

export const HOME_WORLD: World = {
  dispersion: 1.4,
  spikeChance: 0.18,
  spikeSize: [1.25, 1.9],
  effect: 1,
  spill: 0.2,
  stormChance: 0.12,
  pharmacyResponse: 1,
};

export const DAILY = {
  remedies: { north: 24, south: 19 },
  absence: { north: 26, south: 22 },
  visits: { north: 8, south: 7 },
  cloudiness: { north: 0.16, south: 0.19 },
} as const;

const WEEK = { shop: [0.9, 0.95, 1, 1, 1.1, 1.2, 0.85], class: [1.15, 1, 0.95, 0.95, 0.95, 0, 0], clinic: [1.4, 1.15, 1.05, 1, 1.1, 0.7, 0.6] };

const DAYS_SINCE_START = { early: [4, 7], late: [9, 15] } satisfies Record<HiddenState["phase"], [number, number]>;
const SIZE = { small: [0.45, 0.85], large: [1.1, 2.2] } satisfies Record<HiddenState["size"], [number, number]>;

const bell = (day: number, peak: number, width: number): number => Math.exp(-0.5 * ((day - peak) / width) ** 2);
const ramp = (day: number, length: number): number => Math.min(1, Math.max(0, day / length));

const perArea = <T>(build: (area: Area) => T): ByArea<T> => ({ north: build("north"), south: build("south") });

interface Illness {
  curve(day: number, area: Area): number;
  household: number;
  sharedMeal: number;
  schoolPull: number;
  oneSchool: number;
}

const illnessFor = (state: HiddenState, world: World, rng: Random): Illness => {
  const size = rng.range(...SIZE[state.size]) * world.effect;
  const zoneShare = (area: Area): number => (state.zone === null || state.zone === area ? 1 : world.spill * rng.range(0.5, 1.5));
  const shares = perArea(zoneShare);
  switch (state.cause) {
    case "water":
      return { curve: (d, a) => size * shares[a] * ramp(d - 1.5, 6), household: 0.06, sharedMeal: 0, schoolPull: 0.8, oneSchool: 0 };
    case "food": {
      const width = rng.range(1.2, 2.4);
      const split = rng.range(0.6, 1.4);
      const tilt: ByArea<number> = { north: split, south: 2 - split };
      return { curve: (d, a) => 1.5 * size * tilt[a] * bell(d, 2.6, width), household: 0.05, sharedMeal: 0.42, schoolPull: rng.range(0.1, 0.8), oneSchool: rng.range(0, 0.2) };
    }
    case "contagion": {
      const lead = { north: state.zone === "south" ? rng.range(3, 6) : 0, south: state.zone === "north" ? rng.range(3, 6) : 0 };
      return { curve: (d, a) => size * ramp(d - lead[a], 10) ** 1.4, household: 0.32, sharedMeal: 0.02, schoolPull: 1.3, oneSchool: 0.16 };
    }
    default:
      return { curve: () => 0, household: 0, sharedMeal: 0, schoolPull: 0, oneSchool: 0 };
  }
};

const localNoise = (rng: Random, world: World, days: number): number[] => {
  const factor = new Array<number>(days).fill(1);
  if (!rng.chance(world.spikeChance)) return factor;
  const start = days - rng.integer(2, 10);
  const size = rng.range(...world.spikeSize);
  for (let day = start; day < Math.min(days, start + 5); day += 1) factor[day] = size;
  return factor;
};

export interface TownOptions {
  state: HiddenState;
  world?: World;
  days?: number;
  daysSinceStart?: number;
  background?: Background;
}

export const simulateTown = (rng: Random, options: TownOptions): TownRecords => {
  const { state } = options;
  const world = options.world ?? HOME_WORLD;
  const days = options.days ?? HISTORY_DAYS;
  const since = options.daysSinceStart ?? rng.integer(...DAYS_SINCE_START[state.phase]);
  const start = state.cause === "coincidence" ? Infinity : days - since;
  const illness = illnessFor(state, world, rng);
  const sick = (day: number, area: Area, delay: number): number => (day - delay < start ? 0 : illness.curve(day - delay - start, area));
  const weekday = rng.integer(0, 6);

  const onTopOf = (usual: ByArea<number[]>, delay: number, pull: number): ByArea<number[]> =>
    perArea((area) => usual[area].map((expected, day) => rng.poisson(expected * (1 + pull * sick(day, area, delay)))));

  const counts = (base: ByArea<number>, week: readonly number[], delay: number, pull: number): ByArea<number[]> =>
    perArea((area) => {
      const noise = localNoise(rng, world, days);
      return Array.from({ length: days }, (_, day) =>
        rng.overdispersed(base[area] * week[(day + weekday) % 7] * noise[day] * (1 + pull * sick(day, area, delay)), world.dispersion),
      );
    });

  const cloudiness = perArea((area) => {
    const storm = rng.chance(world.stormChance) ? days - rng.integer(2, 9) : Infinity;
    const failing = state.cause === "water" && state.zone === area;
    const rise = rng.range(0.25, 1.1);
    const known = options.background?.cloudiness[area];
    let drift = 0;
    return Array.from({ length: days }, (_, day) => {
      drift = 0.7 * drift + 0.06 * rng.normal();
      const fault = failing && day >= start - 1 && day < start + 8 ? rise : 0;
      if (known) return known[day] * (1 + fault);
      const rain = day >= storm && day < storm + 3 ? 0.3 : 0;
      return Math.max(0.03, DAILY.cloudiness[area] * (1 + drift + fault + rain));
    });
  });

  const workDay = rng.chance(state.cause === "water" ? 0.55 : 0.07) ? days - rng.integer(1, 13) : -1;
  const remedies = counts(DAILY.remedies, WEEK.shop, 1, 0.55 * world.pharmacyResponse);
  const { background } = options;
  const schoolPull = 0.5 * illness.schoolPull;
  const absence = background ? onTopOf(background.absence, 1, schoolPull) : counts(DAILY.absence, WEEK.class, 1, schoolPull);
  const visits = background ? onTopOf(background.visits, 2, 1) : counts(DAILY.visits, WEEK.clinic, 2, 1);

  const shareOfVisits = (usual: number, extra: number): SharePoint[] =>
    Array.from({ length: days }, (_, day) => {
      const whole = visits.north[day] + visits.south[day];
      const pressure = (sick(day, "north", 2) + sick(day, "south", 2)) / 2;
      const affected = pressure / (1 + pressure);
      return { part: rng.binomial(whole, Math.min(0.95, usual + extra * affected * 1.6)), whole };
    });

  const largestSchool = Array.from({ length: days }, (_, day) => {
    const whole = absence.north[day] + absence.south[day];
    const pressure = Math.max(sick(day, "north", 1), sick(day, "south", 1));
    return { part: rng.binomial(whole, 0.24 + illness.oneSchool * Math.min(1, pressure)), whole };
  });

  return {
    water: { cloudiness, works: Array.from({ length: days }, (_, day) => (day === workDay ? 1 : 0)) },
    pharmacy: { remedies },
    school: { absence, largestSchool },
    clinic: { visits, household: shareOfVisits(0.12, illness.household), sharedMeal: shareOfVisits(0.03, illness.sharedMeal) },
  };
};

export { AREAS };
