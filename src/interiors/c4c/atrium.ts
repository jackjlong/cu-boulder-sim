import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { galleries, grilles, menuBoard, sign, track, urn } from "./detail.ts";
import { Face, type Gap } from "./face.ts";
import { lantern } from "./lobby.ts";
import { ATRIUM as A, bays, clerestory, S, THICK, X, Y } from "./plan.ts";

// The upper walls and the roof follow photograph C4C_Atrium_7592, taken from the upper north end toward the south gable.
// Their trim is loose, so the light picture keeps its layout.

/** Heads of the ways into the market, and the arched windows of the floor above. Both scaled from photograph C4C_Atrium_2929. */
export const portal = (at: number, w = 3): Gap => ({ at, w, low: Y, high: 0.45 });
const arch = (at: number, w = 2.8): Gap => ({ at, w, low: 2.5, high: 5.35, round: true });
export const southWays = [X - 2.2, X + 2.2] as const;
export const middle = (bays[1][0] + bays[1][1]) / 2;

/** A flat loose polygon in a wall's own measures, turned so that its front looks along `s`, up and out. */
function slab(b: Builder, wall: Face, skin: Skin, corners: readonly P3[], [ns, ny, nd]: P3, into: "loose" | "glass" = "loose") {
  const ring = corners.map(([s, y, d]) => wall.point(s, y, d));
  const [p, q, r] = ring, [u, v] = [q, r].map((c) => c.map((n, i) => n - p[i]));
  const front = wall.axis === "z" ? [ns, ny, nd * wall.face] : [nd * wall.face, ny, ns];
  const dot = (u[1] * v[2] - u[2] * v[1]) * front[0] + (u[2] * v[0] - u[0] * v[2]) * front[1] + (u[0] * v[1] - u[1] * v[0]) * front[2];
  b.face(skin, dot > 0 ? ring : ring.reverse(), into);
}

/** The bowed window high on the east wall: timber head and foot, a white apron and curved glass.
 * The photograph shows its place and parts. Its width and how far it stands out are estimates. */
function bow(b: Builder, wall: Face, { at, low, high }: Gap) {
  const steps = 8, foot = 5.85;
  const spot = (i: number, more = 0) => {
    const a = (i / steps) * Math.PI;
    return [at - Math.cos(a) * (1.2 + more), Math.sin(a) * (0.6 + more)] as const;
  };
  for (let i = 0; i < steps; i++) {
    const mid = ((i + 0.5) / steps) * Math.PI, out: P3 = [-Math.cos(mid), 0, Math.sin(mid)];
    const band = (skin: Skin, y0: number, y1: number, more = 0, into: "loose" | "glass" = "loose") => {
      const [[s0, d0], [s1, d1]] = [spot(i, more), spot(i + 1, more)];
      slab(b, wall, skin, [[s0, y0, d0], [s1, y0, d1], [s1, y1, d1], [s0, y1, d0]], out, into);
    };
    // The underside closes the bow, and the lip of the head and sill shows from the floor.
    const under = (y: number, more: number) => {
      const [[s0, d0], [s1, d1]] = [spot(i, more), spot(i + 1, more)];
      slab(b, wall, S.timberLevel, ([[s0, y, 0], [s1, y, 0], [s1, y, d1], [s0, y, d0]] satisfies P3[]).filter(([, , d], k) => k < 2 || d > 1e-6), [0, -1, 0]);
    };
    band(S.timberLevel, foot, foot + 0.2, 0.06);
    under(foot, 0.06);
    band(S.panel, foot + 0.2, low - 0.1);
    band(S.timberLevel, low - 0.1, low, 0.03);
    band(S.glass, low, high, 0, "glass");
    band(S.timberLevel, high, high + 0.24, 0.09);
    under(high, 0.09);
  }
  for (const i of [2, 4, 6]) {
    const [s, d] = spot(i);
    wall.box(S.bronze, s - 0.03, s + 0.03, low, high, d - 0.05, d + 0.01);
  }
}

