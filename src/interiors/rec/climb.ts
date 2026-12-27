import { IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from "three";
import type { Builder, Flat } from "../build.ts";
import type { P3 } from "../collider.ts";
import { beam, Piece, plant, sofa, strip, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { S } from "../../leeds/interior/plan.ts";
import { framed, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { arcSeat, bars, beside, hangingSign, pouf, ribbon, shelf, treadmill, window } from "./fittings.ts";
import { spot } from "./lobby.ts";
import { at, CLIFF, CLIMB, curve, F, L1, L3, LOUNGE, R, SPINE } from "./plan.ts";

// North of the lobby: the passage, a lounge, and the climbing hall behind its railing.

/** The passage. Survey and scan give its place between the front range and the halls; the photo looks straight up it. */
export function passage(b: Builder) {
  const { w, e, n, s, top } = SPINE;
  b.enter("passage", [w, e, F, top, n, s], [(w + e) / 2, F + 1.6, (n + s) / 2]);
  b.floor(R.plank, w, e, n, s, F);
  b.ceiling(R.tile, w, e, n, s, top);
  b.wall(R.white, "x", w, 1, n, s, F, top);
  b.wall(R.white, "x", e, -1, n, s, F, top);
  // Offices behind glass on the right (photo). What is in them is not known, so the panes are frosted.
  b.box(S.brightPane, e - 0.02, e, F + 0.1, F + 2.4, -146.6, -138.2);
  for (let z = -146.6; z < -138; z += 2.1) b.box(S.frameBlack, e - 0.07, e, F, F + 2.45, z - 0.03, z + 0.03);
  b.box(S.frameBlack, e - 0.07, e, F + 2.4, F + 2.46, -146.6, -138.2);
  for (const [z, i] of [[-139, 0], [-142.4, 2], [-145.8, 3]] as const) framed(b, "x", w, 1, z, F + 1.65, 1.5, 1, i, S.frameBlack);
  skirting(b, "x", w, 1, n, s, F);
  for (let z = -136.6; z > n; z -= 2.4) spot(b, (w + e) / 2, top, z, 2);
}

/** The lounge at the railing. The photo gives its seats, columns, wood wall and view; its outline here is a guess inside the survey. */
export function lounge(b: Builder) {
  const { w, e, n, s, top } = LOUNGE;
  b.enter("lounge", [w, e, F, top, n, s], [116.5, F + 1.6, -168]);
  const rug = (cx: number, cz: number, r: number): Flat[] => Array.from({ length: 36 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 18), cz + r * Math.sin((i * Math.PI) / 18)]);
  const spots = [[119.8, -172.6], [119.8, -159.6]] as const;
  const flat = (line: readonly Flat[]) => line.map(([x, z]): Flat => [x, -z]);
  b.panel(R.plank, [0, F, 0], [1, 0, 0], [0, 0, -1], flat([[w, s], [e, s], [e, n], [w, n]]), spots.map(([x, z]) => flat(rug(x, z, 3.3))), { stop: "floor" });
  for (const [x, z] of spots) b.panel(R.blond, [0, F, 0], [1, 0, 0], [0, 0, -1], flat(rug(x, z, 3.3)), [], { stop: "floor" });
  b.ceiling(R.tile, w, e, n, s, top);
  b.wall(R.white, "z", s, -1, w, e, F, top, [[SPINE.w, SPINE.e, F, SPINE.top]]);
  b.wall(R.white, "x", w, 1, n, s, F, top);
  b.wall(R.mustard, "x", e, -1, n, s, F, top);
  b.wall(R.white, "z", n, 1, w, e, F, top, [[CLIMB.w, CLIMB.e, F, F + 3.1]]);
  // East side: wood closets, then a glazed screen toward the gymnasiums, which are not built.
  b.box(R.panel, e - 0.12, e, F + 0.1, F + 3, -166.8, -153);
  b.box(S.brightPane, e - 0.03, e, F + 0.5, F + 3, -183.4, -168.4);
  for (let z = -183.4; z < -168.3; z += 2.5) b.box(S.frameBlack, e - 0.1, e, F + 0.4, F + 3.05, z - 0.04, z + 0.04);
  for (const y of [0.45, 1.9, 3.02]) b.box(S.frameBlack, e - 0.1, e, F + y - 0.03, F + y + 0.03, -183.4, -168.4);
  b.box(R.panel, e - 0.4, e, F, F + 0.42, -183.4, -168.4, { stop: "block" });
  plate(b, "x", e - 0.12, -1, -159.9, F + 2.3, ["UPPER GYM  ·  RUNNING TRACK  ·  TURF"], 3.4, 0.3, { back: "#2b2a2b" });
  shutDoor(b, "x", w, 1, -156, F, "OUTDOOR PURSUITS", { skin: R.ply, lite: true });
  shutDoor(b, "x", w, 1, -170, F, "CYCLE STUDIO", { skin: R.ply, lite: "narrow" });
  framed(b, "x", w, 1, -163, F + 1.7, 2.8, 1.5, 2, S.frameBlack);
  skirting(b, "x", w, 1, n, s, F);
  for (const x of [112.3, 123.2]) for (const z of [-154.6, -166, -177.4]) new Piece(b, x, F, z).drum(R.band, 0, 0, 0, top - F, 0.24, 28).block(-0.24, 0.24, -0.24, 0.24);
  for (const [x, z] of spots) {
    for (const yaw of [0.35, 1.95, 3.6]) arcSeat(new Piece(b, x, F, z, yaw), 1.75, 1.05);
    pouf(new Piece(b, x - 0.5, F, z + 0.35));
    pouf(new Piece(b, x + 0.55, F, z - 0.3), 0.36);
  }
  plant(new Piece(b, 123.4, F, -150.4), S.leaf, S.pot, S.soil, 1.7, 0.5, 0.52, 9);
  new Piece(b, 123.4, F, -150.4).block(-0.26, 0.26, -0.26, 0.26);
  hangingSign(b, 113.8, -151.4, top, ["▲ LOBBY   ▲ MAIN ENTRANCE", "► UPPER GYM   ► RUNNING TRACK"], ["▲ CLIMBING GYM", "◄ OUTDOOR PURSUITS   ► UPPER GYM"]);
  for (let x = 112.6; x < e; x += 2.65) for (let z = -183.2; z < s; z += 2.75) spot(b, x, top, z, 1.75);
  // The edge over the climbing hall. The walk ends here, as it does for a visitor without a climbing pass.
  bars(b, [[CLIMB.w, F, n + 0.12], [CLIMB.e, F, n + 0.12]]);
  plate(b, "x", w, 1, -181.4, F + 2, ["CLIMBING GYM"], 2.4, 0.42, { back: "#2b2a2b", ink: "#e6c77f" });
  // Tan benches face the rock and a row of machines stands by the glass (photo). Their numbers are guesses.
  for (const x of [118.4, 121.2]) sofa(new Piece(b, x, F, -182.7), R.tan, S.steel, 2);
  for (let i = 0; i < 4; i++) treadmill(new Piece(b, 122.6, F, -180.8 + i * 1.25, -Math.PI / 2));
}

const holdShape = new IcosahedronGeometry(1, 0);
const colors: Skin[] = [R.holdRed, R.holdYellow, R.holdGreen, R.holdBlue, R.holdOrange, R.holdPurple, R.holdRed, R.holdGreen];
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A cast climbing face through rows of points, broken into flat plates, with bolted holds. `out` tells which way is open. */
function rock(b: Builder, rows: readonly (readonly P3[])[], out: (p: Vector3) => Vector3, seed: number, skins: readonly Skin[] = [R.rockA, R.rockB, R.rockC], perMetre = 1.5) {
  const random = dice(seed);
  const v = (p: P3) => new Vector3(...p);
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < rows[i].length; j++) {
      const [a, c, d, e] = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]];
      const tone = skins[Math.floor(random() * random() * 0.999 * skins.length)];
      for (const corner of random() < 0.5 ? [[a, c, d], [a, d, e]] : [[a, c, e], [c, d, e]]) {
        let [p, q, r] = corner.map(v);
        const normal = q.clone().sub(p).cross(r.clone().sub(p));
        const area = normal.length() / 2;
        if (area < 1e-4) continue;
        normal.normalize();
        if (normal.dot(out(p)) < 0) {
          [q, r] = [r, q];
          normal.negate();
        }
        // Each plate gets its own place in the light picture. Rock lit only by the light grid stays black where it fills the view.
        const u = q.clone().sub(p), wide = u.length();
        u.divideScalar(wide);
        const up = normal.clone().cross(u), side = r.clone().sub(p);
        b.panel(tone, p.toArray(), u.toArray(), up.toArray(), [[0, 0], [wide, 0], [side.dot(u), side.dot(up)]], [], { density: 3 });
        const count = Math.floor(area * perMetre + random());
        for (let k = 0; k < count; k++) {
          let [s, t] = [random(), random()];
          if (s + t > 1) [s, t] = [1 - s, 1 - t];
          const spotOn = p.clone().addScaledVector(q.clone().sub(p), 0.08 + s * 0.84).addScaledVector(r.clone().sub(p), 0.08 + t * 0.84);
          const size = 0.045 + 0.13 * random() ** 3;
          const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), random() * 6));
          b.add(colors[Math.floor(random() * colors.length)], holdShape, new Matrix4().compose(spotOn, turn, new Vector3(size * (1 + random()), size, size * 0.65)));
        }
      }
    }
}

