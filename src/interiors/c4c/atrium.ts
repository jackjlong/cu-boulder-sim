import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, plant, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { plate } from "../../leeds/interior/common.ts";
import { Face, type Gap } from "./face.ts";
import { lantern } from "./lobby.ts";
import { ATRIUM as A, bays, clerestory, S, THICK, X, Y } from "./plan.ts";

/** Heads of the ways into the market, and the arched windows of the floor above. Both scaled from photograph C4C_Atrium_2929. */
export const portal = (at: number, w = 3): Gap => ({ at, w, low: Y, high: 0.45 });
const arch = (at: number, w = 2.8): Gap => ({ at, w, low: 2.5, high: 5.35, round: true });
export const southWays = [X - 2.2, X + 2.2] as const;
export const middle = (bays[1][0] + bays[1][1]) / 2;

/** A wall of the atrium: white panels between battens, timber foot, arched windows, and square ones a floor higher. */
function side(b: Builder, wall: Face, from: number, to: number, high: number, { ways, arches, uppers, foot = [] }: { ways: readonly Gap[]; arches: readonly Gap[]; uppers: readonly Gap[]; foot?: readonly (readonly [number, number])[] }) {
  wall.wall(S.panel, from, to, Y, high, [...ways, ...arches, ...uppers]);
  const level = (y: number, tall: number, out = 0.06) => wall.box(S.timberLevel, from, to, y, y + tall, 0, out);
  level(0.6, 0.2);
  level(6.45, 0.28, 0.12);
  level(8.75, 0.14);
  for (const [s0, s1] of foot) wall.box(S.wainscot, s0, s1, Y, Y + 1.55, 0, 0.03).box(S.timberLevel, s0, s1, Y + 1.55, Y + 1.61, 0, 0.05);
  // Battens stop at the openings.
  const all = [...ways, ...arches, ...uppers].map((g) => [g.at - g.w / 2 - 0.2, g.at + g.w / 2 + 0.2, g.low - 0.16, g.high + 0.2]);
  const count = Math.round((to - from) / 0.72);
  for (let i = 0; i <= count; i++) {
    const s = from + ((to - from) * i) / count;
    let y = 0.8;
    const put = (end: number) => end - y > 0.1 && wall.box(S.timber, Math.max(from, s - 0.045), Math.min(to, s + 0.045), y, end, 0, 0.045);
    for (const [, , low, top] of all.filter(([s0, s1, , top]) => s > s0 && s < s1 && top > 0.8).sort((p, q) => p[2] - q[2])) {
      put(low);
      y = Math.max(y, top);
    }
    put(high);
  }
  for (const gap of ways) wall.frame(S.timber, gap, 0.16, 0.07, THICK + 0.07, { foot: false });
  for (const gap of arches) {
    wall.frame(S.timber, gap, 0.2, 0.07, 0.25).bars(S.bronze, gap, [-0.7, 0, 0.7].map((d) => gap.at + d), [], -0.12, 0.07);
    wall.sheet(S.office, gap, -0.24);
  }
  for (const gap of uppers) {
    wall.frame(S.timber, gap, 0.12, 0.06, 0.25).bars(S.bronze, gap, [gap.at], [], -0.12, 0.07);
    wall.sheet(S.office, gap, -0.24);
  }
}

/** A panel of glass with bare branches in it, and a lamp behind. */
function branches(b: Builder, wall: Face, at: number, w: number) {
  const gap: Gap = { at, w, low: Y + 0.75, high: 0.35 };
  wall.box(S.branch, at - w / 2, at + w / 2, gap.low, gap.high, 0, 0.02).frame(S.bronze, gap, 0.07, 0.06, 0);
  for (let i = 0; i < 15; i++) {
    const s = at - w / 2 + 0.12 + ((w - 0.24) * i) / 14, lean = 0.13 * Math.sin(i * 2.7), tall = 1.35 + 0.5 * Math.abs(Math.sin(i * 1.9));
    const spot = (t: number, off = 0) => wall.point(Math.min(at + w / 2 - 0.05, Math.max(at - w / 2 + 0.05, s + lean * t * t + off)), Math.min(gap.high - 0.04, gap.low + tall * t), 0.03);
    tube(b, S.brown, [spot(0), spot(0.4), spot(0.75), spot(1)], 0.008, 4);
    for (const [t, off] of [[0.45, 0.13], [0.62, -0.14], [0.8, 0.1]]) tube(b, S.brown, [spot(t), spot(t + 0.24, off)], 0.005, 3);
  }
}

