import { bankFoot } from "../stadium/field.ts";
import { centre, midfield, pitch, turfAt } from "../stadium/plan.ts";
import { dice } from "../people/dice.ts";
import { wearing } from "../people/figure.ts";
import { someone, type Look } from "../people/look.ts";
import type { Member } from "./company.ts";
import { cut } from "./gear.ts";
import { THROW, type Move } from "./moves.ts";

// Who is on the field and where. Everyone is made up: plain uniforms with no names, numbers or team marks.
// The half of the field toward the south goal stays free for the contest.

const SOUTH = Math.PI, EAST = -Math.PI / 2, WEST = Math.PI / 2;
const gold = 0xb08d48, black = 0x141518, white = 0xd9d8d2, red = 0x9a2024;
/** Yaw that looks from one place to another. */
const toward = (x: number, z: number, tx: number, tz: number) => Math.atan2(x - tx, z - tz);

/** Rims of the helmet, the cap and the brimmed hat, below which hair may show. */
const HELMET = 1.6, CAP = 1.688, HAT = 1.712;
type Side = "home" | "guest";
export function player(seed: number, side: Side): Look {
  const d = dice(seed * 17 + 5), look = someone(seed, { bag: false }), home = side === "home";
  return {
    ...look, build: "m", tall: 1.03 + d() * 0.075, full: 0.014 + d() * 0.02, wears: wearing("buzz", "tee", "jeans"),
    top: home ? black : white, trim: home ? 0x1a1a1c : 0x8f1d21, pattern: cut.jersey, bottom: home ? gold : white, denim: cut.pants, shoe: d() < 0.5 ? 0x1c1c1e : 0xdedcd5, bag: home ? 0xb18a3c : 0x8f1d21, brim: HELMET,
  };
}
const staff = (seed: number, top: number, bottom = 0x2a2b2e, hat = true): Look => {
  const look = someone(seed, { bag: false });
  return { ...look, wears: wearing(look.build === "m" ? "neat" : "tail", ...(hat ? (["cap"] as const) : []), "tee", look.build === "m" ? "jeans" : "slim"), top, trim: top === black ? 0xb79c5f : black, pattern: 0, bottom, denim: 0, shoe: 0xd9d7d0, brim: hat ? CAP : 0 };
};
const official = (seed: number): Look => ({ ...someone(seed, { bag: false }), build: "m", tall: 1.02, full: 0.004, wears: wearing("buzz", "cap", "tee", "jeans"), top: white, trim: seed === 900 ? white : black, pattern: cut.stripes, bottom: black, denim: cut.black, shoe: 0x17181a, brim: CAP });
const musician = (seed: number): Look => { const look = someone(seed, { bag: false }); return { ...look, wears: wearing(look.build === "m" ? "short" : "bob", "sweater", "jeans"), top: black, pattern: cut.band, bottom: black, denim: cut.black, shoe: 0x141416, full: 0.006, brim: HAT }; };
const leader = (seed: number): Look => { const look = someone(seed, { bag: false }), long = dice(seed)() < 0.75; return { ...look, build: "f", tall: 0.95, full: -0.004, wears: wearing(long ? "tail" : "long", "tee", "shorts"), top: black, pattern: cut.squad, bottom: black, denim: cut.black, shoe: 0xe4e1d9 }; };

