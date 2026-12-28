// node scripts/people/build.mjs [piece name part ...]   Carves every piece of the figures and packs them for the game.
// Finished pieces are kept in the folder named by PEOPLE_CACHE, so naming a few parts redoes only those. PEOPLE_COARSE=1 is a quick look.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bone, boneNames } from "../../src/people/skeleton.ts";
import * as body from "./body.mjs";
import { glasses, locks, plaits } from "./locks.mjs";
import { clamp, lighten, mesh, settle, slope, smooth } from "./sdf.mjs";

const cache = process.env.PEOPLE_CACHE ?? "/tmp/people-cache";
const coarse = process.env.PEOPLE_COARSE ? 1.7 : 1;
const S = body.shapes;
const R = (n) => bone[n];

// Weights: which bones carry a point. Each returns [[bone, share], ...].
const chain = (y) => { const a = smooth(0.98, 1.1, y), b = smooth(1.12, 1.27, y); return [[R("pelvis"), 1 - a], [R("spine"), a * (1 - b)], [R("chest"), a * b]]; };
const side = (x) => (x < 0 ? "L" : "R");
const share = (list, k) => list.map(([b, w]) => [b, w * k]);
/** Share of the forearm at `s` metres down the arm. Skin and sleeve must agree, so it depends on the way round the arm and not on its girth. */
// A runner folds the elbow about 140 degrees. A short, steep blend turns the cloth in the crook inside out there, so the crook
// (`inside` 1) blends over a longer stretch than the point of the elbow (0), and mostly in a straight line.
// `far` pieces are drawn without src/people/bend.ts, and there a wide blend would only make the arm thinner.
const elbow = (s, inside, far) => {
  if (far) return smooth(-0.04, 0.04, s - 0.285);
  const w = 0.1 + 0.05 * inside, t = clamp((s - 0.285 + w) / (2 * w));
  return 0.8 * t + 0.2 * smooth(0, 1, t);
};
const holds = {
  head: () => [[R("head"), 1]],
  neck: (x, y) => { const a = smooth(1.425, 1.5, y), b = smooth(1.53, 1.59, y); return [[R("chest"), 1 - a], [R("neck"), a * (1 - b)], [R("head"), a * b]]; },
  hang: (x, y) => { const a = smooth(1.42, 1.58, y); return [[R("chest"), (1 - a) * 0.75], [R("neck"), (1 - a) * 0.25], [R("head"), a]]; },
  hood: (x, y) => { const a = smooth(1.44, 1.52, y) * 0.35; return [[R("chest"), 1 - a], [R("neck"), a]]; },
  bag: () => [[R("bag"), 1]],
  strap: (x, y, z) => { const a = smooth(0.02, 0.15, z) * 0.85; const c = smooth(0.06, 0.15, Math.abs(x)) * smooth(1.28, 1.41, y) * 0.75; return [[R("bag"), a], [R("clav" + side(x)), (1 - a) * c], ...share(chain(y), (1 - a) * (1 - c))]; },
  palm: () => [[R("handR"), 1]],
  hand: (x, y, z, f) => {
    const s = side(x), [w0, f0, t0] = ["handR", "fingersR", "thumbR"].map((n) => place(n));
    const p = [Math.abs(x), y, z], d = [f0[0] - w0[0], f0[1] - w0[1], f0[2] - w0[2]], l = Math.hypot(...d);
    const along = d.reduce((k, v, i) => k + (v / l) * (p[i] - w0[i]), 0);
    const thumb = smooth(-0.026, -0.044, z - 0.02 * 0) * smooth(0.022, 0.05, along) * smooth(0.1, 0.092, along) * (z < t0[2] - 0.004 ? 1 : 0.4);
    const fing = smooth(l - 0.014, l + 0.014, along) * (1 - thumb), fore = smooth(0.0, -0.02, along) * 0.6;
    void f;
    return [[R("fore" + s), fore], [R("hand" + s), (1 - fore) * (1 - thumb) * (1 - fing)], [R("fingers" + s), fing], [R("thumb" + s), thumb]];
  },
  top: (x, y, z, f, far) => {
    f(x, y, z);
    // Let the collarbone carry the cap. Narrow the blend by the cuff to follow the bare arm.
    const seam = far ? 0.022 : 0.056 - (f.shortSleeve ? 0.024 * smooth(0.07, 0.125, f.s) : 0);
    const s = side(x), on = smooth(-seam, seam, f.body - f.sleeve), t = on * (far ? smooth(-0.045, 0.08, f.s) : smooth(-0.048, 0.13, f.s));
    const c = smooth(0.06, 0.15, Math.abs(x)) * smooth(1.28, 1.41, y) * 0.75 * (1 - t);
    const e = elbow(f.s, crook(x, y, z), far), h = smooth(0.52, 0.55, f.s) * 0.7;
    const low = (1 - t) * smooth(1.0, 0.9, y) * 0.5 * smooth(0.02, 0.07, Math.abs(x));
    return [[R("fore" + s), t * e * (1 - h)], [R("hand" + s), t * e * h], [R("arm" + s), t * (1 - e)], [R("clav" + s), c], [R("thigh" + s), low], ...share(chain(y), 1 - t - c - low)];
  },
  arm: (x, y, z, f, far) => { f(x, y, z); const s = side(x), e = elbow(along(x, y, z), crook(x, y, z), far); return [[R("arm" + s), 1 - e], [R("fore" + s), e]]; },
  leg: (x, y, z) => {
    const r = smooth(-0.016, 0.016, x), t = smooth(0.985, 0.845, y), k = smooth(0.545, 0.45, y), a = smooth(0.13, 0.07, y) * 0.55;
    const pelvis = 1 - t, sp = smooth(0.99, 1.06, y) * 0.5;
    const out = [[R("pelvis"), pelvis * (1 - sp)], [R("spine"), pelvis * sp]];
    for (const [s, w] of [["L", 1 - r], ["R", r]]) out.push([R("thigh" + s), t * w * (1 - k)], [R("shin" + s), t * w * k * (1 - a)], [R("foot" + s), t * w * k * a]);
    return out;
  },
  shoe: (x, y, z) => { const s = side(x), t = smooth(-0.095, -0.135, z), a = smooth(0.09, 0.12, y) * 0.3; return [[R("toes" + s), t], [R("foot" + s), (1 - t) * (1 - a)], [R("shin" + s), (1 - t) * a]]; },
};
import { rest } from "../../src/people/skeleton.ts";
const place = (n) => [0, 1, 2].map((k) => rest[bone[n] * 3 + k]);
function along(x, y, z) {
  const a = place("armR"), b = place("foreR"), c = place("handR"), p = [Math.abs(x), y, z];
  const seg = (u, v) => { const d = v.map((q, i) => q - u[i]), l = Math.hypot(...d), t = d.reduce((k, q, i) => k + (q / l) * (p[i] - u[i]), 0); return [t, l, Math.hypot(...p.map((q, i) => q - u[i] - (d[i] / l) * t))]; };
  const [t0, l0] = seg(a, b), [t1] = seg(b, c);
  return t1 > 0 && t0 > l0 * 0.8 ? l0 + t1 : t0;
}