/** A painted board that hangs from an iron bracket on a pier. Names are those of the photographs. */
function sign(b: Builder, wall: Face, s: number, lines: readonly string[]) {
  const y = 0.28;
  tube(b, S.iron, [wall.point(s, y, 0), wall.point(s, y, 1.25)], 0.016, 6);
  for (let i = 0; i < 4; i++) {
    const d = 0.18 + i * 0.27;
    tube(b, S.iron, Array.from({ length: 9 }, (_, k): P3 => wall.point(s, y + 0.13 - 0.1 * Math.cos((k / 8) * 5.6), d + 0.1 * Math.sin((k / 8) * 5.6))), 0.008, 4);
  }
  tube(b, S.iron, [wall.point(s, y + 0.42, 0), wall.point(s, y + 0.26, 0.5), wall.point(s, y + 0.05, 1.15)], 0.012, 5);
  for (const d of [0.32, 1.02]) tube(b, S.iron, [wall.point(s, y, d), wall.point(s, y - 0.12, d)], 0.007, 4);
  wall.box(S.urn, s - 0.02, s + 0.02, y - 0.52, y - 0.12, 0.2, 1.14);
  // Read from both sides, across the way the wall runs.
  const mid = wall.at + 0.67 * wall.face;
  for (const f of [-1, 1] as const) plate(b, wall.axis === "z" ? "x" : "z", s + f * 0.012, f, mid, y - 0.32, lines, 0.9, 0.37, { ink: "#2b1d12", back: "#d9c08c", size: 0.7 }, 230);
}

function bench(b: Builder, x: number, z: number, yaw: number) {
  const p = new Piece(b, x, Y, z, yaw);
  p.box(S.walnut, -0.85, 0.85, 0.4, 0.46, -0.24, 0.24).box(S.walnut, -0.85, 0.85, 0.46, 0.92, 0.18, 0.25).box(S.walnut, -0.5, 0.5, 0.92, 1.0, 0.18, 0.25);
  for (const s of [-0.85, 0.85]) p.box(S.walnut, s - 0.08, s + 0.08, 0, 0.4, -0.22, 0.24).drum(S.walnut, s, -0.12, 0.46, 0.68, 0.085, 14).drum(S.walnut, s, 0.2, 0.46, 0.98, 0.075, 14);
  p.block(-0.93, 0.93, -0.26, 0.27);
}
function urn(b: Builder, x: number, z: number, seed: number) {
  const p = new Piece(b, x, Y, z);
  p.box(S.urn, -0.27, 0.27, 0, 0.12, -0.27, 0.27).box(S.urn, -0.2, 0.2, 0.12, 0.5, -0.2, 0.2).box(S.urn, -0.25, 0.25, 0.5, 0.56, -0.25, 0.25);
  plant(new Piece(b, x, Y + 0.5, z), S.leaf, S.urn, S.soil, 0.85, 0.3, 0.5, seed);
  p.block(-0.28, 0.28, -0.28, 0.28);
}

