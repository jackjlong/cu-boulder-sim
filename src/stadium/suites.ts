import type { Hole, Kit } from "./kit.ts";
import { centre, chords, lower, lowerR, reach, spotAt, suites, upWest, westBack, westEnd, westPaving, type P2, type P3 } from "./plan.ts";

/** Five floors of suites on the back of the west stand, against Balch. Roof from the scan, floors counted on the photographs. */
export function westSuites(kit: Kit) {
  const { north, south, face } = suites;
  const x = centre.x - face;
  const back = 268.4;
  const foot = -9.4;
  const [eave, ridge] = [9.8, 12.1];
  const n = 5;
  const high = (eave - 0.3 - foot) / n;
  const long = south - north;
  const bays = 9;
  const ends = 1.3;
  const zAt = (k: number) => north + ends + ((long - 2 * ends) * k) / bays;
  for (let i = 0; i <= n; i++) {
    const y = foot + i * high;
    // Pale slab edges, with the lowest three floors open behind a white counter.
    kit.box("precast", x - 1.55, (north + south) / 2, y - 0.42, y, 3.2, long - 2 * ends);
    if (i === n) break;
    const open = i < 3;
    const glass = open ? x - 2.9 : x - 0.5;
    kit.wall("clubglass", [glass, south - ends], [glass, north + ends], y, y + high - 0.42);
    if (open) {
      kit.box("white", x - 0.3, (north + south) / 2, y + 0.98, y + 1.06, 0.5, long - 2 * ends);
      kit.box("black", x - 0.12, (north + south) / 2, y + 0.05, y + 0.98, 0.05, long - 2 * ends);
    } else kit.bar("pale", [x - 0.46, y + 1.05, north + ends], [x - 0.46, y + 1.05, south - ends], 0.07);
    const m = bays * 4;
    for (let k = 0; k <= m; k++) {
      const z = north + ends + ((long - 2 * ends) * k) / m;
      kit.bar("pale", [glass + 0.05, y, z], [glass + 0.05, y + high - 0.42, z], 0.07, 0.07, 4, false);
      if (open && k % 2) kit.bar("pale", [x - 0.12, y, z], [x - 0.12, y + 1, z], 0.05, 0.05, 4, false);
    }
    // Side walls between the suites.
    if (open) for (let k = 1; k < bays; k++) kit.box("precast", x - 1.6, zAt(k), y, y + high - 0.42, 2.7, 0.14, 0, "tb");
  }
  for (let k = 0; k <= bays; k++) kit.box("precast", x - 0.12, Math.min(south - ends - 0.2, Math.max(north + ends + 0.2, zAt(k))), foot, eave - 0.3, 0.42, 0.42, 0, "b");
  // Stone ends and back.
  for (const [z, s] of [[south, 1], [north, -1]]) {
    const [a, b]: [P2, P2] = s > 0 ? [[back + 0.6, z], [x - 1.4, z]] : [[x - 1.4, z], [back + 0.6, z]];
    kit.wall("sandstone", a, b, -10, 10.3);
    const [c, d]: [P2, P2] = [b, [b[0], z - s * ends]];
    if (s > 0) kit.wall("sandstone", c, d, -10, 10.6);
    else kit.wall("sandstone", [x - 1.4, z + ends], [x - 1.4, z], -10, 10.6);
    // The gable above it, up to the roof.
    const g: P3[] = [[back + 0.6, 10.3, z], [x - 1.4, 10.3, z], [x - 1.4, 10.9, z], [274.1, 11.85, z]];
    if (s > 0) for (let i = 2; i < g.length; i++) kit.tri("sandstone", g[0], g[i - 1], g[i]);
    else for (let i = 2; i < g.length; i++) kit.tri("sandstone", g[i], g[i - 1], g[0]);
    // Steel frame of the balconies outside the stone.
    for (let i = 1; i <= n; i++) kit.box("precast", x - 0.7, z - s * 0.6, foot + i * high - 0.42, foot + i * high, 1.4, 1.3);
    kit.bar("precast", [x - 0.1, foot, z - s * 0.1], [x - 0.1, eave - 0.3, z - s * 0.1], 0.35);
  }
  kit.wall("sandstone", [back, north], [back, south], 0, 10);
  const over = 0;
  const pitchF = (ridge - eave) / (x - 274.1);
  const pitchB = (ridge - 10.2) / (274.1 - back);
  const [z0, z1] = [north - 0.05, south + 0.05];
  kit.roof([[x + over, eave - over * pitchF, z1], [x + over, eave - over * pitchF, z0], [274.1, ridge, z0], [274.1, ridge, z1]]);
  kit.roof([[back - 0.1, 10.2 - 0.1 * pitchB, z0], [back - 0.1, 10.2 - 0.1 * pitchB, z1], [274.1, ridge, z1], [274.1, ridge, z0]]);
  kit.ridge([274.1, ridge, z0], [274.1, ridge, z1]);
  // Lift tower behind the north end, cast in boards, with a low hipped cap.
  const lift = { x0: 260, x1: 265.6, z0: north - 0.4, bend: -108, z1: -106 };
  const [low, high2] = [13.8, 17.5];
  const slot = (s: number, y: number): Hole => ({ s, y0: y, y1: y + 1.3, w: 1, deep: 0.25, fill: "dark" });
  kit.wall("cast", [lift.x1, lift.z1], [lift.x1, lift.bend], -7.4, high2);
  kit.wall("cast", [lift.x1, lift.bend], [lift.x1, lift.z0], -7.4, [high2, low], [slot(1.7, 9.4)]);
  kit.wall("cast", [lift.x0, lift.z1], [lift.x1, lift.z1], -7.4, high2, [slot(2.8, 6.8)]);
  kit.wall("cast", [lift.x0, lift.bend], [lift.x0, lift.z1], -7.4, high2);
  kit.wall("cast", [lift.x0, lift.z0], [lift.x0, lift.bend], -7.4, [low, high2]);
  kit.wall("cast", [lift.x1, lift.z0], [lift.x0, lift.z0], -7.4, low);
  const cap = (x: number, y: number, z: number): P3 => [x, y + 0.2, z];
  kit.roof([cap(lift.x0, high2, lift.bend), cap(lift.x1, high2, lift.bend), cap(lift.x1, low, lift.z0), cap(lift.x0, low, lift.z0)], { mat: "deck" });
  kit.roof([cap(lift.x0, high2, lift.z1), cap(lift.x1, high2, lift.z1), cap(lift.x1, high2, lift.bend), cap(lift.x0, high2, lift.bend)], { mat: "deck" });
  // Link from the lift to the suites.
  kit.box("precast", 267, -109.4, 3.9, 7.9, 3.2, 5.4, 0, "b");
  backBuilding(kit);
}

