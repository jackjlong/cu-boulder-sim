// Hair as separate locks: narrow curved strips that grow from the scalp and follow the carved shape of a style. The shader draws
// single strands on each strip and cuts their ends to different lengths (see src/people/paint.ts).
import { clamp, lerp, noise, slope, smooth } from "./sdf.mjs";

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
function dice(seed) { let s = seed * 7919 + 17; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

const CROWN = [0.012, 1.752, 0.052], TIE = [0, 1.69, 0.103];
/** The way hair lies at a place on the head, before it is pressed onto the scalp. */
const flows = {
  short: ([x, y, z]) => { const front = smooth(0.0, -0.07, z) * smooth(1.69, 1.725, y), back = smooth(0.02, 0.08, z); return add(unit([x - CROWN[0], (y - CROWN[1]) * 0.7 - 0.02 - 0.42 * back, z - CROWN[2]]), [0.75, 0.5, -0.1], front); },
  neat: ([x, y, z]) => { const s = x < 0.03 ? -1 : 1, top = smooth(1.68, 1.73, y), back = smooth(0.02, 0.08, z); return unit([s * lerp(0.25, 1, top), lerp(-1, -0.05, top) - 0.28 * back, lerp(0.5, 0.42, top) + (z > 0.05 ? -0.35 : 0)]); },
  long: ([x, y, z], r) => { const s = x < 0.012 ? -1 : 1, top = smooth(1.69, 1.745, y); if (z < -0.035 && y < 1.712) return unit([s * 1.1, -0.75, 0.5]); return unit([s * lerp(0.03, 1, top), lerp(-1, -0.12, top), lerp(0.04, 0.5, top) * (z < 0.05 ? lerp(0.45, 1, smooth(-0.06, 0.02, z)) : 0.4) + (r - 0.5) * 0.12]); },
  tied: ([x, y, z]) => unit([TIE[0] - x, TIE[1] - y, TIE[2] - z]),
  down: ([x, , z]) => unit([x * 2, -1, z * 0.6]),
};
/** How each style is laid: which way it runs, metres long, metres wide, how many for near and next, and how far the ends lift. */
const lays = {
  short: { flow: "short", long: [0.038, 0.064], wide: 0.0118, many: [330, 110], lift: 0.0050, rings: 4, bend: 0.0035 },
  neat: { flow: "neat", long: [0.052, 0.088], wide: 0.012, many: [300, 100], lift: 0.0032, rings: 5, bend: 0.002 },
  long: { flow: "long", long: [0.34, 0.46], wide: 0.019, many: [260, 84], lift: 0.004, rings: 11 },
  wavy: { flow: "long", long: [0.32, 0.44], wide: 0.021, many: [260, 84], lift: 0.007, rings: 12, wave: 0.0055 },
  bob: { flow: "long", long: [0.2, 0.28], wide: 0.018, many: [260, 84], lift: 0.004, rings: 9 },
  bun: { flow: "tied", long: [0.13, 0.2], wide: 0.014, many: [210, 70], lift: 0.0012, rings: 7, tie: true },
  tail: { flow: "tied", long: [0.13, 0.2], wide: 0.014, many: [190, 60], lift: 0.0012, rings: 7, tie: true },
  braids: { flow: "tied", long: [0.13, 0.2], wide: 0.012, many: [170, 55], lift: 0.0008, rings: 7, tie: true },
  curls: { flow: "down", curl: { r: 0.0068, turns: 1.6, out: 0.021 }, wide: 0.0062, many: [430, 130], rings: 9 },
  afro: { flow: "down", curl: { r: 0.0052, turns: 2.2, out: 0.012 }, wide: 0.0062, many: [620, 180], rings: 8 },
  beard: { flow: "down", long: [0.012, 0.02], wide: 0.009, many: [190, 60], lift: 0.0035, rings: 3 },
};

function strip(out, points, normals, wide, own, taper, bend = 0) {
  const first = out.P.length / 3, n = points.length;
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1), d = unit(add(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)], -1)), across = unit(cross(d, normals[i])), w = (wide / 2) * taper(v);
    for (const s of [-1, 1]) {
      out.P.push(...add(add(points[i], across, s * w + bend * v * v), normals[i], -Math.abs(w) * 0.16));
      out.N.push(...unit(add(normals[i], across, s * 0.55)));
      out.L.push([s * 127 + 127, Math.round(clamp(0.03 + v * 0.97) * 255), Math.round(own * 250)]);
      out.V.push(v);
    }
    if (i) { const a = first + (i - 1) * 2; out.T.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
}