export function* atrium(b: Builder) {
  const { w, e, n, s, lift, back, flat, eave, ridge } = A;
  b.enter("atrium", [w, e, Y, eave, n, s], [X, Y + 1.5, 473.4]);
  // The floor runs through the walls as far as the market.
  b.floor(S.marl, w - THICK, e + THICK, n, s + THICK, Y);
  // Orange tiles, scattered as in the photographs. Their places are a GUESS.
  for (const [x, z, long] of [[499.3, 468.2, 0.91], [503.4, 467.6, 0.91], [505.5, 469.4, 0.91], [500.9, 470.4, 1.3], [504.1, 471.7, 0.91], [499, 472.6, 0.91], [502.1, 473.1, 1.3], [505.9, 474, 0.91], [500.2, 475.3, 0.91], [503.5, 475.9, 1.3], [498.9, 477.4, 0.91], [502, 478.1, 0.91], [505.4, 478.5, 0.91], [500.6, 479.5, 0.91]])
    b.box(S.inlay, x - long / 2, x + long / 2, Y, Y + 0.003, z - 0.11, z + 0.11, { skip: "d" });

  const mid = bays.map(([p, q]) => (p + q) / 2);
  for (const [x, face] of [[w, 1], [e, -1]] as const) {
    const wall = new Face(b, "x", x, face);
    side(b, wall, n, s, flat, {
      ways: [portal(middle)],
      arches: mid.map((z) => arch(z)),
      uppers: mid.map((z) => ({ at: z, w: 2, low: 7.15, high: 8.55 })),
      foot: [[n, middle - 1.66], [middle + 1.66, s]],
    });
    // Above the core roof the walls carry on under the raised roof.
    wall.wall(S.panel, lift, back, flat, eave);
    for (let k = 0; k <= 15; k++) {
      const z = lift + 0.15 + (k * (back - lift - 0.3)) / 15;
      if (k % 2 === 0) wall.box(S.timber, z - 0.045, z + 0.045, flat, 11.6, 0, 0.045);
      // Fins that hide the light beside the roof. The light itself is a GUESS.
      wall.box(S.timber, z - 0.03, z + 0.03, 12 + 0.25 * (k % 2), eave, 0, 0.75);
    }
    wall.box(S.sky, lift + 0.05, back - 0.05, 12.5, eave - 0.02, 0, 0.02);
    b.lamp(S.sky, wall.point((lift + back) / 2, 12.9, 0.85), face > 0 ? [0, 0, -9] : [0, 0, 9], [0, 1.6, 0], 7, [0.92, 0.96, 1], false);
    branches(b, wall, mid[0], 2.7);
    branches(b, wall, mid[2], 2.7);
    bench(b, x + face * 0.36, mid[2], face > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const [i, z] of [470.75, 475.95].entries()) urn(b, x + face * 0.42, z, i + face * 5);
    // Track lamps on arms.
    for (const z of [469.8, 472, 475, 478.6]) {
      tube(b, S.steel, [wall.point(z, 0.72, 0.05), wall.point(z, 1.15, 0.95)], 0.028, 6);
      for (const t of [0.45, 0.7, 0.95]) {
        const at = wall.point(z, 0.72 + 0.43 * t - 0.07, 0.05 + 0.9 * t);
        new Piece(b, at[0], at[1], at[2]).drum(S.steel, 0, 0, -0.03, 0.05, 0.055, 12).drum(S.bulb, 0, 0, -0.035, -0.03, 0.045, 12);
      }
      b.lamp(S.bulb, wall.point(z, 1.0, 0.85), [0.3, 0, 0], [0, 0, 0.3], 1.5, [1, 0.88, 0.68], false);
    }
  }
  yield;
  // North end: solid above the way in, with the bulge of the bridge beyond the glass left out.
  const north = new Face(b, "z", n, 1);
  side(b, north, w, e, flat, { ways: [{ at: 502.625, w: 5.25, low: Y, high: Y + 2.75 }], arches: southWays.map((x) => arch(x)), uppers: southWays.map((x) => ({ at: x, w: 2, low: 7.15, high: 8.55 })), foot: [[w, 499.8], [505.45, e]] });
  b.ceiling(S.panel, w, e, n, lift, flat);
  const gable = (z: number, face: 1 | -1, holes: readonly Gap[]) => {
    const f = new Face(b, "z", z, face);
    f.wall(S.panel, w, e, flat, eave, holes);
    // The triangle under the roof, facing the room.
    b.panel(S.panel, [0, 0, z], [face, 0, 0], [0, 1, 0], [[face * w, eave], [face * e, eave], [face * X, ridge]], [], { stop: "wall" });
    return f;
  };
  gable(lift, 1, []);
  // South end. The plan ends this room 2 m short of the raised roof, so a ledge at the core roof makes up the difference.
  const south = new Face(b, "z", s, -1);
  side(b, south, w, e, 11, { ways: southWays.map((x) => portal(x)), arches: southWays.map((x) => arch(x)), uppers: southWays.map((x) => ({ at: x, w: 1.9, low: 7.15, high: 8.55 })), foot: [[w, 498.65], [X - 0.54, X + 0.54], [506.35, e]] });
  b.floor(S.panel, w, e, s, back, 11);
  const { at, w: wide, sill, head } = clerestory;
  const lights = at.map((x): Gap => ({ at: x, w: wide, low: sill, high: head }));
  const end = gable(back, -1, lights);
  for (const gap of lights) {
    const cuts = [-1, 0, 1].map((k) => gap.at + (k * wide) / 4);
    end.frame(S.timberLevel, gap, 0.1, 0.05, 0.3).bars(S.iron, gap, cuts, [sill + 0.7], -0.15, 0.06).sheet(S.glass, gap, -0.15, "glass");
    b.shapes.box("wall", gap.at - wide / 2, gap.at + wide / 2, sill, head, back, back + 0.2);
  }
  // The roof: two slopes.
  const run = X - w, long = Math.hypot(run, ridge - eave), v = [run / long, (ridge - eave) / long] as const;
  b.panel(S.panel, [w, eave, 0], [0, 0, -1], [v[0], v[1], 0], [[-back, 0], [-lift, 0], [-lift, long], [-back, long]], [], { stop: "lid", density: 4 });
  b.panel(S.panel, [e, eave, 0], [0, 0, 1], [-v[0], v[1], 0], [[lift, 0], [back, 0], [back, long], [lift, long]], [], { stop: "lid", density: 4 });
  b.box(S.timberLevel, X - 0.1, X + 0.1, ridge - 0.22, ridge - 0.02, lift, back);
  yield;
  for (const [x, z, y, high] of [[499.9, 471.6, 4, 2.1], [501.4, 474.2, 6.6, 2.6], [500.2, 477.3, 3.2, 1.7], [504.9, 472.4, 5.4, 2.1], [503.4, 475.2, 3.6, 1.7], [505, 477.9, 6.2, 2.1], [502.4, 478.6, 4.6, 1.9]]) lantern(b, S.lilac, x, y, z, high, eave + 0.6);

  // Names over the ways in, as the photographs of 2010 to 2013 show them.
  const west = new Face(b, "x", w, 1), east = new Face(b, "x", e, -1);
  sign(b, east, middle - 1.75, ["LATIN COMIDA", "ITALIAN CIBO"]);
  sign(b, east, middle + 1.75, ["WHOLESOME FIELD", "SUSHI"]);
  sign(b, west, middle + 1.75, ["BLACK COATS"]);
  sign(b, west, middle - 1.75, ["DESSERTS"]);
  sign(b, south, X + 0.62, ["SMOKE N’ GRILL", "KOSHER"]);
  sign(b, south, X - 0.62, ["ASIAN SHI PIN", "PERSIAN GHAZAL"]);
  // Curved boards with the day's menus beside each way in.
  for (const [x, z] of [[498.75, 470.05], [506.25, 470.05], [502.5, 479.95]]) {
    const p = new Piece(b, x, Y, z);
    p.box(S.navy as Skin, -0.24, 0.24, 0.03, 1.75, -0.05, 0.05).box(S.base, -0.28, 0.28, 0, 0.03, -0.16, 0.16).block(-0.28, 0.28, -0.16, 0.16);
    for (const f of [-1, 1] as const) plate(b, "z", z + f * 0.05, f, x, Y + 1.58, ["Welcome"], 0.44, 0.16, { back: "#27303c" }, 200);
    for (const f of [-1, 1] as const) p.box(S.white, -0.17, 0.17, 0.95, 1.4, f > 0 ? 0.05 : -0.056, f > 0 ? 0.056 : -0.05);
  }
}