/** 1 on the side of the arm the forearm folds toward, which is ahead (-z), and 0 behind. */
function crook(x, y, z) {
  const a = place("armR"), b = place("foreR"), d = b.map((q, i) => q - a[i]), l = Math.hypot(...d), p = [Math.abs(x) - a[0], y - a[1], z - a[2]];
  const t = d.reduce((k, q, i) => k + (q / l) * p[i], 0), out = p.map((q, i) => q - (d[i] / l) * t);
  return smooth(-1, 1, -out[2] / (Math.hypot(...out) || 1));
}

const both = (f) => (x, y, z) => f(Math.abs(x), y, z);
const BODY = [[-0.62, 0.86, -0.3], [0.62, 1.56, 0.36]], HEAD = [[-0.12, 1.5, -0.16], [0.12, 1.82, 0.15]], LEGS = [[-0.24, -0.01, -0.2], [0.24, 1.05, 0.2]];
const HANDS = [[-0.66, 0.74, -0.14], [0.66, 1.01, 0.1]], FEET = [[-0.19, -0.012, -0.235], [0.19, 0.16, 0.1]], PACK = [[-0.24, 0.93, -0.22], [0.24, 1.5, 0.36]];
/** name: [zone, how it is held, shape, box, cell in mm, triangles for within reach, near, middle and far, and extra care]. */
// Preserve the eyelid rims, nostrils and lips when simplifying the closest heads.
const face = (x, y, z) => {
  if (z > -0.05) return Math.abs(x) > 0.071 && y < 1.665 ? 2 : 1;
  if (Math.abs(y - 1.635) < 0.01 && Math.abs(x) < 0.052) return 10;
  if (y < 1.612 && y > 1.56 && Math.abs(x) < 0.026) return 9;
  return y < 1.67 ? 4 : 1;
};
/** Hems and necklines are thin lines the eye follows, so they keep more corners. */
const edges = (x, y, z) => (Math.abs(x) < 0.24 && (y < 0.95 || (y > 1.38 && Math.hypot(x, z) < 0.12)) ? 5 : 1);
export function pieces() {
  const list = {};
  for (const k of ["m", "f"]) {
    const add = (name, ...rest_) => (list[k + "-" + name] = rest_);
    add("head", "face", "head", S.skull(k), HEAD, 1.55, [11200, 2400, 340, 70], face);
    add("neck", "skin", "neck", S.neckShape(k), [[-0.17, 1.33, -0.13], [0.17, 1.62, 0.13]], 4, [800, 260, 90, 20]);
    add("hands", "skin", "hand", S.hand(k), HANDS, 1.85, [4200, 1100, 200, 32]);
    add("arms", "skin", "arm", body.bareArms(k), [[-0.55, 0.92, -0.1], [0.55, 1.5, 0.12]], 5, [800, 420, 150, 40]);
    add("legs", "skin", "leg", body.bareLegs(k), LEGS, 5, [1100, 560, 170, 44]);
    add("socks", "sole", "leg", body.socks(k), [[-0.18, 0.03, -0.1], [0.18, 0.2, 0.11]], 4, [300, 160, 60, 0]);
    for (const t of ["tee", "sweater", "hoodie", "jacket"]) add(t, "top", "top", body.top(k, t), BODY, 3.8, [6800, 2300, 480, 150], edges);
    add("hood", "top", "hood", body.hood(k), [[-0.19, 1.27, -0.12], [0.19, 1.56, 0.22]], 3.6, [1300, 420, 130, 32]);
    add("collar", "top", "hood", body.collar(k), [[-0.11, 1.42, -0.1], [0.11, 1.52, 0.11]], 2.6, [420, 200, 70, 0]);
    add("jeans", "bottom", "leg", body.jeans(k, k === "m" ? {} : { ease: 0.006, fit: 0.84 }), LEGS, 4, [3400, 1300, 360, 96]);
    add("slim", "bottom", "leg", body.jeans(k, { ease: 0.0035, fit: 0.72 }), LEGS, 4, [3000, 1100, 330, 90]);
    add("shorts", "bottom", "leg", body.shorts(k), LEGS, 4.4, [1500, 620, 190, 60]);
    add("pack", "bag", "bag", body.pack("bag", k), PACK, 3.6, [2200, 700, 200, 40]);
    add("straps", "strap", "strap", body.pack("strap", k, "hoodie"), PACK, 2.6, [1200, 620, 150, 0]);
  }
  // Hair, hats and glasses fit every head.
  const style_ = (style) => {
    const hangs = ["long", "wavy", "bob", "tail", "braids"].includes(style), box = hangs ? [[-0.16, 1.3, -0.17], [0.16, 1.83, 0.21]] : style === "afro" ? [[-0.18, 1.5, -0.17], [0.18, 1.86, 0.2]] : [[-0.16, 1.5, -0.17], [0.16, 1.84, 0.18]];
    const shape = style === "beard" ? S.beard("m") : S.hair("m", style);
    list["hair-" + style] = ["hair", style === "beard" ? "head" : hangs ? "hang" : "neck", shape, box, 3, [style === "buzz" ? 1500 : 1100, 900, 320, 70], undefined, { style, above: shape.above, thick: shape.thick, calm: hangs || style === "short" || style === "neat" ? S.hair("m", style, true) : undefined }];
  };
  for (const style of ["short", "neat", "buzz", "curls", "afro", "long", "wavy", "bob", "bun", "tail", "braids", "beard"]) style_(style);
  list.beanie = ["trim", "head", S.beanie("m"), [[-0.13, 1.6, -0.17], [0.13, 1.84, 0.17]], 2.4, [1500, 420, 130, 34]];
  list.cap = ["trim", "head", S.cap("m"), [[-0.13, 1.6, -0.22], [0.13, 1.84, 0.17]], 2, [1700, 480, 140, 34]];
  list.glasses = ["frame", "head", null, null, 0, [1, 1, 0, 0]];
  list.tote = ["bag", "strap", body.tote(), [[0.15, 0.7, -0.2], [0.34, 1.45, 0.24]], 4, [700, 300, 100, 24]];
  list.phone = ["strap", "palm", body.phone(), [[0.44, 0.76, -0.12], [0.62, 0.98, 0.1]], 2, [120, 60, 12, 12]];
  list.shoes = ["shoe", "shoe", S.shoe("upper"), FEET, 2.4, [1500, 460, 140, 36]];
  list.soles = ["sole", "shoe", S.shoe("sole"), FEET, 2.4, [700, 260, 90, 20]];
  // The player is seen close and from behind, so gets finer pieces of its own.
  const one = (name, ...rest_) => (list["you-" + name] = rest_);
  one("head", "face", "head", S.skull("m"), HEAD, 1.9, [4200], face);
  one("neck", "skin", "neck", S.neckShape("m"), [[-0.17, 1.33, -0.13], [0.17, 1.62, 0.13]], 4, [600]);
  one("hands", "skin", "hand", S.hand("m"), HANDS, 1.8, [2600]);
  { const shape = S.hair("m", "short"); one("hair", "hair", "neck", shape, [[-0.11, 1.5, -0.16], [0.11, 1.82, 0.16]], 1.9, [2600], undefined, { style: "short", above: shape.above, thick: shape.thick }); }
  one("jacket", "top", "top", body.top("m", "jacket"), BODY, 3.4, [6800]);
  one("collar", "top", "hood", body.collar("m"), [[-0.11, 1.42, -0.1], [0.11, 1.52, 0.11]], 2.2, [500]);
  one("hood", "under", "hood", body.hood("m", 0.012), [[-0.19, 1.27, -0.12], [0.19, 1.57, 0.22]], 2.8, [2200]);
  one("hem", "under", "top", under, [[-0.24, 0.86, -0.18], [0.24, 1.0, 0.2]], 3.4, [500]);
  one("jeans", "bottom", "leg", body.jeans("m"), LEGS, 3.2, [6200]);
  one("shoes", "shoe", "shoe", S.shoe("upper"), FEET, 2, [2000]);
  one("soles", "sole", "shoe", S.shoe("sole"), FEET, 2, [900]);
  one("laces", "lace", "shoe", S.shoe("laces"), FEET, 1.7, [700]);
  one("pack", "bag", "bag", body.pack("bag"), PACK, 3, [3600]);
  one("straps", "strap", "strap", body.pack("strap"), PACK, 2.4, [1500]);
  one("pulls", "metal", "bag", body.pack("metal"), [[-0.1, 1.12, 0.21], [0.16, 1.4, 0.36]], 1.7, [240]);
  one("bottle", "bottle", "bag", body.pack("bottle"), [[-0.21, 0.98, 0.16], [-0.12, 1.26, 0.26]], 2.6, [360]);
  list.fan = [];
  return list;
}
/** Few triangles cut the corners of a round shape, so it shrinks into what it covers. Move its corners out until the faces lie on the shape again on average. */
function swell(f, { P, T }, N, share = () => 1) {
  const n = P.length / 3, start = Float64Array.from(P), sum = new Float64Array(n), many = new Float64Array(n), out = new Float64Array(n);
  for (let round = 0; round < 3; round++) {
    sum.fill(0); many.fill(0);
    for (let t = 0; t < T.length; t += 3) {
      const d = f(...[0, 1, 2].map((k) => (P[T[t] * 3 + k] + P[T[t + 1] * 3 + k] + P[T[t + 2] * 3 + k]) / 3));
      for (let k = 0; k < 3; k++) { sum[T[t + k]] -= d; many[T[t + k]]++; }
    }
    for (let i = 0; i < n; i++) {
      out[i] = clamp(out[i] + (sum[i] / many[i]) * 0.8, 0, 0.014) * share(start[i * 3], start[i * 3 + 1], start[i * 3 + 2]);
      for (let k = 0; k < 3; k++) P[i * 3 + k] = start[i * 3 + k] + N[i * 3 + k] * out[i];
    }
  }
}
/** The hoodie under the player's jacket shows as a ribbed hem below it. */
const lower = body.shapes.trunk("m", (y) => 0.021 + 0 * y, 2.3);
const under = Object.assign((x, y, z) => { const d = Math.max(lower(x, y, z) - 0.0055 + 0.0008 * Math.cos(Math.atan2(x, z) * 90), 0.887 - y, y - 0.985); under.body = d; under.sleeve = 1; under.s = -1; return d; }, { body: 0, sleeve: 1, s: -1 });