/** Locks for a style. `f` is its carved shape, `line` the height above the hairline, `level` 0 near and 1 next. */
export function locks(style, f, above, level) {
  const lay = lays[style];
  if (!lay || !lay.many[level]) return null;
  const roll = dice(style.length * 31 + style.charCodeAt(0)), out = { P: [], N: [], T: [], L: [], V: [] }, n = [0, 0, 0], centre = style === "beard" ? [0, 1.575, -0.02] : [0, 1.655, 0.012];
  const fat = level ? 1.75 : 1, rings = level ? Math.max(3, Math.ceil(lay.rings * 0.6)) : lay.rings, flow = flows[lay.flow];
  const normal = (p) => { slope(f, ...p, 0.004, n); return [...n]; };
  const onto = (p, h) => { let q = p; for (let k = 0; k < 3; k++) { const d = f(...q) - h, g = normal(q); q = add(q, g, -clamp(d, -0.012, 0.012)); } return q; };
  const total = lay.many[level];
  for (let i = 0, tries = 0; i < total && tries < total * 30; tries++) {
    // Even directions around the head, shaken a little.
    const t = (tries * 0.754877666 + roll() * 0.02) % 1, u = (tries * 0.569840291 + roll() * 0.02) % 1, y = 1 - 2 * t, r = Math.sqrt(1 - y * y), a = u * Math.PI * 2, dir = [r * Math.sin(a), y, r * Math.cos(a)];
    let far = 0.03;
    while (far < 0.24 && f(...add(centre, dir, far)) < 0) far += 0.003;
    if (far >= 0.24) continue;
    let p = onto(add(centre, dir, far), 0);
    const up = above(...p);
    if (up < 0.002 || (lay.curl && f(...p) > 0.001)) continue;
    if (style === "beard" && p[2] > 0.0) continue;
    // Locks of long hair start near the parting, or they would only repeat what lies above them.
    if (lay.flow === "long" && (p[1] < 1.66 ? roll() < 0.85 : p[1] < 1.7 && roll() < 0.35)) continue;
    // Hair combed back to a tie starts at the hairline and runs all the way.
    if (lay.tie && up > 0.03 && roll() < 0.7) continue;
    const own = roll() * 0.97 + 0.01, points = [], normals = [], rank = roll();
    if (lay.curl) {
      const g = normal(p), d = unit(add(flow(p), g, -dot(flow(p), g))), side = cross(g, d), { r: r0, turns, out: rise } = lay.curl, turn = roll() * 6.283, hand = roll() < 0.5 ? 1 : -1, size = 0.7 + roll() * 0.7, lean = (roll() - 0.5) * 1.6;
      const edge = smooth(0.002, 0.035, up);
      for (let k = 0; k <= rings; k++) {
        const v = k / rings, b = turn + v * turns * 6.283 * hand, rr = r0 * size * (0.55 + 0.6 * v);
        const c = add(add(add(p, g, -0.006 + (0.004 + rise * edge * size) * v * 0.55), d, 0.013 * v * size), side, lean * 0.012 * v);
        points.push(add(add(c, side, Math.cos(b) * rr), add(d.map((q) => q * 0.8), g, 0.55), Math.sin(b) * rr));
        normals.push(unit(add(g, side, Math.cos(b) * 0.9)));
      }
      strip(out, points, normals, lay.wide * fat, own, (v) => 1 - 0.55 * v * v);
      i++;
      continue;
    }
    const length = lerp(lay.long[0], lay.long[1], roll()) * (lay.flow === "short" ? lerp(0.55, 1, smooth(0.0, 0.06, up)) : 1), step = length / rings, phase = roll() * 6.283;
    for (let k = 0; k <= rings; k++) {
      const v = k / rings, g = normal(p);
      // Nothing hangs in the face.
      if (style !== "beard" && lay.flow !== "tied" && above(...p) < -0.004 && p[2] < -0.045 && Math.abs(p[0]) < 0.075) break;
      const rooted = lerp(lay.flow === "long" ? 0.0006 : -0.0025, 0.0014 + rank * 0.0024, smooth(0, lay.flow === "long" ? 0.07 : 0.24, v)), tip = lay.lift * smooth(0.55, 1, v) * (0.4 + roll() * 0.9);
      let q = onto(p, rooted + tip);
      if (lay.wave) { const w = lay.wave * smooth(1.68, 1.58, p[1]), s = unit(cross(g, [0, 1, 0])); q = add(add(q, s, Math.sin(p[1] * 95 + phase * 0.35) * w), g, Math.cos(p[1] * 95 + phase * 0.35) * w * 0.5); }
      points.push(q); normals.push(g);
      if (lay.tie && Math.hypot(...add(p, TIE, -1)) < 0.02) break;
      const want = flow(p, rank), d = unit(add(want, g, -dot(want, g)));
      p = onto(add(p, d, step), 0);
    }
    if (points.length < 3) continue;
    // Short cuts fan out at the root, then sweep to a fine tip. Keep the last pair distinct after packing.
    const bend = lay.bend ? lay.bend * Math.sin(phase) : 0;
    const start = lay.bend ? 0.38 + 0.12 * Math.cos(phase) : 0.6;
    const narrow = lay.tie ? (v) => lerp(0.3, 1, smooth(0, 0.12, v)) * lerp(1, 0.55, v) :
      (v) => lerp(0.15, 1, smooth(0, 0.22, v)) * lerp(1, lay.bend ? 0.1 : 0.6, smooth(start, 1, v));
    strip(out, points, normals, lay.wide * fat * (0.8 + roll() * 0.4), own, narrow, bend);
    i++;
  }
  // The tail or plait itself.
  if (style === "tail") {
    const many = level ? 14 : 40, end = 1.4;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * 6.283 + roll() * 0.2, own = roll() * 0.97 + 0.01, points = [], normals = [], stop = end + roll() * 0.07, k1 = level ? 6 : 10, curl = roll() * 0.012;
      for (let k = 0; k <= k1; k++) {
        const v = k / k1, y = lerp(1.69, stop, v) + 0.029 * Math.sin(Math.min(1, 3.6 * v) * Math.PI);
        const drop = smooth(0.03, 0.32, v), wave = 0.008 * Math.sin(v * 18 + a * 3) * drop;
        const z0 = 0.107 + 0.057 * smooth(0, 0.23, v) - 0.014 * v * v;
        const r = (0.016 + 0.033 * drop) * lerp(1, 0.48, smooth(0.53, 1, v)) + wave;
        const g = unit([Math.sin(a), v < 0.12 ? 0.8 : 0.05, Math.cos(a)]);
        points.push([Math.sin(a) * r + 0.014 * Math.sin((1.69 - y) * 38) + curl * v, y, z0 + Math.cos(a) * r]); normals.push(g);
      }
      strip(out, points, normals, 0.0125 * fat, own, (v) => lerp(0.7, 1, smooth(0, 0.3, v)) * lerp(1, 0.55, smooth(0.6, 1, v)));
    }
  }
  if (style === "bun") {
    const many = level ? 16 : 46, c = [0, 1.738, 0.098], r = 0.041;
    for (let i = 0; i < many; i++) {
      const own = roll() * 0.97 + 0.01, tilt = unit([roll() - 0.5, roll() - 0.5, 1.4]), from = roll() * 6.283, e1 = unit(cross(tilt, [0, 1, 0])), e2 = cross(tilt, e1), high = (roll() * 2 - 1) * 0.92, flat = Math.sqrt(1 - high * high), points = [], normals = [];
      for (let k = 0; k <= 8; k++) { const a = from + (k / 8) * 2.4, g = unit(add(add(e1.map((v) => v * Math.cos(a) * flat), e2, Math.sin(a) * flat), tilt, high)); points.push(add(c, g, r + 0.0015 + roll() * 0.0015)); normals.push(g); }
      strip(out, points, normals, 0.011 * fat, own, (v) => 1 - 0.4 * Math.abs(v * 2 - 1));
    }
  }
  return out;
}

