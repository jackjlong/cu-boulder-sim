import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fullness, teeCuff } from "./fit.ts";
import { readPieces, type Level } from "./pieces.ts";
import { bone, BONES } from "./skeleton.ts";
// @ts-expect-error The carving scripts are plain JavaScript.
import { eyeOpening, hairline, shapes } from "../../scripts/people/body.mjs";

const { pieces } = readPieces(readFileSync(new URL("./data/pieces.bin", import.meta.url)));
const level = (name: string, at = 0) => pieces.get(name)!.levels[at]!;
const points = (l: Level) => Array.from({ length: l.position.length / 3 }, (_, i) => [...l.position.subarray(i * 3, i * 3 + 3)] as [number, number, number]);

/** Width of the right limb at a horizontal cut through the fitted mesh. */
function width(l: Level, height: number, full: number) {
  const p = points(l).map(([x, y, z], i) => {
    const shift = full * fullness("skin", x, y, z);
    return [x + shift * l.normal[i * 3], y + shift * l.normal[i * 3 + 1]];
  });
  const crossings: number[] = [];
  for (let i = 0; i < l.index.length; i++) {
    const [x, y] = p[l.index[i]], [u, v] = p[l.index[i % 3 === 2 ? i - 2 : i + 1]];
    if ((y < height) === (v < height)) continue;
    const at = x + (u - x) * (height - y) / (v - y);
    if (at > 0) crossings.push(at);
  }
  assert.ok(crossings.length >= 2, `no section at ${height}`);
  return Math.max(...crossings) - Math.min(...crossings);
}

test("both builds taper at the knee, ankle and wrist without filling the socks", () => {
  for (const build of ["m", "f"]) {
    const legs = level(build + "-legs"), arms = level(build + "-arms");
    const sock = width(level(build + "-socks"), 0.16, 0);
    for (const full of [-0.008, 0, 0.009, 0.02]) {
      const calf = width(legs, 0.35, full), knee = width(legs, 0.47, full);
      assert.ok(calf > knee && width(legs, 0.625, full) > calf, build);
      assert.ok(width(legs, 0.2, full) < calf * 0.75, build);
      assert.ok(width(legs, 0.16, full) < sock, build);
      assert.ok(width(arms, 1, full) < width(arms, 1.115, full) * 0.77, build);
    }
    for (const p of points(level(build + "-hands"))) assert.equal(fullness("skin", ...p), 0);
  }
});

test("tees end at the cuff and shorts leave the knee and lower thigh clear", () => {
  for (const build of ["m", "f"]) {
    const hem = Math.min(...points(level(build + "-shorts")).map(([, y]) => y));
    assert.ok(hem > 0.64 && hem < 0.7, `${build} shorts end at ${hem}`);
    const sleeve = points(level(build + "-tee")).filter(([x]) => x > 0.22);
    const end = Math.max(...sleeve.map(([x, y]) => (x - 0.172) * 0.574 - (y - 1.408) * 0.819));
    assert.ok(Math.abs(end - teeCuff) < 0.005, `${build} cuff at ${end}`);
  }
});

/** How far forward a head reaches at a height and width, in metres. */
const front = (head: (x: number, y: number, z: number) => number, x: number, y: number) => {
  let z = -0.16;
  while (z < 0 && head(x, y, z) > 0) z += 0.0001;
  return -z;
};

test("eyes lie inside lids that stand proud of them, where the shader paints them", () => {
  for (const build of ["m", "f"]) {
    const head = shapes.skull(build);
    assert.ok(eyeOpening(0.032, 1.6344) > 0.003 && eyeOpening(0.032, 1.6424) < 0 && eyeOpening(0.05, 1.6344) < 0);
    const round = Math.max(...[1.6419, 1.6424, 1.6286, 1.6291].map((y) => front(head, 0.032, y)));
    // Without a rim the ball's own curve would put the lids behind its middle.
    assert.ok(round > front(head, 0.032, 1.6344) - 0.0012, `${build} lids lie behind the eye`);
    const rim = points(level(build + "-head")).filter(([x, y, z]) => z < -0.06 && Math.abs(eyeOpening(x, y)) < 0.0015 && Math.abs(Math.abs(x) - 0.032) < 0.018);
    assert.ok(rim.length > 60, `${build}: only ${rim.length} corners round the eyes`);
  }
});