/** One closed shape for people far away in a stand. Every corner takes the colour of the piece it lies on. */
const crownOf = body.shapes.skull("m"), cropped = (x, y, z) => Math.max(crownOf(x, y, z) - 0.016 * smooth(-0.015, 0.02, y - 1.7 + 0.13 * smooth(-0.055, 0.06, z)), 1.565 - y);
const fanParts = () => [["face", "head", body.shapes.skull("m")], ["hair", "head", cropped], ["skin", "neck", body.shapes.neckShape("m")], ["skin", "hand", body.shapes.hand("m")], ["top", "top", body.top("m", "hoodie")], ["bottom", "leg", body.jeans("m")], ["shoe", "shoe", body.shapes.shoe("upper")]];
function carveFan() {
  const parts = fanParts(), all = (x, y, z) => { let d = 9; for (const [, , f] of parts) d = Math.min(d, f(x, y, z)); return d; };
  const base = mesh(all, [-0.66, -0.01, -0.24], [0.66, 1.82, 0.26], 0.011);
  const levels = [260, 120].map((target) => {
    const m = lighten(base, target, (x, y) => (y > 1.47 ? 9 : Math.abs(x) > 0.44 ? 0.12 : y < 0.14 ? 0.4 : 1)), n = m.P.length / 3, N = new Float32Array(n * 3), A = new Float32Array(n), W = [], Z = [];
    for (let t = 0; t < m.T.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => m.P[m.T[t + k] * 3 + j]));
      const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) N[m.T[t + k] * 3 + j] += q[j];
    }
    for (let i = 0; i < n; i++) {
      const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
      for (let j = 0; j < 3; j++) N[i * 3 + j] /= l;
      const d = parts.map(([zone, , f]) => f(...p) - (zone === "hair" ? 0.004 : 0)), k = d.indexOf(Math.min(...d)), [zone, hold, f] = parts[k];
      const w = holds[hold](...p, f, true).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 2), sum = w.reduce((q, e) => q + e[1], 0);
      W.push(w.map(([b, q]) => [b, q / sum]));
      Z.push(body.zones.indexOf(zone));
      A[i] = 0.55 + 0.45 * smooth(0.5, 1.5, p[1]);
    }
    return { P: m.P, T: m.T, N, A, W, Z };
  });
  return { zone: "top", levels };
}

