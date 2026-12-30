import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bend, FULL, plain, refill } from "./bend.ts";
import { teeCuff } from "./fit.ts";
import { gaitPose } from "./gait.ts";
import { readPieces, type Level } from "./pieces.ts";
import { bone, BONES, matrices, mul, newPlaced, place, rest, spin, turn, type Pose, type Vec } from "./skeleton.ts";

const { pieces } = readPieces(readFileSync(new URL("./data/pieces.bin", import.meta.url)));
const level = (name: string, at = 0) => pieces.get(name)!.levels[at]!;
const placeOf = (b: number) => Array.from(rest.subarray(b * 3, b * 3 + 3)) as Vec;
const less = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const corner = (P: ArrayLike<number>, i: number): Vec => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
const clip = (speed: number) => Array.from({ length: 12 }, (_, i) => gaitPose(i / 12, speed));

function around(l: Level, joint: number, reach: number) {
  const c = placeOf(joint), faces: number[][] = [];
  for (let t = 0; t < l.index.length; t += 3) {
    const face = [...l.index.subarray(t, t + 3)];
    if (face.every((i) => Math.hypot(...less(corner(l.position, i), c)) < reach)) faces.push(face);
  }
  return faces;
}
/** Least fullness around a joint over a clip, as a share of the rest pose, and the stretch that 99 in 100 edges stay under. */
function worst(l: Level, joint: number, reach: number, poses: Pose[], full: boolean) {
  const faces = around(l, joint, reach);
  assert.ok(faces.length > 100, `only ${faces.length} faces`);
  const volume = (P: ArrayLike<number>, c: Vec) => faces.reduce((sum, [a, b, d]) => sum + plain.dot(less(corner(P, a), c), plain.cross(less(corner(P, b), c), less(corner(P, d), c))), 0);
  const whole = volume(l.position, placeOf(joint)), P = new Float32Array(l.position.length), m = new Float32Array(BONES * 12);
  let fullness = 9, stretch = 0;
  for (const pose of poses) {
    const placed = place(pose, newPlaced());
    matrices(placed, m);
    for (const i of new Set(faces.flat())) P.set(bend(l, i, m, full), i * 3);
    fullness = Math.min(fullness, volume(P, placed.at[joint]) / whole);
    const edges = faces.flatMap(([a, b, d]) => [[a, b], [b, d], [d, a]]).flatMap(([a, b]) => {
      const long = Math.hypot(...less(corner(l.position, a), corner(l.position, b)));
      return long > 0.003 ? [Math.hypot(...less(corner(P, a), corner(P, b))) / long] : [];
    }).sort((a, b) => a - b);
    stretch = Math.max(stretch, edges[Math.floor(edges.length * 0.99)]);
  }
  return { fullness, stretch };
}

test("a blend of two turns gets its share of lost length back", () => {
  const first = turn(1, 2, 0.5, 0.7), arm: Vec = [0.03, -0.02, 0.05];
  for (const angle of [0.3, 1.2, 2.4]) for (const w of [0.2, 0.5, 0.8]) {
    const second = mul(first, turn(0.4, 0.3, 1, angle));
    const rows = [0, 1, 2].map((r) => [0, 1, 2].map((k) => {
      const unit = [0, 1, 2].map((j) => +(j === k)) as Vec;
      return spin(first, unit)[r] * (1 - w) + spin(second, unit)[r] * w;
    }) as Vec);
    const flat = rows.map((row) => plain.dot(row, arm)) as Vec, more = refill(plain, rows[0], rows[1], rows[2], arm);
    assert.ok(Math.abs(Math.hypot(...flat.map((v, k) => v + more[k] / FULL)) - Math.hypot(...arm)) < 1e-6, `${angle} ${w}`);
  }
});

test("standing at rest moves nothing", () => {
  const m = new Float32Array(BONES * 12), l = level("m-hoodie");
  matrices(place({ pelvis: placeOf(bone.pelvis), turns: Array.from({ length: BONES }, () => [0, 0, 0, 1]) }), m);
  for (let i = 0; i < l.shade.length; i++) assert.ok(Math.hypot(...less(bend(l, i, m), corner(l.position, i))) < 1e-5);
});

test("elbows stay full in a walk and a run without overstretching", () => {
  // At 5 m/s the hoodie used to keep 77% of its elbow, and the bare arm less.
  for (const [name, reach, run] of [["m-hoodie", 0.12, 0.81], ["f-hoodie", 0.12, 0.81], ["m-jacket", 0.12, 0.81], ["f-sweater", 0.12, 0.81], ["you-jacket", 0.12, 0.81], ["m-arms", 0.1, 0.6]] as const) {
    const walk = worst(level(name), bone.foreR, reach, clip(1.4), true), fast = worst(level(name), bone.foreR, reach, clip(5), true);
    assert.ok(walk.fullness > 0.95 && walk.stretch < 1.45, `${name} walking: ${JSON.stringify(walk)}`);
    assert.ok(fast.fullness > run && fast.stretch < 2.75, `${name} running: ${JSON.stringify(fast)}`);
  }
});

test("shoulders keep their size and the armpit pulls less", () => {
  // Least share and most stretch at 5 m/s. Before: hoodie 82%, jackets 80 and 86%, tees 74 and 63%, with stretches up to 3.8.
  const limits = { "m-hoodie": [0.95, 2.35], "f-jacket": [0.95, 2.6], "you-jacket": [0.95, 2.35], "m-tee": [0.9, 3], "f-tee": [0.75, 3.8] } as const;
  for (const [name, [least, most]] of Object.entries(limits)) for (const joint of [bone.armL, bone.armR]) {
    const { fullness, stretch } = worst(level(name), joint, 0.11, clip(5), true);
    assert.ok(fullness > least && fullness < 1.12 && stretch < most, `${name}: ${fullness} ${stretch}`);
  }
});