/** Low stone building at the back of the north rows. */
function backBuilding(kit: Kit) {
  const { x0, x1, z0, z1 } = westBack;
  const window = (s: number): Hole => ({ s, y0: -4.2, y1: -2.2, w: 1.3, deep: 0.25, bars: [2, 2], sill: "precast" });
  const top = -0.6;
  const at = westPaving - 1.5;
  kit.wall("sandstone", [x1, z1], [x1, z0], at, top, [window(2.6), window(6), { s: 9.4, y0: -7.1, y1: -4.6, w: 1.9, deep: 0.3, bars: [2, 1] }]);
  kit.wall("sandstone", [x1, z0], [x0, z0], at, top, [window(3), window(8.4)]);
  kit.wall("sandstone", [x0, z0], [x0, z1], at, top, [window(3.5), window(7.6), window(11.8)]);
  kit.wall("sandstone", [x0, z1], [x1, z1], at, top);
  // Tile skirts round a flat roof.
  const o = 0.7, d = 2, y0 = top - 0.25, y1 = 0.65;
  const c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  const mid = [(x0 + x1) / 2, (z0 + z1) / 2];
  for (let i = 0; i < 4; i++) {
    const [p, q] = [c[i], c[(i + 1) % 4]];
    const out = ([x, z]: number[], by: number, y: number): P3 => [x + Math.sign(x - mid[0]) * by, y, z + Math.sign(z - mid[1]) * by];
    kit.roof([out(p, o, y0), out(q, o, y0), out(q, -d, y1), out(p, -d, y1)]);
    kit.wall("precast", [out(q, -d, 0)[0], out(q, -d, 0)[2]], [out(p, -d, 0)[0], out(p, -d, 0)[2]], top, y1);
  }
  kit.plate("deck", [[x0 + d, z0 + d], [x1 - d, z0 + d], [x1 - d, z1 - d], [x0 + d, z1 - d]], top + 0.05);
}