const dressed = {
  m: ["m-head", "m-neck", "m-hands", "hair-short", "m-hoodie", "m-hood", "m-jeans", "shoes", "soles"],
  f: ["f-head", "f-neck", "f-hands", "hair-bun", "f-hoodie", "f-hood", "f-jeans", "shoes", "soles"],
  you: ["you-head", "you-neck", "you-hands", "you-hair", "you-jacket", "you-collar", "you-hood", "you-jeans", "you-shoes", "you-soles", "you-pack"],
};

function carve(name) {
  if (name === "fan") return carveFan();
  const all = pieces(), [zone, hold, f, room, mm, counts, care, laid] = all[name];
  const bound = (m) => m.P.map((_, i) => i).filter((i) => i % 3 === 0).map((i) => { const p = m.P.slice(i, i + 3), w = holds[hold](...p, f).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = w.reduce((k, e) => k + e[1], 0); return w.map(([b, k]) => [b, k / sum]); });
  if (zone === "frame") return { zone, levels: counts.map((n, level) => { if (!n) return null; const m = glasses(level); return { ...m, A: m.V, W: bound(m) }; }) };
  const [lo, hi] = room;
  const cell = (mm / 1000) * coarse;
  const base = mesh(f, lo, hi, cell);
  // Far away the few corners there are go to the outline of the hair and not to its ripples.
  const plainBase = laid?.calm && mesh(laid.calm, lo, hi, cell);
  if (!base.T.length) throw new Error(name + " is empty");
  const who = name.startsWith("you") ? "you" : name.startsWith("f-") ? "f" : "m";
  // Shade from the clothes and body around it. Pieces that replace one another do not shade each other.
  const swap = { top: /tee|sweater|hoodie|jacket/, bottom: /jeans|slim|shorts/, hair: /hair/ }[zone];
  // Necks are most often seen above an open collar, so a hood does not darken them.
  const bare = name.endsWith("-neck") && who !== "you";
  const near = dressed[who].map((n) => (bare ? n.replace("-hoodie", "-tee") : n)).filter((n) => n !== name && !((bare || (zone === "top" && !name.includes("hood") && who !== "you")) && n.endsWith("-hood")) && !(swap && swap.test(n))).map((n) => all[n][2]);
  near.push(f);
  // The level within reach is as true as the next one: only those after it are mended for having few corners.
  const levels = counts.map((target, at) => {
    const level = Math.max(0, at - 1);
    if (!target) return null;
    const far = level > 1 && plainBase, g = far ? laid.calm : f;
    const m = lighten(far ? plainBase : base, target, care);
    settle(g, m.P, cell * 1.2, 3);
    const n = m.P.length / 3, N = new Float32Array(n * 3), A = new Float32Array(n), W = [], out = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
      slope(g, x, y, z, cell * 0.35, out);
      N.set(out, i * 3);
      let dark = 0;
      for (const [h, k] of [[0.007, 0.5], [0.018, 0.36], [0.045, 0.3], [0.1, 0.24], [0.2, 0.18]]) {
        const p = [x + out[0] * h, y + out[1] * h, z + out[2] * h];
        let d = h;
        for (const other of near) d = Math.min(d, other(...p));
        dark += k * clamp((h - d) / h);
      }
      A[i] = Math.exp(-dark * 1.15);
      let w = holds[hold](x, y, z, f, at === 3).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const sum = w.reduce((k, e) => k + e[1], 0);
      W.push(w.map(([b, k]) => [b, k / sum]));
    }
    if (level && zone !== "skin" && zone !== "face") swell(g, m, N, zone === "hair" ? (x, y, z) => (1 - smooth(-0.015, -0.045, z) * smooth(1.715, 1.695, y)) * (far ? 1 - 0.6 * smooth(1.67, 1.71, y) : 1) : undefined);
    // Coarse shapes must not poke through each other: the scalp sinks under the hair, and hems stand off the trousers.
    if (level) for (let i = 0; i < n; i++) {
      const [x, y, z] = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
      const ear = level > 1 ? smooth(0.07, 0.078, Math.abs(x)) * 1.6 : 0;
      const push = zone === "face" ? (level > 1 ? -0.017 : -0.009) * Math.max(ear, smooth(1.705, 1.735, y), smooth(0.02, 0.05, z) * smooth(1.6, 1.65, y)) : zone === "top" && Math.abs(x) < 0.3 ? 0.012 * smooth(1.03, 0.95, y) : zone === "strap" ? 0.011 * smooth(0.14, 0.08, z) : 0;
      if (push) for (let k = 0; k < 3; k++) m.P[i * 3 + k] += N[i * 3 + k] * push;
    }
    if (!laid) return { P: m.P, T: m.T, N, A, W };
    // Hair: the closed shape, whose edge thins out at the hairline, and the locks that lie on it.
    const edge = (x, y, z) => (level || laid.thick?.(x, y, z) > 0.008 ? 0 : Math.round(clamp(1 - laid.above(x, y, z) / 0.011) * 255));
    const L = Array.from({ length: n }, (_, i) => [127, 0, edge(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2])]);
    const whole = { P: Array.from(m.P), T: Array.from(m.T), N: Array.from(N), A: Array.from(A, (v) => v * (level || laid.style === "buzz" ? 1 : 0.72)), W, L };
    for (const more of at < 2 ? [locks(laid.style, f, laid.above, at), laid.style === "braids" ? plaits(at) : null] : []) {
      if (!more) continue;
      const first = whole.P.length / 3;
      whole.P.push(...more.P); whole.N.push(...more.N); whole.T.push(...more.T.map((t) => t + first)); whole.L.push(...more.L);
      whole.W.push(...bound(more));
      more.V.forEach((v, i) => {
        const p = more.P.slice(i * 3, i * 3 + 3), o = more.N.slice(i * 3, i * 3 + 3);
        let dark = 0;
        for (const [h, k] of [[0.01, 0.4], [0.03, 0.4]]) { const d = f(p[0] + o[0] * h, p[1] + o[1] * h, p[2] + o[2] * h); dark += k * clamp((h - d) / h); }
        whole.A.push(Math.exp(-dark) * (0.62 + 0.38 * v));
      });
    }
    return whole;
  });
  return { zone, levels };
}

