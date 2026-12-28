import { STEP, DROPS } from "./music.ts";

// The mood of the crowd. Everybody who hits the beat adds to it, and once it is full the next drop is a big one. Each player
// tells the others their own total since the last big drop, so all computers reach the same sum.

/** Hits that fill it. */
export const FULL = 32;
/** A move counts when its key is pressed within this part of a beat. */
export const CLOSE = 0.19;
export const onBeat = (beat: number) => Math.abs(beat - Math.round(beat)) <= CLOSE;

/** The first drop at or after this bar. */
export function dropAfter(bar: number) {
  const base = Math.floor(bar / STEP) * STEP;
  return [...DROPS.map((d) => base + d), base + STEP + DROPS[0]].find((d) => d >= bar)!;
}

export function createMeter(tell: (data: number[]) => void) {
  /** The bar of the last big drop, and each player's hits since. 0 is this player. */
  let since = 0, big = -Infinity, last = -1, told = 0;
  const hits = new Map<number, number>();
  const sum = () => [...hits.values()].reduce((a, b) => a + b, 0);
  function begin(bar: number) { since = bar; hits.clear(); told = 0; }
  return {
    get level() { return Math.min(1, sum() / FULL); },
    /** The bar at which the last big drop came. */
    get big() { return big; },
    /** This player pressed a move. True when it was on the beat. Each beat counts once. */
    press(beat: number) {
      const now = Math.round(beat);
      if (!onBeat(beat) || now === last) return false;
      last = now;
      hits.set(0, (hits.get(0) ?? 0) + 1);
      return true;
    },
    /** News of somebody else: their last big drop and their hits since. */
    hear(from: number, data: readonly number[], bar: number) {
      const [when, count] = data;
      if (!from || data.length !== 2 || !Number.isInteger(when) || !Number.isInteger(count) || count < 0 || when > bar + 1 || when < bar - STEP * 50) return;
      if (when > since) begin(when);
      if (when === since) hits.set(from, Math.min(FULL, count));
    },
    /** Once a frame. True at the moment of a big drop. */
    update(bar: number, before: number) {
      const own = hits.get(0) ?? 0;
      if (own !== told) { told = own; tell([since, own]); }
      const drop = dropAfter(before + 1e-9);
      if (bar < drop || bar - drop > 0.5 || sum() < FULL) return false;
      big = drop;
      begin(drop);
      return true;
    },
  };
}