/** A timber shelf that slopes from the rail up to the foot of the square windows, with a rib at each batten. */
function slopedSill(b: Builder, wall: Face, from: number, to: number) {
  const [y0, y1, d0, d1] = [6.73, 7.02, 0.35, 0.05];
  wall.box(S.timberLevel, from, to, 6.45, y0, 0.12, d0);
  slab(b, wall, S.timberLevel, [[from, y0, d0], [to, y0, d0], [to, y1, d1], [from, y1, d1]], [0, 1, 1]);
  const count = Math.round((to - from) / 0.72), up = 0.03;
  for (let i = 1; i < count; i++) {
    const s = from + ((to - from) * i) / count, [a, c] = [s - 0.035, s + 0.035];
    slab(b, wall, S.timber, [[a, y0 + up, d0], [c, y0 + up, d0], [c, y1 + up, d1], [a, y1 + up, d1]], [0, 1, 1]);
    slab(b, wall, S.timber, [[a, y0, d0], [c, y0, d0], [c, y0 + up, d0], [a, y0 + up, d0]], [0, 0, 1]);
    for (const [e, way] of [[a, -1], [c, 1]]) slab(b, wall, S.timber, [[e, y0, d0], [e, y0 + up, d0], [e, y1 + up, d1], [e, y1, d1]], [way, 0, 0]);
  }
}

/** Broad boards that stand out from the wall under the roof, one at each batten, and end along its slope. */
function fins(b: Builder, wall: Face, places: readonly number[], pitch: number) {
  const low = 11, out = 0.65, h = 0.03;
  for (const s of places) {
    wall.box(S.timber, s - 0.045, s + 0.045, A.flat, low, 0, 0.045);
    const tip = A.eave + out * pitch;
    for (const way of [-1, 1]) slab(b, wall, S.timber, [[s + way * h, low, 0], [s + way * h, low, out], [s + way * h, tip, out], [s + way * h, A.eave, 0]], [way, 0, 0]);
    slab(b, wall, S.timberLevel, [[s - h, low, 0], [s + h, low, 0], [s + h, low, out], [s - h, low, out]], [0, -1, 0]);
    slab(b, wall, S.timberLevel, [[s - h, low, out], [s + h, low, out], [s + h, tip, out], [s - h, tip, out]], [0, 0, 1]);
  }
}

/** The lights in the south gable. Their heads climb with the roof, and each stands in a deep white recess behind the battens.
 * In the building they reach the roof. Here they stay inside the opening that is cut through the outside model. */
function gableLights(b: Builder, wall: Face, pitch: number) {
  const { at, w: wide, sill, head } = clerestory, deep = 0.28, pane = -0.15;
  const near = Math.min(...at.map((x) => Math.abs(x - X))) - wide / 2;
  const top = (x: number) => head - (Math.abs(x - X) - near) * pitch;
  const post = (x: number, half = 0.045) => wall.box(S.timber, x - half, x + half, 11, top(x), 0, 0.06);
  post(X, 0.07);
  for (const x of at) {
    const way = Math.sign(x - X), inner = x - (way * wide) / 2, outer = x + (way * wide) / 2;
    // White wall over the slope, dark on the outside, and the white lining of the recess.
    const over: [number, number][] = [[outer, top(outer)], [inner, head], [outer, head]];
    slab(b, wall, S.panel, over.map(([s, y]): P3 => [s, y, 0]), [0, 0, 1]);
    slab(b, wall, S.iron, over.map(([s, y]): P3 => [s, y, -deep]), [0, 0, -1]);
    slab(b, wall, S.panel, [[outer, top(outer), 0], [inner, head, 0], [inner, head, -deep], [outer, top(outer), -deep]], [0, -1, 0]);
    slab(b, wall, S.panel, [[outer, sill, 0], [inner, sill, 0], [inner, sill, -deep], [outer, sill, -deep]], [0, 1, 0]);
    for (const [s, n] of [[outer, -way], [inner, way]]) slab(b, wall, S.panel, [[s, sill, 0], [s, top(s), 0], [s, top(s), -deep], [s, sill, -deep]], [n, 0, 0]);
    slab(b, wall, S.glass, [[outer, sill, pane], [inner, sill, pane], [inner, head, pane], [outer, top(outer), pane]], [0, 0, 1], "glass");
    for (let i = 0; i <= 4; i++) {
      const s = outer + ((inner - outer) * i) / 4;
      post(s);
      if (i > 0 && i < 4) wall.box(S.panel, s - 0.05, s + 0.05, sill, top(s), -deep + 0.01, 0);
      if (i === 4) continue;
      // The black frame of one light, with a low bar.
      const [p, q] = [s, s + (inner - outer) / 4].map((e, k) => e + (k ? way : -way) * (i + k > 0 && i + k < 4 ? 0.05 : 0));
      const [s0, s1] = [Math.min(p, q), Math.max(p, q)];
      wall.box(S.iron, s0, s1, sill, sill + 0.05, pane - 0.03, pane + 0.03).box(S.iron, s0, s1, sill + 0.32, sill + 0.36, pane - 0.03, pane + 0.03);
      for (const e of [s0, s1 - 0.04]) wall.box(S.iron, e, e + 0.04, sill, Math.min(top(e), top(e + 0.04)), pane - 0.03, pane + 0.03);
      slab(b, wall, S.iron, [[s0, top(s0) - 0.05, pane + 0.03], [s1, top(s1) - 0.05, pane + 0.03], [s1, top(s1), pane + 0.03], [s0, top(s0), pane + 0.03]], [0, 0, 1]);
    }
  }
  // A timber rake runs over the heads from each side wall to the post in the middle.
  for (const end of [A.w, A.e]) {
    const [y0, y1] = [top(end), top(X)], tall = 0.13, out = 0.08;
    slab(b, wall, S.timberLevel, [[end, y0, out], [X, y1, out], [X, y1 + tall, out], [end, y0 + tall, out]], [0, 0, 1]);
    slab(b, wall, S.timberLevel, [[end, y0, 0], [X, y1, 0], [X, y1, out], [end, y0, out]], [0, -1, 0]);
    slab(b, wall, S.timberLevel, [[end, y0 + tall, 0], [X, y1 + tall, 0], [X, y1 + tall, out], [end, y0 + tall, out]], [0, 1, 0]);
  }
}