if (!isMainThread) {
  parentPort.on("message", (name) => {
    try { const t = performance.now(); parentPort.postMessage({ name, piece: carve(name), time: performance.now() - t }); }
    catch (e) { parentPort.postMessage({ name, error: String(e.stack) }); }
  });
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(cache, { recursive: true });
  const names = Object.keys(pieces()), want = process.argv.slice(2);
  const file = (n) => `${cache}/${n}.json`;
  const todo = names.filter((n) => (want.length ? want.some((w) => n.includes(w)) : true) || !existsSync(file(n)));
  const crew = Math.min(6, todo.length);
  let bad = 0;
  await Promise.all(Array.from({ length: crew }, () => new Promise((done) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData });
    const next = () => { const n = todo.shift(); if (n) w.postMessage(n); else { w.terminate(); done(); } };
    w.on("message", ({ name, piece, error, time }) => {
      if (error) { bad++; console.error(name, error); }
      else {
        const levels = piece.levels.map((l) => l && { P: Array.from(l.P, (v) => +v.toFixed(5)), T: Array.from(l.T), N: Array.from(l.N, (v) => +v.toFixed(3)), A: Array.from(l.A, (v) => +v.toFixed(3)), W: l.W, Z: l.Z, L: l.L });
        writeFileSync(file(name), JSON.stringify({ zone: piece.zone, levels }));
        if (time > 9000 || want.length) console.log(name, (time / 1000).toFixed(1) + " s", levels.map((l) => (l ? l.T.length / 3 : 0)).join("/"));
      }
      next();
    });
    next();
  })));
  if (bad) process.exit(1);
  pack(names, file);
}