test("bare arms move with the short sleeve they come out of", () => {
  const m = new Float32Array(BONES * 12);
  for (const build of ["m", "f"]) {
    const sleeve = level(build + "-tee"), skin = level(build + "-arms"), pairs: number[][] = [], slid: number[] = [];
    for (let i = 0; i < sleeve.shade.length; i++) {
      const p = corner(sleeve.position, i);
      let near = -1, gap = 0.03;
      for (let j = 0; j < skin.shade.length; j++) { const d = Math.hypot(...less(corner(skin.position, j), p)); if (d < gap) { gap = d; near = j; } }
      if (near >= 0) pairs.push([i, near, gap]);
    }
    assert.ok(pairs.length > 100);
    for (const pose of clip(5)) {
      matrices(place(pose), m);
      for (const [i, j, gap] of pairs) slid.push(Math.abs(Math.hypot(...less(bend(sleeve, i, m), bend(skin, j, m))) - gap));
    }
    slid.sort((a, b) => a - b);
    assert.ok(slid[Math.floor(slid.length * 0.95)] < 0.014, build);
  }
});

/** How many times a closed mesh goes round a point: 1 inside, 0 outside. */
function windings(P: Vec[], index: ArrayLike<number>, p: Vec) {
  let sum = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => less(P[index[t + k]], p)), [x, y, z] = [a, b, c].map((v) => Math.hypot(...v));
    sum += Math.atan2(plain.dot(a, plain.cross(b, c)), x * y * z + plain.dot(a, b) * z + plain.dot(b, c) * x + plain.dot(c, a) * y);
  }
  return Math.abs(sum / (2 * Math.PI));
}

test("bare arms stay inside a short sleeve at a sprint", () => {
  // Skin reaching up to the armpit used to come 19 mm out through the cloth.
  const m = new Float32Array(BONES * 12), a = placeOf(bone.armR), d = less(placeOf(bone.foreR), a), long = Math.hypot(...d);
  for (const build of ["m", "f"]) for (const at of [0, 1, 2]) {
    const sleeve = level(build + "-tee", at), skin = level(build + "-arms", at), all = (l: Level, f: (i: number) => Vec) => Array.from({ length: l.shade.length }, (_, i) => f(i));
    const still = all(sleeve, (i) => corner(sleeve.position, i));
    // Corners at least 8 mm inside the actual sleeve opening.
    const covered = all(skin, (i) => corner(skin.position, i)).flatMap((p, i) => plain.dot(less([Math.abs(p[0]), p[1], p[2]], a), d) / long < teeCuff - 0.008 ? [i] : []);
    assert.ok(covered.length > 10, `${build} ${at}: only ${covered.length} corners`);
    for (const i of covered) assert.ok(windings(still, sleeve.index, corner(skin.position, i)) > 0.5, `${build} ${at} at rest`);
    for (const pose of clip(6.6).filter((_, i) => i % 2 === 0)) {
      matrices(place(pose), m);
      const cloth = all(sleeve, (i) => bend(sleeve, i, m));
      for (const i of covered) assert.ok(windings(cloth, sleeve.index, bend(skin, i, m)) > 0.5, `${build} ${at} sprinting: ${corner(skin.position, i)}`);
    }
  }
});

test("the crook of a sprinting elbow does not turn inside out", () => {
  // Share of faces whose own direction opposes the one they are lit by. It was 5 to 11% of cloth and 3 to 5% of skin.
  const m = new Float32Array(BONES * 12);
  for (const name of ["m-hoodie", "f-hoodie", "m-sweater", "f-sweater", "m-jacket", "f-jacket", "you-jacket", "m-arms", "f-arms"]) for (const joint of [bone.foreL, bone.foreR]) {
    const l = level(name), faces = around(l, joint, name.endsWith("arms") ? 0.1 : 0.12);
    let turned = 0, seen = 0;
    for (const pose of clip(6.6)) {
      matrices(place(pose), m);
      for (const face of faces) {
        const side = (f: (i: number) => Vec) => { const [a, b, c] = face.map(f); return plain.cross(less(b, a), less(c, a)); };
        const flat = side((i) => corner(l.position, i)), now = side((i) => bend(l, i, m));
        let lit = 0;
        for (const i of face) for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) lit += (l.weights[i * 4 + k] / 255) * now[r] * plain.dot(Array.from(m.subarray(l.bones[i * 4 + k] * 12 + r * 4, l.bones[i * 4 + k] * 12 + r * 4 + 3)) as Vec, flat);
        seen++;
        if (lit < 0) turned++;
      }
    }
    assert.ok(faces.length > 100 && turned / seen < 0.03, `${name}: ${(100 * turned) / seen}% of ${faces.length} faces`);
  }
});

test("far pieces, which are drawn without the correction, keep the narrow elbow", () => {
  const spread = (at: number) => {
    const l = level("m-hoodie", at);
    let from = 9, to = -9;
    for (let i = 0; i < l.shade.length; i++) {
      const held = [0, 1, 2].filter((k) => l.weights[i * 4 + k] > 5).map((k) => l.bones[i * 4 + k]);
      if (!held.includes(bone.armR) || !held.includes(bone.foreR)) continue;
      from = Math.min(from, l.position[i * 3 + 1]); to = Math.max(to, l.position[i * 3 + 1]);
    }
    return to - from;
  };
  assert.ok(spread(3) < spread(0) * 0.85, `${spread(3)} and ${spread(0)}`);
});