/** A free-standing tower or boulder: outlines at several heights joined into one body. */
function boulder(b: Builder, x: number, z: number, levels: readonly (readonly [y: number, wide: number, deep: number, lean: number])[], sides: number, seed: number, skins?: readonly Skin[]) {
  const random = dice(seed);
  const knock = Array.from({ length: sides }, () => 0.86 + random() * 0.26);
  const rows = levels.map(([y, wide, deep, lean]) => {
    const ring = Array.from({ length: sides }, (_, i): P3 => {
      const a = (i / sides) * Math.PI * 2, r = knock[i] * (0.94 + random() * 0.12);
      return [x + lean + Math.cos(a) * wide * r, y, z + Math.sin(a) * deep * r];
    });
    return [...ring, ring[0]];
  });
  rock(b, rows, (p) => new Vector3(p.x - x, 0.1, p.z - z), seed, skins);
  const top = rows[rows.length - 1];
  const middle: P3 = [x, top[0][1] + 0.12, z];
  for (let i = 1; i < top.length; i++) b.face(R.rockA, [middle, top[i], top[i - 1]]);
}

/** The climbing hall, three storeys deep. Its box is the survey's and the scan's; the shape of the rock follows one photograph loosely. */
export function climbing(b: Builder) {
  const { w, e, n, s, top } = CLIMB;
  b.enter("climbing", [w, e, L1, top, n, s], [117, F, -196]);
  b.floor(R.mats, w, e, n, s, L1);
  b.ceiling(R.white, w, e, n, s, top);
  b.wall(R.concrete, "z", s, -1, w, e, L1, top, [[w, e, F, F + 3.1]]);
  b.wall(R.white, "x", e, -1, n, s, L1, top);
  const light = CLIFF.slice(1).flatMap((z) => [[-4, -1.6], [0.4, 2.8]].map(([low, high]) => window(b, { axis: "x", inner: w, outer: 110.9, middle: z, wide: 2.9, low, high })));
  b.wall(R.white, "x", w, 1, n, s, L1, top, light);
  b.wall(R.white, "z", n, 1, w, e, L1, top, [window(b, { axis: "z", inner: n, outer: -214.6, middle: 118.1, wide: 2.9, low: -3, high: -0.7 })]);

  // East side: the roped wall, 38 ft high, in leaning plates.
  const random = dice(77);
  const levels = [L1, -6.6, -5, -3.2, -1.5, 0.3, 2, L1 + 11.58];
  const stations = Array.from({ length: 14 }, (_, i) => s - 1 - i * ((s - n - 1.2) / 13));
  const prow = (z: number) => 0.55 + 0.75 * Math.max(0, Math.sin(z * 0.47)) ** 2;
  rock(b, levels.map((y, k) => [[e, y, s - 0.45] as P3, ...stations.map((z): P3 => [e - prow(z) * (0.7 + 0.16 * k) - random() * 0.28, y, z + (random() - 0.5) * 0.7])]), () => new Vector3(-1, 0, 0), 11);
  // North-east corner: the red rock (2014 report).
  rock(b, [L1, -6.2, -4.4, -2.5, -0.6, 1].map((y) => [[e - 0.7, -205.6], [e - 1.6, -209.4], [e - 2.6, -212], [119.8, n + 0.35]].map(([x, z]): P3 => [x - random() * 0.5, y, z + random() * 0.45])), () => new Vector3(-1, 0, 1), 23, [R.red, R.red, R.rockB], 0.9);
  // West side: a tall prow that shows from the lounge, then boulders no higher than 14 ft.
  boulder(b, 112.6, -191.2, [[L1, 1.5, 2.1, 0], [-6, 1.9, 2.3, 0.1], [-3.6, 2.2, 2.4, 0.2], [-1.2, 2.5, 2.3, 0.3], [1, 2.1, 2, 0.2], [3.2, 1.7, 1.7, 0]], 9, 31);
  boulder(b, 116.2, -207.6, [[L1, 1.7, 2, 0], [-6.6, 2.2, 2.4, 0.1], [-5, 2, 2.1, 0.2], [L1 + 4.05, 1.3, 1.5, 0.1]], 9, 47, [R.red, R.rockA, R.rockB]);
  // Ropes hang from a steel bar in front of the wall.
  tube(b, S.steel, [[e - 2.4, 3.5, s - 1.2], [e - 2.4, 3.5, n + 1]], 0.05, 8);
  for (let i = 0; i < 9; i++) {
    const z = s - 3.2 - i * 2.6;
    for (const d of [0, 0.16]) tube(b, R.rope, [[e - 2.4 + d * 0.3, 3.5, z + d], [e - 2.35 + d, L1 + 0.05, z + d * 1.6]], 0.0065, 5);
  }
  for (let z = s - 3.4; z > n; z -= 4.8) {
    beam(b, S.frameWhite, [w, top - 0.42, z], [e, top - 0.42, z], 0.16, 0.36);
    for (const x of [113.8, 118.4]) {
      strip(b, S.cool, x, top - 0.45, z - 2.2, 1.3, "x", 6.5, 0.5);
      b.box(S.frameWhite, x - 0.7, x + 0.7, top - 0.44, top - 0.34, z - 2.5, z - 1.9, { skip: "d" });
    }
  }
  // The upper balcony swings out over the south end (photo). Its line is a guess.
  const lip = curve([[w, s - 1.1], [113.4, s - 2.4], [116.4, s - 3.1], [119.2, s - 2.2], [e, s - 0.9]], 7);
  const wall = lip.map(([x]): Flat => [x, s]);
  ribbon(b, R.concrete, lip, L3 - 0.5, L3 + 0.1);
  shelf(b, R.white, lip, wall, L3 - 0.5, false);
  shelf(b, R.rubber, lip, wall, L3 + 0.05, true);
  bars(b, at(beside(lip, 0), L3 + 0.1));
  for (const x of [113, 117, 121]) spot(b, x, L3 - 0.5, s - 1.1, 2.4);
}