/** Two tall masts behind the west stand, with rows of lamps that face the field. Heights are from the scan and the
 * drone photograph of 2025, which shows more lamps on the southern one. */
export function masts(kit: Kit) {
  const lamps = (low: number, step: number, rows: number) => [...Array(rows).keys()].map((i) => low + step * i);
  for (const { x, z, foot, rows } of [
    { x: 257.5, z: -128.06, foot: -7.2, rows: lamps(30.4, 1, 5) },
    { x: 257.37, z: -23.58, foot: -7.3, rows: [...lamps(30.4, 1, 4), ...lamps(34.6, 1, 3), ...lamps(37.6, 1, 3)] },
  ]) {
    const top = rows.at(-1)! + 0.4;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [y0, y1] = [foot + ((top - foot) * i) / n, foot + ((top - foot) * (i + 1)) / n];
      kit.bar("steel", [x, y0, z], [x, y1, z], 0.92 - 0.1 * i, 0.92 - 0.1 * i, 10, false);
    }
    kit.box("precast", x, z, foot - 0.6, foot + 0.4, 1.7, 1.7, 0, "b");
    // Face the middle of the field.
    const [dx, dz] = [centre.x - x, -86 - z];
    const l = Math.hypot(dx, dz);
    const [fx, fz] = [dx / l, dz / l];
    for (const y of rows) {
      const p = (s: number, o: number, h: number): P3 => [x - fz * s + fx * o, h, z + fx * s + fz * o];
      kit.bar("steel", p(-2.7, 0.3, y - 0.35), p(2.7, 0.3, y - 0.35), 0.16);
      if (kit.far) kit.bar("lamp", p(-2.6, 0.6, y), p(2.6, 0.6, y), 0.6);
      else for (let k = 0; k < 6; k++) {
        const s = (k - 2.5) * 0.92;
        kit.bar("frame", p(s, 0.25, y + 0.12), p(s, 0.5, y + 0.06), 0.42, 0.42, 6);
        kit.bar("lamp", p(s, 0.5, y + 0.06), p(s, 0.95, y - 0.12), 0.7, 0.7, 8);
      }
    }
    // Ladder cage up the back.
    for (const s of [-0.22, 0.22]) kit.bar("steel", [x - fx * 0.6 - fz * s, foot + 2.4, z - fz * 0.6 + fx * s], [x - fx * 0.45 - fz * s, rows[0] - 1, z - fz * 0.45 + fx * s], 0.05);
  }
}

/** Paving between the west rows, Balch and the south-west gate. */
export function westPavingMesh(kit: Kit) {
  const y = westPaving;
  // At the north end the back of the rows lies further east than the edge by the suites.
  const back = chords(westEnd, upWest(suites.north), 3, 4).reverse().map((u) => spotAt(u, reach(u, lowerR(lower.rows) + 0.66))).filter(([x]) => x > 274.6);
  kit.plate("concrete", [[274.6, suites.north], ...back, [274.6, -168.4], [268, -168.8], [266.9, westBack.z0], [westBack.x1, westBack.z0], [westBack.x1, westBack.z1], [270.4, westBack.z1], [270.4, suites.north]], y);
  kit.plate("concrete", [[273.4, -45], [274.9, -31.9], [260, -28.8], [259, -39], [270.7, -40], [270.7, -55.6], [272.9, -55.4]], -7.6);
}