test("no pit is left past the corners of the mouth", () => {
  for (const build of ["m", "f"]) {
    const head = shapes.skull(build);
    for (const y of [1.569, 1.571, 1.573]) for (let x = 0.024; x < 0.036; x += 0.001) {
      const dip = (front(head, x - 0.004, y) + front(head, x + 0.004, y)) / 2 - front(head, x, y);
      assert.ok(dip < 0.0009, `${build} has a pit ${dip} m deep at ${x.toFixed(3)}, ${y}`);
    }
  }
});

test("women have a narrower jaw and neck than men, and both share the scalp that hair and hats fit", () => {
  const m = shapes.skull("m"), f = shapes.skull("f");
  const wide = (head: typeof m, y: number, z: number) => { let x = 0.12; while (x > 0 && head(x, y, z) > 0) x -= 0.0001; return x; };
  assert.ok(wide(m, 1.565, -0.03) - wide(f, 1.565, -0.03) > 0.002);
  for (const [y, z] of [[1.72, 0], [1.7, 0.05], [1.68, 0.02]]) assert.ok(Math.abs(wide(m, y, z) - wide(f, y, z)) < 0.0008, `scalps differ at ${y}`);
});

test("the painted roots follow the carved hairline", () => {
  const paint = readFileSync(new URL("./paint.ts", import.meta.url), "utf8");
  const line = paint.slice(paint.indexOf("const aboveLine"), paint.indexOf("/** Metres along the arm"));
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const num = "(-?[\\d.]+)";
  const [, a, b, lift, base] = line.match(new RegExp(`front = smoothstep\\(${num}, ${num}, a\\)\\.mul\\(${num}\\)\\.add\\(${num}\\)`))!.map(Number);
  const [, low, from, to] = line.match(new RegExp(`mix\\(front, ${num}, smoothstep\\(${num}, ${num}, a\\)\\)`))!.map(Number);
  for (let turn = 0; turn < 1.32; turn += 0.02) {
    const top = base + lift * smooth(a, b, turn), painted = top + (low - top) * smooth(from, to, turn);
    assert.ok(Math.abs(hairline(Math.sin(turn) * 0.09, 0.012 - Math.cos(turn) * 0.09) - painted) < 1e-6, `they part at ${turn}`);
  }
});

test("hair leaves the eyes clear", () => {
  for (const [name, piece] of pieces) {
    if (!name.startsWith("hair-") || name === "hair-beard") continue;
    for (const [at, l] of piece.levels.entries()) if (l && at < 3) for (const [x, y, z] of points(l))
      assert.ok(!(z < -0.06 && Math.abs(x) < 0.05 && y < 1.66 && y > 1.6), `${name} ${at} hangs in the face at ${x}, ${y}, ${z}`);
  }
});

test("every piece keeps sound skinning and its share of the triangles", () => {
  // Triangles of the closest and next heads, tops and hair. Better shapes have to fit into what was spent before.
  const most: Record<string, [number, number]> = { "m-head": [11200, 2400], "f-head": [11200, 2400], "m-tee": [6800, 2300], "f-hoodie": [6800, 2300], "m-hood": [1300, 420] };
  for (const [name, [a, b]] of Object.entries(most)) {
    assert.ok(level(name).index.length / 3 <= a, name);
    assert.ok(level(name, 1).index.length / 3 <= b, name);
  }
  const near = { m: 0, f: 0 };
  for (const [name, piece] of pieces) {
    if (name === "fan") continue;
    if (!name.startsWith("you-")) for (const build of ["m", "f"] as const) if (name.startsWith(build + "-") || !/^[mf]-/.test(name)) near[build] += (piece.levels[0]?.index.length ?? 0) / 3;
    for (const l of piece.levels) {
      if (!l) continue;
      const n = l.position.length / 3;
      assert.ok(l.index.every((i) => i < n), name);
      for (let i = 0; i < n; i++) {
        assert.equal(l.weights[i * 4] + l.weights[i * 4 + 1] + l.weights[i * 4 + 2], 255, name);
        for (let k = 0; k < 3; k++) assert.ok(l.bones[i * 4 + k] < BONES, name);
      }
    }
  }
  // One draw holds everything a build can wear. It was 129,244 before the lids and hairlines were carved.
  assert.ok(near.m < 130_500 && near.f < 130_500, `${near.m} and ${near.f} triangles within reach`);
  // A head is stiff: a corner that followed the neck would shear the face when it turns.
  for (const name of ["m-head", "f-head", "you-head", "hair-beard"]) {
    const l = level(name);
    for (let i = 0; i < l.position.length / 3; i++) assert.ok(l.bones[i * 4] === bone.head && l.weights[i * 4] === 255, name);
  }
});
