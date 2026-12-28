import { dice } from "../people/dice.ts";
import type { Kind } from "./play.ts";

// The rules of the two games for several people. A game is worked out afresh from the list of its shots, so everybody who heard the
// same shots sees the same game, in whatever order they came in. No scene and no clock of its own.

export type Try = {
  who: number;
  /** When the ball went in or could no longer do so, in the clock that everybody shares. */
  clock: number;
  made: boolean;
  points: 2 | 3;
  kind: Kind;
  /** Where the shooter stood, from the middle of the ring. */
  x: number;
  z: number;
};
export type Start = { game: "eleven" | "horse"; clock: number; seed: number; who: readonly number[] };

const GOAL = 11;
/** The first person to reach eleven points wins, or the last one who stays. */
export function eleven({ who, clock }: Start, tries: readonly Try[], gone: ReadonlySet<number> = new Set()) {
  const points = new Map(who.map((id) => [id, 0]));
  for (const t of [...tries].sort((a, b) => a.clock - b.clock || a.who - b.who)) {
    if (!t.made || t.clock < clock || !points.has(t.who)) continue;
    const now = points.get(t.who)! + t.points;
    points.set(t.who, now);
    if (now >= GOAL) return { points, winner: t.who, seconds: (t.clock - clock) / 1000 };
  }
  const left = who.filter((id) => !gone.has(id));
  return { points, winner: who.length > 1 && left.length === 1 ? left[0] : undefined, seconds: 0 };
}

export const WORD = "HORSE";
/** Milliseconds for one shot of H-O-R-S-E, and how near the mark it has to be taken. */
export const TURN = 25_000;
export const NEAR = 1.1;
/** Nobody: sets the shots for somebody who plays alone. */
export const HOUSE = -1;
export type Mark = { x: number; z: number; kind: Kind };

/** One sets a shot, and if it goes in, everybody else has to make the same one from the same place or takes a letter. */
export function horse({ who, clock, seed }: Start, tries: readonly Try[], now: number, gone: ReadonlySet<number> = new Set()) {
  const alone = who.length === 1, ids = alone ? [HOUSE, ...who] : [...who], letters = new Map(who.map((id) => [id, 0])), roll = dice(seed);
  const out = (id: number) => gone.has(id) || (letters.get(id) ?? 0) >= WORD.length;
  let setter = ids[0], turn = setter, mark: Mark | undefined, began = clock, matched = 0;
  const next = (id: number) => {
    for (let i = 1; i <= ids.length; i++) {
      const other = ids[(ids.indexOf(id) + i) % ids.length];
      if (!out(other)) return other;
    }
    return id;
  };
  const house = () => {
    const far = 2.4 + roll() * 5.2, side = (roll() - 0.5) * 2.4;
    mark = { x: Math.sin(side) * far, z: Math.cos(side) * far, kind: "shot" };
    turn = who[0];
  };
  const pass = () => {
    turn = next(turn);
    if (turn !== setter) return;
    mark = undefined;
    if (setter === HOUSE) house();
  };
  function take(made: boolean, at: number, t?: Try) {
    began = at;
    if (mark) {
      if (made) matched++;
      else letters.set(turn, letters.get(turn)! + 1);
      pass();
    } else if (made && t) {
      mark = { x: t.x, z: t.z, kind: t.kind };
      turn = next(turn);
    } else setter = turn = next(turn);
  }
  const winner = () => {
    const left = ids.filter((id) => !out(id));
    return left.length === 1 ? left[0] : undefined;
  };
  const skip = () => {
    if (!out(turn)) return;
    if (turn === setter) { mark = undefined; setter = turn = next(turn); }
    else pass();
  };
  const wait = (until: number) => {
    skip();
    while (winner() === undefined && until > began + TURN) { take(false, began + TURN); skip(); }
  };
  if (alone) house();
  for (const t of [...tries].sort((a, b) => a.clock - b.clock || a.who - b.who)) {
    if (t.clock < clock) continue;
    wait(t.clock);
    if (winner() !== undefined) break;
    if (t.who !== turn || (mark && (t.kind !== mark.kind || Math.hypot(t.x - mark.x, t.z - mark.z) > NEAR))) continue;
    take(t.made, t.clock, t);
  }
  if (winner() === undefined) wait(now);
  return { letters, turn, setter, mark, matched, left: Math.max(0, (began + TURN - now) / 1000), winner: winner() };
}