/** A wall of the atrium: white panels between battens, timber foot, arched windows, and square ones a floor higher. */
function side(b: Builder, wall: Face, from: number, to: number, high: number, { ways, arches, uppers, foot = [], bowed }: { ways: readonly Gap[]; arches: readonly Gap[]; uppers: readonly Gap[]; foot?: readonly (readonly [number, number])[]; bowed?: number }) {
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
  galleries(b, wall, from, to);
  for (const gap of arches) {
    wall.frame(S.timber, gap, 0.2, 0.07, 0.25).bars(S.bronze, gap, [-0.7, 0, 0.7].map((d) => gap.at + d), [], -0.12, 0.07);
    wall.frame(S.bronze, gap, 0, -0.08, 0.2, { inset: 0.07 }).sheet(S.glass, gap, -0.2, "glass");
  }
  for (const gap of uppers) {
    if (gap.at === bowed) {
      bow(b, wall, gap);
      continue;
    }
    wall.frame(S.timber, gap, 0.12, 0.06, 0.25).bars(S.bronze, gap, [gap.at], [], -0.12, 0.07);
    wall.frame(S.bronze, gap, 0, -0.08, 0.2, { inset: 0.06 }).sheet(S.glass, gap, -0.2, "glass");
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

function bench(b: Builder, x: number, z: number, yaw: number) {
  const p = new Piece(b, x, Y, z, yaw);
  p.box(S.walnut, -0.85, 0.85, 0.4, 0.46, -0.24, 0.24).box(S.walnut, -0.85, 0.85, 0.46, 0.92, 0.18, 0.25).box(S.walnut, -0.5, 0.5, 0.92, 1.0, 0.18, 0.25);
  for (const s of [-0.85, 0.85]) p.box(S.walnut, s - 0.08, s + 0.08, 0, 0.4, -0.22, 0.24).drum(S.walnut, s, -0.12, 0.46, 0.68, 0.085, 14).drum(S.walnut, s, 0.2, 0.46, 0.98, 0.075, 14);
  p.block(-0.93, 0.93, -0.26, 0.27);
}
export function* atrium(b: Builder) {
  const { w, e, n, s, lift, back, flat, eave, ridge } = A;
  b.enter("atrium", [w, e, Y, eave, n, s], [X, Y + 1.5, 473.4]);
  // The floor runs through the walls as far as the market.
  b.floor(S.marl, w - THICK, e + THICK, n, s + THICK, Y);
  // Orange tiles, scattered as in the photographs. Their places are a GUESS.
  for (const [x, z, long] of [[499.3, 468.2, 0.91], [503.4, 467.6, 0.91], [505.5, 469.4, 0.91], [500.9, 470.4, 1.3], [504.1, 471.7, 0.91], [499, 472.6, 0.91], [502.1, 473.1, 1.3], [505.9, 474, 0.91], [500.2, 475.3, 0.91], [503.5, 475.9, 1.3], [498.9, 477.4, 0.91], [502, 478.1, 0.91], [505.4, 478.5, 0.91], [500.6, 479.5, 0.91]])
    b.box(S.inlay, x - long / 2, x + long / 2, Y, Y + 0.003, z - 0.11, z + 0.11, { skip: "d" });

  // How steeply the roof climbs.
  const pitch = (ridge - eave) / (X - w);
  const mid = bays.map(([p, q]) => (p + q) / 2);
  for (const [x, face] of [[w, 1], [e, -1]] as const) {
    const wall = new Face(b, "x", x, face);
    side(b, wall, n, s, flat, {
      ways: [portal(middle)],
      arches: mid.map((z) => arch(z)),
      uppers: mid.map((z) => ({ at: z, w: 2, low: 7.15, high: 8.55 })),
      foot: [[n, middle - 1.66], [middle + 1.66, s]],
      // The photograph shows the bow on the east wall only.
      bowed: face < 0 ? mid[2] : undefined,
    });
    for (const z of mid) grilles(b, wall, n, (s - n) / Math.round((s - n) / 0.72), z);
    // Above the core roof the walls carry on under the raised roof.
    wall.wall(S.panel, lift, back, flat, eave);
    // Fins that hide the light beside the roof, in line with the battens below. The light itself is a GUESS.
    const step = (s - n) / Math.round((s - n) / 0.72);
    fins(b, wall, Array.from({ length: Math.floor((back - n) / step) + 1 }, (_, k) => n + k * step).filter((z) => z > lift + 0.1 && z < back - 0.1), pitch);
    wall.box(S.sky, lift + 0.05, back - 0.05, 12.5, eave - 0.02, 0, 0.02);
    b.lamp(S.sky, wall.point((lift + back) / 2, 12.9, 0.85), face > 0 ? [0, 0, -9] : [0, 0, 9], [0, 1.6, 0], 7, [0.92, 0.96, 1], false);
    branches(b, wall, mid[0], 2.7);
    branches(b, wall, mid[2], 2.7);
    bench(b, x + face * 0.36, mid[2], face > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (const [i, z] of [470.75, 475.95].entries()) urn(b, x + face * 0.42, z, i + face * 5);
    // Track lamps on arms.
    for (const z of [469.8, 472, 475, 478.6]) {
      track(b, wall, z);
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
  slopedSill(b, south, w, e);
  b.floor(S.panel, w, e, s, back, 11);
  const { at, w: wide, sill, head } = clerestory;
  const lights = at.map((x): Gap => ({ at: x, w: wide, low: sill, high: head }));
  const end = gable(back, -1, lights);
  gableLights(b, end, pitch);
  for (const gap of lights) b.shapes.box("wall", gap.at - wide / 2, gap.at + wide / 2, sill, head, back, back + 0.2);
  // The roof: two plain white slopes, with no beam at the ridge.
  const run = X - w, long = Math.hypot(run, ridge - eave), v = [run / long, (ridge - eave) / long] as const;
  b.panel(S.panel, [w, eave, 0], [0, 0, -1], [v[0], v[1], 0], [[-back, 0], [-lift, 0], [-lift, long], [-back, long]], [], { stop: "lid", density: 4 });
  b.panel(S.panel, [e, eave, 0], [0, 0, 1], [-v[0], v[1], 0], [[lift, 0], [back, 0], [back, long], [lift, long]], [], { stop: "lid", density: 4 });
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
  // Boards with the day's menus beside each way in.
  for (const [x, z] of [[498.75, 470.05], [506.25, 470.05], [502.5, 479.95]]) menuBoard(b, x, z);
}