/** Where the band stands: the letters C and U, read from the south, with the drums in a row in front. */
export function letters(): [x: number, z: number][] {
  const out: [number, number][] = [], gap = 1.55, high = 13, half = 4.4, top = -118, foot = top + high;
  const along = (path: [number, number][]) => {
    let left = 0;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let s = left;
      for (; s < l; s += gap) out.push([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]);
      left = s - l;
    }
  };
  const round = (cx: number, cz: number, r: number, from: number, to: number) => Array.from({ length: 9 }, (_, i): [number, number] => { const a = from + ((to - from) * i) / 8; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
  const c = midfield.x - 6.2, u = midfield.x + 6.2, q = Math.PI / 2;
  along([...round(c, top + half, half, -0.55, -2 * q), ...round(c, foot - half, half, 2 * q, 0.55)]);
  along([[u - half, top], ...round(u, foot - half, half, 2 * q, 0), [u + half, top]]);
  return out;
}

/** Camera platforms behind the south goal, west of it, as in the photographs of 2015. Middle on the turf, and how high they are. */
export const platforms = [{ x: midfield.x - 6.6, z: -26.6, high: 1.15 }, { x: midfield.x - 13.5, z: -25.2, high: 1.15 }] as const;

const on = (x: number, z: number) => ({ x, y: turfAt(x) + 0.012, z });
export type Pair = { a: Member; b: Member };
/** The referees under the uprights, whom the contest moves. */
export type Roster = { members: Member[]; signals: Member[]; pairs: Pair[]; flags: Member[]; band: { x: number; z: number } };

export function fieldRoster(): Roster {
  const members: Member[] = [], signals: Member[] = [], pairs: Pair[] = [], flags: Member[] = [];
  const add = (m: Member) => (members.push(m), m);
  const d = dice(77), jig = (by: number) => (d() - 0.5) * 2 * by, one = <T>(list: readonly T[]) => list[Math.floor(d() * list.length)];
  const mid = midfield.x;

  // The band.
  const spots = letters();
  spots.forEach(([x, z], i) => {
    const big = i % 9 === 4, slide = i % 4 === 1;
    add({ ...on(x + jig(0.04), z + jig(0.04)), yaw: SOUTH, move: big ? "bigHorn" : "horn", phase: 0, look: musician(2000 + i), gear: ["bandHat", big ? "sousaphone" : slide ? "trombone" : "trumpet"] });
  });
  for (let i = 0; i < 12; i++) { const bass = i > 3 && i < 8; add({ ...on(mid + (i - 5.5) * 1.5, -102.6), yaw: SOUTH, move: bass ? "bass" : "snare", phase: 0, look: musician(2100 + i), gear: ["bandHat", bass ? "bigDrum" : "snareDrum"] }); }

  // Both teams, warming up beyond the band: home on the east half, guests on the west half.
  for (const side of ["home", "guest"] as const) {
    const k = side === "home" ? 1 : -1, seed = side === "home" ? 3000 : 4000, kit = ["helmet", "pads"] as const;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) add({ ...on(mid + k * (4.6 + c * 2.5) + jig(0.1), -121.8 - r * 2.7 + jig(0.1)), yaw: SOUTH + jig(0.05), move: r === 2 ? "bend" : "jack", phase: jig(0.03) + (r === 2 ? c * 0.04 : 0), look: player(seed + r * 10 + c, side), gear: kit });
    for (let i = 0; i < 3; i++) {
      const z = -131.4 - i * 3.1, xa = mid + k * 4, xb = mid + k * 19.5, phase = d();
      const a = add({ ...on(xa, z), yaw: toward(xa, z, xb, z), move: "pass", phase, look: player(seed + 40 + i, side), gear: kit });
      const b = add({ ...on(xb, z), yaw: toward(xb, z, xa, z), move: "pass", phase: phase + 0.5, look: player(seed + 50 + i, side), gear: kit });
      pairs.push({ a, b });
    }
    // The bench side: players in twos and threes along the line, facing the field, and staff between them.
    const x0 = centre.x + k * 26.4, face = k > 0 ? WEST : EAST;
    for (let i = 0; i < 36; i++) {
      const z = midfield.z - 17.5 + i * 1.0 + jig(0.18), back = i % 3 === 1 ? 0.95 : i % 5 === 0 ? 0.55 : 0, coach = i % 7 === 3;
      const look = coach ? staff(seed + 200 + i, side === "home" ? black : red) : player(seed + 100 + i, side);
      const move: Move = one(coach ? (["watch0", "talk1", "watch1"] as const) : (["stand0", "stand1", "watch0", "watch1", "talk0", "clap", "kneel", "stand0"] as const));
      const bare = !coach && d() < 0.35;
      if (bare) look.brim = 0;
      if (bare) look.wears = wearing(one(["buzz", "neat", "short"] as const), "tee", "jeans");
      add({ ...on(x0 + k * (back + jig(0.1)), z), yaw: face + jig(0.4), move, phase: d(), look, gear: coach ? [] : bare ? ["pads"] : kit });
    }
  }

  // Officials: two under the uprights, the rest along the sides and at the band's edge.
  for (const s of [-1, 1]) signals.push(add({ ...on(mid + s * 2.87, pitch.south + 1.25), yaw: 0, move: "stand0", phase: s * 0.2, look: official(901 + s), gear: [] }));
  for (const [i, [x, z, yaw]] of ([[pitch.west - 1.1, -62, EAST], [pitch.east + 1.1, -62, WEST], [mid - 1.2, -99.6, toward(-1.2, 0, 1, 0.3)], [mid + 1.1, -99.4, toward(1.1, 0, -1, 0.3)], [mid + 0.2, -98.2, 0]] as const).entries())
    add({ ...on(x, z), yaw, move: i === 2 ? "talk0" : i < 2 ? "watch0" : "stand1", phase: i * 0.17, look: official(910 + i), gear: [] });

  // The cheer squad on both sides of the goal, on the turf in front of the black bank.
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
    const x = mid + (s > 0 ? 4.4 : -16.4) + c * 2.0 * s + r * 1.0, z = -28.9 + r * 1.9;
    if (Math.hypot(x - centre.x, z - centre.z) > bankFoot((Math.atan2(x - centre.x, z - centre.z) * 180) / Math.PI) - 0.8) continue;
    add({ ...on(x, z), yaw: 0, move: "routine", phase: 0, look: leader(5000 + s * 100 + r * 10 + c), gear: ["skirt", "pompoms"] });
  }

  // A camera operator on each platform, and two people beside it.
  for (const [i, p] of platforms.entries()) {
    const y = turfAt(p.x);
    add({ x: p.x - 0.1, y: y + p.high, z: p.z + 0.62, yaw: 0, move: "film", phase: i * 0.4, look: staff(5400 + i, black), gear: [] });
    add({ ...on(p.x - 1.9, p.z + 0.3), yaw: 0.2, move: "stand1", phase: 0.3 + i * 0.2, look: staff(5410 + i, [0x3b3f45, white][i]), gear: [] });
  }
  // Flags stand in the two corners of the south end. The crew holds them.
  // From the field they read from left, the east, to right.
  for (let i = 0; i < 5; i++) {
    const s = i < 2 ? 1 : -1, x = mid + s * (22.4 + (i < 2 ? 1 - i : i - 2) * 1.9), z = -34;
    flags.push(add({ ...on(x, z), yaw: 0, move: "bearer", phase: i * 0.21, look: staff(5200 + i, black), gear: ["pole"] }));
  }

  // Stadium crew: photographers and staff at the edges.
  for (let i = 0; i < 26; i++) {
    const k = i % 2 ? 1 : -1, z = i < 14 ? -40 - i * 1.55 : -108 - (i - 14) * 2.6, x = centre.x + k * (27 + d() * 1.4);
    add({ ...on(x, z + jig(0.4)), yaw: (k > 0 ? WEST : EAST) + jig(0.5), move: one(["stand0", "watch0", "talk1", "phone", "kneel", "stand1"] as const), phase: d(), look: i % 5 === 0 ? { ...staff(5300 + i, 0x8fb02a, 0x23262b), pattern: 0 } : staff(5300 + i, one([black, black, 0x3b3f45, white])), gear: [] });
  }
  return { members, signals, pairs, flags, band: { x: mid, z: -108 } };
}
/** Place in the `pass` loop of a member at a moment, in seconds. */
export const passTime = (m: Member, seconds: number) => ((((m.phase + seconds / THROW.length) % 1) + 1) % 1) * THROW.length;
