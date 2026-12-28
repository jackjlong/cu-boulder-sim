import { blend, type Pose } from "../people/skeleton.ts";
import { dap } from "../social/dap.ts";
import { danceMove } from "../social/moves.ts";
import type { Doing } from "./wire.ts";

// The moves of the Quad social, for people who meet anywhere on campus.

export const DANCES = ["bounce", "step", "party"] as const satisfies readonly Doing[];
export type Dance = 0 | 1 | 2;
export const danceOf = (doing: Doing) => (DANCES as readonly Doing[]).indexOf(doing) as Dance | -1;
/** Seconds from one dance to the next. */
const CHANGE = 0.28;

/** One dancer. `beat` is a clock that everybody shares, so that all of them move together. */
export function createDancer(style: number) {
  let now: Dance | undefined,
    from: Dance = 0,
    since = -Infinity;
  return (beat: number, move: Dance): Pose => {
    if (now !== move) {
      if (now !== undefined) [from, since] = [now, beat];
      now = move;
    }
    const part = (beat - since) / CHANGE,
      pose = danceMove(beat, style, move);
    return part >= 0 && part < 1 ? blend(danceMove(beat, style, from), pose, part) : pose;
  };
}

type Stand = { x: number; y: number; z: number };
export type Dap = { other: Stand | undefined };
/** Metres between two people at which their hands meet from where they stand. From further away both lean in, and closer the
 * hands have no room. */
const FAR = 1.3,
  CLOSE = 0.62,
  LEAN = 0.3;
const ease = (t: number) => t * t * (3 - 2 * t);
/** One side of a dap, turned toward the other. */
export function dapTurn(base: Pose, seconds: number, me: Stand & { yaw: number }, other: Stand | undefined) {
  if (!other) return base;
  const dx = other.x - me.x,
    dz = other.z - me.z,
    away = Math.hypot(dx, dz),
    turn = Math.atan2(-dx, -dz) - me.yaw;
  const pose = dap(base, seconds, Math.atan2(Math.sin(turn), Math.cos(turn)), Math.min(FAR, Math.max(CLOSE, away)), Math.max(-0.5, Math.min(0.5, other.y - me.y)));
  const step = Math.min(LEAN, Math.max(0, (away - FAR) / 2)) * ease(Math.max(0, Math.min(1, seconds / 0.38, (1.65 - seconds) / 0.45)));
  pose.pelvis[0] -= Math.sin(turn) * step;
  pose.pelvis[2] -= Math.cos(turn) * step;
  return pose;
}
