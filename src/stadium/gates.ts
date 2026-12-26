import { outward, spotAt, type Along, type P2 } from "./plan.ts";
import { WALL, wallY } from "./rim.ts";

/** Stone pavilions stand every 13.6 degrees, with four brick bays between them. Counted on the south and drone photographs. */
export const STEP = 13.6;
export const HALF = 1.62;
export const PROUD = 0.42;

export type Gate = {
  name: string;
  u: Along;
  /** Middle of the way through, on the street face. */
  at: P2;
  /** Out of the stadium. */
  out: P2;
  width: number;
  floor: number;
  high: number;
};
export const pavilions = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => ({ k, u: k * STEP }));
/** Arched gates that stand open, numbered as on the photographs. Gate 3 is the mirror of gate 5, which is a guess. */
export const arches = new Map([[-2, "3"], [0, "4"], [2, "5"]]);
export const GATE = { width: 2.5, top: -5.05, deep: 0.62 };

export const wallGates: Gate[] = pavilions.filter(({ k }) => arches.has(k)).map(({ k, u }) => ({
  name: arches.get(k)!, u, at: spotAt(u, WALL + PROUD), out: outward(u), width: GATE.width, floor: wallY.ground + 0.04, high: GATE.top - wallY.ground,
}));
