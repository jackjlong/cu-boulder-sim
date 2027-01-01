import type { Outcome } from "./ball.ts";
import { dice } from "../people/dice.ts";

// Rules of the field goal contest: how far, how windy, how many misses. No drawing and no clock here.

/** Yards for each good kick in turn. After the last one every further kick is a yard longer. */
export const ladder = [20, 25, 30, 34, 38, 41, 44, 47, 50, 52, 54, 56, 57, 58, 59, 60];
export const MISSES = 3;
export const POINTS = 3;
/** Beyond this share of full power the ball hooks to the left. */
export const SAFE = 0.93;
const MPH = 0.44704;

export type Wind = {
  /** Metres a second. x is east and z is south. */
  x: number; z: number;
  mph: number;
};
export type Contest = {
  /** Good kicks so far. */
  made: number;
  misses: number;
  points: number;
  /** Yards of the longest good kick. */
  longest: number;
  kicks: number;
  yards: number;
  /** -1 west hash, 0 middle, 1 east hash. */
  side: -1 | 0 | 1;
  wind: Wind;
  over: boolean;
  last?: Outcome;
  seed: number;
};

const yardsAt = (made: number) => ladder[made] ?? ladder.at(-1)! + made - ladder.length + 1;

/** A made-up wind that grows with the distance. */
export function windFor(seed: number, kick: number, made: number): Wind {
  const d = dice(seed * 101 + kick * 17);
  // The first kick is nearly calm, so the aim can be learned.
  const most = kick === 0 ? 2 : Math.min(17, 4 + made * 1.1);
  const mph = Math.round(most * (0.35 + 0.65 * d()));
  // Mostly across the field.
  const angle = (d() < 0.5 ? 0 : Math.PI) + (d() - 0.5) * 1.9;
  return { x: Math.cos(angle) * mph * MPH, z: Math.sin(angle) * mph * MPH, mph };
}

const place = (c: Contest) => {
  c.yards = yardsAt(c.made);
  c.side = c.made < 2 ? 0 : ([-1, 0, 1] as const)[Math.floor(dice(c.seed * 7 + c.kicks * 31)() * 3)];
  c.wind = windFor(c.seed, c.kicks, c.made);
};

export function newContest(seed: number): Contest {
  const c: Contest = { made: 0, misses: 0, points: 0, longest: 0, kicks: 0, yards: 0, side: 0, wind: { x: 0, z: 0, mph: 0 }, over: false, seed };
  place(c);
  return c;
}

/** Count a kick and set up the next one. */
export function record(c: Contest, outcome: Outcome) {
  if (c.over) return c;
  c.last = outcome;
  c.kicks++;
  if (outcome === "good") {
    c.made++;
    c.points += POINTS;
    c.longest = Math.max(c.longest, c.yards);
  } else c.misses++;
  c.over = c.misses >= MISSES;
  if (!c.over) place(c);
  return c;
}

/** Sideways pull for a kick hit too hard. */
export const hookFor = (power: number) => (power <= SAFE ? 0 : -0.42 * ((power - SAFE) / (1 - SAFE)));

/** The power bar climbs to full, falls back and climbs again while the control is held. */
export const FILL = 1.25;
export function meter(seconds: number) {
  const t = (seconds / FILL) % 2;
  // It gathers speed, so short kicks are easy to set and long ones take nerve.
  const u = t < 1 ? t : 2 - t;
  return u * (0.72 + 0.28 * u);
}
/** Seconds to hold for a power on the first climb. */
export const holdFor = (power: number) => (FILL * (Math.sqrt(0.72 ** 2 + 4 * 0.28 * power) - 0.72)) / (2 * 0.28);

/** The wind arrow in words, for someone who faces the south goal: right is west. */
export function windWords({ x, z, mph }: Wind) {
  if (!mph) return "No wind";
  const across = Math.abs(x) > Math.abs(z) / 2 ? ` from the ${x < 0 ? "left" : "right"}` : "", along = Math.abs(z) > Math.abs(x) / 2 ? (z > 0 ? " from behind" : " from ahead") : "";
  return `Wind ${mph} mph${across}${across && along ? " and" : ""}${along}`;
}

export type Best = { points: number; longest: number };
type Store = Pick<Storage, "getItem" | "setItem">;
const KEY = "cu-boulder-sim.field-goals";
export function readBest(store: Store | undefined): Best {
  try {
    const { points, longest } = JSON.parse(store?.getItem(KEY) ?? "null") ?? {};
    if (Number.isFinite(points) && Number.isFinite(longest)) return { points, longest };
  } catch { /* No store, or something else wrote there. */ }
  return { points: 0, longest: 0 };
}
/** Keep the better of two runs. Points count first, then the longest kick. Returns whether this run is the new best. */
export function keepBest(store: Store | undefined, run: Best): boolean {
  const old = readBest(store);
  if (run.points < old.points || (run.points === old.points && run.longest <= old.longest)) return false;
  try { store?.setItem(KEY, JSON.stringify({ points: run.points, longest: run.longest })); } catch { /* Private windows refuse. */ }
  return true;
}