/** Round tubes along lines, for plaits and the frames of glasses. */
export function tubes(lines, sides, plaited) {
  const out = { P: [], N: [], T: [], L: [], V: [] };
  for (const { line, r, squash = 1 } of lines) {
    const first = out.P.length / 3;
    let side = [1, 0, 0];
    line.forEach((p, i) => {
      const d = unit(add(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)], -1));
      side = unit(add(side, d, -dot(side, d)));
      const other = cross(d, side), size = typeof r === "function" ? r(i / (line.length - 1)) : r;
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2, g = add(side.map((v) => v * Math.cos(a)), other, Math.sin(a) * squash);
        out.P.push(...add(p, g, size)); out.N.push(...unit(g)); out.V.push(1);
        out.L.push([Math.round((j / sides) * 254), plaited ? Math.round(clamp(0.03 + (i / (line.length - 1)) * 0.97) * 255) : 0, plaited ? 255 : 0]);
      }
      if (i) for (let j = 0; j < sides; j++) { const a = first + (i - 1) * (sides + 1) + j, b = a + sides + 1; out.T.push(a, a + 1, b, a + 1, b + 1, b); }
    });
  }
  return out;
}
/** Three strands wound into one plait that hangs from the tie, and small plaits beside it. */
export function plaits(level) {
  const lines = [], n = level ? 14 : 34;
  for (const k of [0, 1, 2]) {
    const line = [];
    for (let i = 0; i <= n; i++) {
      const v = i / n, a = v * Math.PI * 9 + (k * Math.PI * 2) / 3, fade = lerp(1, 0.55, v) * smooth(-0.05, 0.08, v), y = lerp(1.692, 1.33, v), z = v < 0.12 ? lerp(0.1, 0.142, v / 0.12) : lerp(0.145, 0.15, (v - 0.12) / 0.88);
      line.push([Math.sin(a) * 0.0125 * fade, y, z + Math.sin(a * 2) * 0.0062 * fade]);
    }
    lines.push({ line, r: (v) => lerp(0.0112, 0.0052, v) * (v > 0.97 ? 0.4 : 1) });
  }
  return tubes(lines, level ? 4 : 7, true);
}
/** Glasses: two rounded rims, a bridge and the arms back to the ears. */
export function glasses(level) {
  const lines = [], r = 0.00125, n = level ? 10 : 22;
  for (const s of [-1, 1]) {
    const ring = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(q), 3), 1 / 3), x = 0.0325 + c * k * 0.0225; ring.push([s * x, 1.632 + q * k * 0.0175, -0.1035 + 2.6 * Math.max(0, x - 0.02) ** 2 * 4]); }
    lines.push({ line: ring, r });
    lines.push({ line: [[s * 0.055, 1.6385, -0.0915], [s * 0.0735, 1.639, -0.076], [s * 0.0795, 1.639, -0.04], [s * 0.0805, 1.6385, 0.004], [s * 0.0805, 1.625, 0.024]], r: 0.0015 });
  }
  lines.push({ line: [[-0.0105, 1.6365, -0.1035], [-0.004, 1.6395, -0.1075], [0.004, 1.6395, -0.1075], [0.0105, 1.6365, -0.1035]], r });
  return tubes(lines, level ? 3 : 5, false);
}
void noise;