/** One file: a JSON heading, then the numbers of every piece. Read by src/people/pieces.ts. */
function pack(names, file) {
  const heading = [], parts = [];
  let at = 0;
  for (const name of names) {
    const { zone, levels } = JSON.parse(readFileSync(file(name), "utf8"));
    const entry = { name, zone: body.zones.indexOf(zone), levels: [] };
    for (const l of levels) {
      if (!l) { entry.levels.push(null); continue; }
      const n = l.P.length / 3;
      const place_ = new Uint16Array(n * 3), index = new Uint16Array(l.T), small = new Uint8Array(n * 8);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) place_[i * 3 + k] = Math.round(clamp((l.P[i * 3 + k] + (k === 1 ? 0.05 : 1)) / 2) * 65535);
        const [x, y, z] = [l.N[i * 3], l.N[i * 3 + 1], l.N[i * 3 + 2]], s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
        let u = x / s, v = y / s;
        if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
        const w = [0, 1, 2].map((k) => l.W[i][k] ?? [l.W[i][0][0], 0]);
        small.set([Math.round((u * 0.5 + 0.5) * 255), Math.round((v * 0.5 + 0.5) * 255), Math.round(l.A[i] * 255), w[0][0], w[1][0], l.Z ? l.Z[i] : w[2][0], Math.round(w[1][1] * 255), Math.round(w[2][1] * 255)], i * 8);
      }
      entry.levels.push([at, n, l.T.length, l.L ? 1 : 0]);
      for (const a of [place_, index, small, ...(l.L ? [Uint8Array.from(l.L.flat())] : [])]) { const b = Buffer.from(a.buffer); parts.push(b); at += b.length; }
    }
    heading.push(entry);
  }
  const head = Buffer.from(JSON.stringify({ bones: boneNames.length, zones: body.zones, pieces: heading }));
  const pad = Buffer.alloc((4 - (head.length % 4)) % 4, 32), size = Buffer.alloc(4);
  size.writeUInt32LE(head.length + pad.length);
  const all = Buffer.concat([size, head, pad, ...parts]);
  writeFileSync(new URL("../../src/people/data/pieces.bin", import.meta.url), all);
  console.log("pieces.bin", (all.length / 1024).toFixed(0) + " KB");
}
