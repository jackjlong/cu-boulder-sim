import { float, floor, Fn, mix, mx_noise_float, select, smoothstep, varyingProperty, vec3, vec4 } from "three/tsl";
import { BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, MeshStandardMaterial, type Node } from "three/webgpu";
import { column, zoneNames, type FigureMaterial } from "../people/figure.ts";
import type { Level } from "../people/pieces.ts";
import { bone, type Bone } from "../people/skeleton.ts";
import { pieces } from "../people/stock.ts";

// Helmets, hats, pads, instruments and pom-poms. Each is one shape on the resting body with the same corner data as the clothes in
// src/people/figure.ts, so it bends with its wearer and one draw covers everyone who has one.

type F = Node<"float">;
type P = [x: number, y: number, z: number];
/** What a corner is made of. The first five take the wearer's own colours. */
const stuff = { helmet: 20, brass: 21, black: 22, white: 23, cloth: 24, felt: 25, skinhead: 26, gold: 27, steel: 28 } as const;
type Stuff = keyof typeof stuff;
type Paint = "top" | "trim" | "bottom" | "bag";
type Weights = readonly [Bone, number][];

class Shape {
  readonly position: number[] = []; readonly normal: number[] = []; readonly bones: number[] = []; readonly weights: number[] = []; readonly kind: number[] = []; readonly index: number[] = [];
  private point(p: P, n: P, on: Weights, what: Stuff, paint: Paint, shade: number) {
    const l = Math.hypot(...n) || 1;
    this.position.push(...p);
    this.normal.push(Math.round((n[0] / l) * 127), Math.round((n[1] / l) * 127), Math.round((n[2] / l) * 127), 0);
    const pad = [0, 1, 2].map((i) => on[i] ?? on[0]);
    this.bones.push(...pad.map(([b]) => bone[b]), 0);
    this.weights.push(...[0, 1, 2].map((i) => Math.round((on[i]?.[1] ?? 0) * 255)), 0);
    this.kind.push(stuff[what], column[paint], 0, Math.round(shade * 255));
    return this.position.length / 3 - 1;
  }
  /** A smooth sheet of corners, `n` by `m`. Leaves out the squares `skip` names. */
  sheet(n: number, m: number, at: (u: number, v: number) => P, on: Weights | ((p: P) => Weights), what: Stuff | ((u: number, v: number) => Stuff), { paint = "bag" as Paint, shade = (() => 1) as (u: number, v: number, p: P) => number, skip = ((_u: number, _v: number) => false) as (u: number, v: number) => boolean } = {}) {
    const first = this.position.length / 3, e = 1e-3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const u = i / n, v = j / m, p = at(u, v), sub = (a: P, b: P) => a.map((x, k) => x - b[k]) as P;
      const du = sub(at(Math.min(1, u + e), v), at(Math.max(0, u - e), v)), dv = sub(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e)));
      const c: P = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
      this.point(p, c, typeof on === "function" ? on(p) : on, typeof what === "function" ? what(u, v) : what, paint, shade(u, v, p));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      if (skip((i + 0.5) / n, (j + 0.5) / m)) continue;
      const a = first + i * (m + 1) + j, b = a + m + 1;
      this.index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  /** Round tube along a line, with a radius for each point. */
  tube(line: P[], r: number | number[], on: Weights, what: Stuff, sides = 7, paint: Paint = "bag") {
    const radius = (i: number) => (typeof r === "number" ? r : r[i]);
    const frames = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = b.map((v, k) => v - a[k]) as P, l = Math.hypot(...d) || 1;
      const t = d.map((v) => v / l) as P, up: P = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const s: P = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], sl = Math.hypot(...s);
      const x = s.map((v) => v / sl) as P, y: P = [x[1] * t[2] - x[2] * t[1], x[2] * t[0] - x[0] * t[2], x[0] * t[1] - x[1] * t[0]];
      return { p, x, y };
    });
    const first = this.position.length / 3;
    frames.forEach(({ p, x, y }, i) => {
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = x.map((v, k) => v * c + y[k] * s) as P;
        this.point(p.map((v, k) => v + n[k] * radius(i)) as P, n, on, what, paint, 1);
      }
    });
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j < sides; j++) {
      const a = first + i * (sides + 1) + j, b = a + sides + 1;
      this.index.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  /** A carved piece from src/people, made `more` metres thicker. */
  piece(level: Level, more: number, what: Stuff) {
    const first = this.position.length / 3, n = level.position.length / 3;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { this.position.push(level.position[i * 3 + k] + level.normal[i * 3 + k] * more); this.normal.push(Math.round(level.normal[i * 3 + k] * 127)); }
      this.normal.push(0);
      for (let k = 0; k < 3; k++) { this.bones.push(level.bones[i * 4 + k]); this.weights.push(level.weights[i * 4 + k]); }
      this.bones.push(0); this.weights.push(0);
      this.kind.push(stuff[what], column.bag, 0, level.shade[i]);
    }
    for (const v of level.index) this.index.push(first + v);
  }
  /** Turned shape about an axis: pairs of distance along it and radius. */
  turned(from: P, axis: P, profile: [number, number][], on: Weights, what: Stuff | ((along: number) => Stuff), sides = 16, paint: Paint = "bag") {
    const l = Math.hypot(...axis), t = axis.map((v) => v / l) as P, up: P = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const s: P = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], sl = Math.hypot(...s), x = s.map((v) => v / sl) as P;
    const y: P = [x[1] * t[2] - x[2] * t[1], x[2] * t[0] - x[0] * t[2], x[0] * t[1] - x[1] * t[0]];
    const at = (v: number): [number, number] => { const f = v * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(f)), k = f - i; return [profile[i][0] + (profile[i + 1][0] - profile[i][0]) * k, profile[i][1] + (profile[i + 1][1] - profile[i][1]) * k]; };
    this.sheet(profile.length - 1, sides, (u, v) => {
      const [d, r] = at(u), a = v * Math.PI * 2, c = Math.cos(a) * r, q = Math.sin(a) * r;
      return [0, 1, 2].map((k) => from[k] + t[k] * d + x[k] * c + y[k] * q) as P;
    }, on, typeof what === "function" ? (u) => what(at(u)[0]) : what, { paint });
  }
  geometry(people: number) {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(Float32Array.from(this.position), 3));
    g.setAttribute("normal", new BufferAttribute(Int8Array.from(this.normal), 4, true));
    g.setAttribute("bones", new BufferAttribute(Uint8Array.from(this.bones), 4, true));
    g.setAttribute("weights", new BufferAttribute(Uint8Array.from(this.weights), 4, true));
    g.setAttribute("kind", new BufferAttribute(Uint8Array.from(this.kind), 4, true));
    g.setIndex(this.index);
    g.setAttribute("person", new InstancedBufferAttribute(new Float32Array(people), 1));
    g.instanceCount = 0;
    return g;
  }
}

const head: Weights = [["head", 1]], chest: Weights = [["chest", 1]];

function helmet() {
  const s = new Shape(), c: P = [0, 1.652, 0.006];
  // A shell round the skull, open at the face and flat at the neck.
  const at = (u: number, v: number): P => {
    const a = (u - 0.5) * Math.PI * 2, b = -0.72 + v * (Math.PI / 2 + 0.72), low = Math.max(0, -b);
    const k = Math.cos(b) * (1 - 0.05 * low);
    return [c[0] + Math.sin(a) * 0.121 * k, c[1] + Math.sin(b) * (b < 0 ? 0.155 : 0.132), c[2] + Math.cos(a) * 0.146 * k];
  };
  // u 0 and 1 meet at the face, at -z.
  const open = (u: number, v: number) => { const a = Math.abs(Math.abs(u - 0.5) * 2 - 1) * Math.PI, y = at(u, v)[1]; return y < 1.705 && a < (y < 1.585 ? 0.62 : 0.92); };
  s.sheet(32, 14, at, head, (u) => (Math.abs(u - 0.5) < 0.017 || Math.abs(u - 0.5) > 0.483 ? "cloth" : "helmet"), { skip: open, paint: "bag" });
  // Bars of the face mask, in the trim colour.
  const bar = (y: number, out: number, wide: number) => s.tube([-1, -0.72, -0.36, 0, 0.36, 0.72, 1].map((t): P => [Math.sin(t * 1.25) * wide, y, c[2] - 0.055 - Math.cos(t * 1.2) * out + 0.02]), 0.0058, head, "cloth", 5, "trim");
  bar(1.612, 0.112, 0.112); bar(1.578, 0.118, 0.11); bar(1.542, 0.112, 0.1);
  for (const x of [-0.034, 0.034]) s.tube([[x, 1.70, -0.137], [x, 1.66, -0.152], [x, 1.612, -0.156], [x, 1.542, -0.148]], 0.0055, head, "cloth", 5, "trim");
  return s;
}

function pads() {
  const s = new Shape();
  for (const k of [-1, 1]) {
    const on: Weights = k < 0 ? [["clavL", 0.45], ["chest", 0.4], ["armL", 0.15]] : [["clavR", 0.45], ["chest", 0.4], ["armR", 0.15]];
    s.sheet(14, 8, (u, v) => {
      const a = u * Math.PI * 2 * k, b = -0.35 + v * (Math.PI / 2 + 0.35), r = Math.cos(b);
      return [k * 0.158 + Math.sin(a) * 0.115 * r, 1.372 + Math.sin(b) * 0.118, 0.018 + Math.cos(a) * 0.128 * r];
    }, on, "cloth", { paint: "top", shade: (_u, v) => 0.72 + 0.28 * v });
  }
  return s;
}

function cowboy(band: Stuff) {
  const s = new Shape(), y0 = 1.712;
  // Brim, turned up at the sides.
  const brim = (r: number, a: number, up = 0): P => { const x = Math.sin(a) * (0.092 + 0.098 * r), z = Math.cos(a) * (0.115 + 0.092 * r) + 0.004; return [x, y0 + up + 0.052 * r * r * Math.pow(Math.abs(Math.sin(a)), 3) - 0.014 * r * Math.pow(Math.cos(a), 2), z]; };
  s.sheet(3, 26, (u, v) => brim(u, v * Math.PI * 2, 0.004), head, "felt");
  s.sheet(3, 26, (u, v) => brim(1 - u, v * Math.PI * 2, -0.003), head, "felt", { shade: () => 0.5 });
  const crown = (u: number, v: number): P => {
    const a = v * Math.PI * 2, h = Math.min(1, u * 1.35), top = Math.max(0, (u - 0.74) / 0.26), r = (1 - 0.17 * h) * (1 - top);
    const crease = -0.022 * top - 0.016 * Math.exp(-Math.pow(Math.sin(a) * r * 5, 2)) * h;
    return [Math.sin(a) * 0.094 * r, y0 + 0.118 * h + crease * (h > 0.8 ? 1 : 0), Math.cos(a) * 0.117 * r + 0.004];
  };
  s.sheet(12, 26, crown, head, (u) => (u > 0.04 && u < 0.2 ? band : "felt"));
  return s;
}

/** A cap over short hair: a round crown and a bent brim, in the trim colour. The one in src/people has no crown. */
function cap() {
  const s = new Shape(), y0 = 1.668;
  s.sheet(9, 24, (u, v) => {
    const a = v * Math.PI * 2, e = u * Math.PI / 2, r = Math.pow(Math.cos(e), 0.8), z = Math.cos(a);
    return [Math.sin(a) * 0.099 * r, y0 + (0.012 * Math.max(0, -z) - 0.02 * Math.max(0, z)) * (1 - u) + 0.112 * Math.sin(e), z * (z > 0 ? 0.134 : 0.112) * r];
  }, head, "cloth", { paint: "trim", shade: (_u, v) => (Math.abs(((v * 6) % 1) - 0.5) > 0.47 ? 0.75 : 1) });
  for (const [lift, shade] of [[0.002, 1], [-0.004, 0.45]] as const) s.sheet(4, 12, (u, v) => {
    const x = (v - 0.5) * 2, out = Math.sqrt(1 - x * x * 0.82);
    return [x * 0.086, y0 + 0.016 + lift - 0.024 * x * x - 0.016 * u, -0.112 * Math.sqrt(1 - x * x * 0.62) - 0.074 * u * out];
  }, head, "cloth", { paint: "trim", shade: () => shade });
  return s;
}

function trumpet() {
  const s = new Shape(), y = 1.578;
  s.tube([[0, y, -0.108], [0, y, -0.2], [0, y, -0.38]], 0.0065, chest, "brass");
  s.turned([0, y, -0.38], [0, 0.02, -1], [[0, 0.0075], [0.06, 0.012], [0.12, 0.022], [0.16, 0.039], [0.185, 0.062], [0.186, 0.06], [0.16, 0.036], [0.1, 0.012]], chest, "brass", 14);
  s.tube([[0, y - 0.045, -0.2], [0, y - 0.05, -0.17], [0, y - 0.085, -0.17], [0, y - 0.09, -0.21], [0, y - 0.09, -0.39], [0, y - 0.05, -0.42], [0, y, -0.4]], 0.0065, chest, "brass");
  for (const z of [-0.255, -0.283, -0.311]) s.tube([[0, y + 0.045, z], [0, y - 0.1, z]], 0.0125, chest, "brass", 8);
  return s;
}
function trombone() {
  const s = new Shape(), y = 1.575;
  s.tube([[0.02, y, -0.11], [0.02, y, -0.82], [0.02, y - 0.05, -0.86], [0.02, y - 0.1, -0.82], [0.02, y - 0.1, -0.15]], 0.0075, chest, "brass");
  s.tube([[0.02, y - 0.1, -0.15], [-0.06, y - 0.02, -0.05], [-0.1, y + 0.05, 0.02], [-0.12, y + 0.06, -0.06]], 0.009, chest, "brass");
  s.turned([-0.12, y + 0.06, -0.06], [0, 0, -1], [[0, 0.01], [0.2, 0.016], [0.34, 0.034], [0.42, 0.065], [0.46, 0.1], [0.461, 0.097], [0.42, 0.06], [0.3, 0.02]], chest, "brass", 16);
  return s;
}
/** The big horn that circles the player and opens over the head. */
function sousaphone() {
  const s = new Shape(), ring: P[] = [];
  for (let i = 0; i <= 18; i++) { const a = -0.55 + (i / 18) * 5.6; ring.push([0.02 + Math.cos(a) * 0.3 * (1 + 0.02 * i / 18), 1.27 + Math.sin(a) * 0.36, 0.02 + 0.2 * Math.sin(a * 0.5 - 0.4)]); }
  s.tube(ring, ring.map((_, i) => 0.026 + 0.022 * (i / 18)), chest, "brass", 9);
  const last = ring.at(-1)!;
  s.tube([last, [last[0] - 0.12, 1.35, last[2] + 0.06], [-0.34, 1.62, 0.17], [-0.27, 1.86, 0.16], [-0.17, 1.97, 0.06]], [0.048, 0.052, 0.058, 0.066, 0.074], chest, "brass", 10);
  s.turned([-0.17, 1.97, 0.08], [0.04, 0.08, -1], [[0, 0.074], [0.1, 0.085], [0.2, 0.115], [0.27, 0.17], [0.32, 0.25], [0.345, 0.325], [0.347, 0.32], [0.31, 0.21], [0.24, 0.12], [0.1, 0.07]], chest, "brass", 26);
  s.tube([[0.02, 1.555, -0.115], [0.09, 1.5, -0.22], [0.18, 1.4, -0.2], [0.27, 1.25, -0.08]], 0.011, chest, "brass");
  return s;
}
const strapped = (s: Shape, y: number) => { for (const k of [-1, 1]) s.tube([[k * 0.09, 1.455, 0.09], [k * 0.105, 1.49, 0.0], [k * 0.115, 1.38, -0.13], [k * 0.12, y, -0.19]], 0.015, chest, "steel", 5); };
function snareDrum() {
  const s = new Shape();
  s.turned([0, 0.88, -0.36], [0, 1, 0], [[0, 0.001], [0, 0.178], [0.02, 0.182], [0.021, 0.178], [0.2, 0.178], [0.205, 0.184], [0.232, 0.184], [0.234, 0.176], [0.23, 0.001]], [["pelvis", 0.5], ["chest", 0.5]], (d) => (d > 0.228 ? "white" : d < 0.022 || d > 0.2 ? "steel" : "black"), 20);
  strapped(s, 1.1);
  for (const k of [-1, 1]) { const b: Weights = [[k < 0 ? "handL" : "handR", 1]]; s.tube([[k * 0.5, 0.96, -0.02], [k * 0.53, 0.88, -0.22], [k * 0.54, 0.84, -0.34]], [0.008, 0.007, 0.006], b, "gold", 5); }
  return s;
}
function bigDrum() {
  const s = new Shape();
  s.turned([-0.2, 1.1, -0.47], [1, 0, 0], [[0, 0.001], [0, 0.3], [0.004, 0.335], [0.04, 0.34], [0.041, 0.328], [0.36, 0.328], [0.361, 0.34], [0.396, 0.335], [0.4, 0.3], [0.4, 0.001]], [["pelvis", 0.4], ["chest", 0.6]], (d) => (d < 0.003 || d > 0.397 ? "white" : d < 0.0405 || d > 0.3605 ? "gold" : "black"), 26);
  strapped(s, 1.2);
  for (const k of [-1, 1]) { const b: Weights = [[k < 0 ? "handL" : "handR", 1]]; s.tube([[k * 0.52, 0.93, -0.02], [k * 0.53, 0.88, -0.15]], 0.009, b, "gold", 5); s.turned([k * 0.53, 0.89, -0.13], [0, -0.35, -1], [[0, 0.001], [0.01, 0.022], [0.035, 0.032], [0.06, 0.022], [0.07, 0.001]], b, "white", 8); }
  return s;
}

function pompoms(colour: Stuff) {
  const s = new Shape();
  for (const k of [-1, 1]) {
    const b: Weights = [[k < 0 ? "handL" : "handR", 1]], c: P = [k * 0.525, 0.91, -0.02];
    // A ball of strips: a lumpy sphere with long and short rays.
    s.sheet(16, 11, (u, v) => {
      const a = u * Math.PI * 2, e = (v - 0.5) * Math.PI, i = Math.round(u * 16) % 16, j = Math.round(v * 11), r = 0.105 + 0.052 * (((i * 7 + j * 5) % 3) / 2) * Math.cos(e) + 0.018 * Math.sin(i * 3.7 + j * 2.1);
      return [c[0] + Math.sin(a) * Math.cos(e) * r, c[1] + Math.sin(e) * r, c[2] + Math.cos(a) * Math.cos(e) * r];
    }, b, colour, { shade: (u, v) => 0.55 + 0.45 * ((Math.round(u * 16) * 7 + Math.round(v * 11) * 5) % 3) / 2 });
  }
  return s;
}
function skirt() {
  const s = new Shape();
  s.sheet(5, 40, (u, v) => {
    const a = v * Math.PI * 2, fold = 0.006 * Math.cos(a * 20) * u;
    return [Math.sin(a) * (0.152 + 0.075 * u + fold), 1.035 - 0.27 * u, Math.cos(a) * (0.118 + 0.085 * u + fold) + 0.012];
  }, (p) => { const low = Math.max(0, (0.98 - p[1]) / 0.27), side = Math.max(-1, Math.min(1, p[0] / 0.12)); return [["pelvis", 1 - 0.45 * low], ["thighL", 0.225 * low * (1 - side)], ["thighR", 0.225 * low * (1 + side)]]; },
  (u) => (u > 0.85 ? "gold" : u > 0.7 ? "white" : "black"));
  return s;
}
/** Work gloves: the carved hands a little thicker, with a cuff that stands off the wrist. */
function gloves() {
  const s = new Shape(), hands = pieces.get("m-hands")!.levels[1]!;
  s.piece(hands, 0.006, "gold");
  for (const k of [-1, 1]) {
    // The cuff runs from the heel of the hand up the forearm.
    const a: P = [k * 0.473, 0.968, -0.006], b: P = [k * 0.446, 1.026, -0.001], on: Weights = k < 0 ? [["foreL", 0.6], ["handL", 0.4]] : [["foreR", 0.6], ["handR", 0.4]];
    s.turned(a, b.map((v, i) => v - a[i]) as P, [[0, 0.036], [0.014, 0.041], [0.045, 0.051], [0.068, 0.058], [0.07, 0.055], [0.04, 0.047]], on, "gold", 14);
  }
  return s;
}
/** A flag's pole, held upright. The cloth is drawn by src/gameday/props.ts. */
function pole() {
  const s = new Shape();
  s.tube([[0.02, 0.75, -0.36], [0.02, 3.6, -0.36]], 0.016, [["chest", 1]], "white", 7);
  return s;
}

export const gears = {
  helmet, pads, cap, trumpet, trombone, sousaphone, snareDrum, bigDrum, skirt, pole, gloves,
  bandHat: () => cowboy("white"), blackHat: () => cowboy("felt"), pompoms: () => pompoms("gold"),
};
export type Gear = keyof typeof gears;
export const gearGeometry = (name: Gear, people: number) => gears[name]().geometry(people);

// The figure's own numbers for the picture, by the names src/people/figure.ts gives them.
const restAt = varyingProperty("vec4", "vPersonRest").xyz;
const paintOf = varyingProperty("vec4", "vPersonPaint");
const about = varyingProperty("vec4", "vPersonAbout");

/** Everything in `gears`. `figure` is a material of the cast that wears it: the two share places and poses. */
export function gearMaterial(figure: FigureMaterial) {
  const zone = floor(about.x.add(0.5)), is = (name: Stuff) => zone.equal(stuff[name]);
  const colour = Fn(() => {
    const out = paintOf.rgb.toVar();
    const fixed: [Stuff, Node<"vec3">][] = [["brass", vec3(0.76, 0.5, 0.17)], ["black", vec3(0.016, 0.016, 0.018)], ["white", vec3(0.74, 0.74, 0.71)], ["felt", vec3(0.012, 0.012, 0.014)], ["gold", vec3(0.68, 0.42, 0.07)], ["steel", vec3(0.5, 0.51, 0.52)]];
    for (const [name, value] of fixed) out.assign(select(is(name), value, out));
    // Cloth keeps a little of its weave.
    out.mulAssign(select(is("cloth").or(is("felt")), mx_noise_float(restAt.mul(120)).mul(0.08).add(1), float(1)));
    return vec4(out.mul(about.y.mul(0.5).add(0.5)), 1);
  })();
  return Object.assign(new MeshStandardMaterial({ side: DoubleSide }), {
    positionNode: figure.positionNode, colorNode: colour, aoNode: about.y,
    roughnessNode: select(is("helmet"), 0.24, select(is("brass"), 0.22, select(is("steel"), 0.35, select(is("black"), 0.4, 0.85)))) as F,
    metalnessNode: select(is("brass"), 0.92, select(is("steel"), 0.7, 0)) as F,
  });
}

/** Marks for `Look.pattern` and `Look.denim` that the campus clothes do not have. */
export const cut = { stripes: 5, band: 6, jersey: 7, squad: 8, pants: 5, black: 6 } as const;

/** Paints uniforms over the clothes of a cast. Officials get upright stripes, the band its gold front, players plain team colours. */
export function dressUp(figure: FigureMaterial) {
  const plain = figure.colorNode as Node<"vec4">;
  const named = (name: string) => floor(about.x.add(0.5)).equal(zoneNames.indexOf(name));
  figure.colorNode = Fn(() => {
    const out = plain.toVar(), p = restAt, ax = p.x.abs(), mark = floor(paintOf.w.add(0.5)).toVar(), base = paintOf.rgb;
    const line = (d: F, half: number, soft = 0.002) => smoothstep(half + soft, half - soft, d.abs()) as unknown as F;
    // Metres along the arm from the shoulder.
    const sleeve = ax.sub(0.172).mul(0.574).sub(p.y.sub(1.408).mul(0.819)).toVar();
    const arm = smoothstep(0.0, 0.02, ax.sub(0.185).add(p.y.sub(1.25).mul(0.3).clamp(-0.03, 0.03)));
    const light = about.y.mul(0.45).add(0.55), white = vec3(0.68, 0.68, 0.66), ink = vec3(0.014, 0.014, 0.016), gold = vec3(0.5, 0.35, 0.13), silver = vec3(0.42, 0.43, 0.45);
    const top = named("top"), bottom = named("bottom");
    const upright = p.x.mul(18).add(0.25).fract().sub(0.5).abs();
    const around = sleeve.mul(15).fract().sub(0.5).abs();
    const striped = mix(ink, white, smoothstep(0.23, 0.27, mix(upright, around, arm)));
    // White sleeves, black sides and a gold front that narrows to the neck.
    const v = p.y.sub(0.95), front = smoothstep(0.02, -0.02, p.z);
    const panel = smoothstep(0.004, -0.004, ax.sub(float(0.145).sub(v.mul(0.24)))).mul(front);
    const slash = line(p.x.add(p.y.sub(1.24).mul(0.62)) as unknown as F, 0.03, 0.003).mul(front), seam = line(p.x.add(p.y.sub(1.24).mul(0.62)) as unknown as F, 0.045, 0.003).mul(front);
    const chest = mix(mix(mix(ink, gold, panel), ink, seam), silver, slash);
    const cuff = smoothstep(0.36, 0.37, sleeve);
    const band = mix(chest, mix(white, ink, cuff), arm);
    // Dark shirts take white bands and white shirts take red ones. Shirts are tucked in, so below the belt they are trousers.
    const pale = smoothstep(0.2, 0.3, base.y), crimson = vec3(0.3, 0.018, 0.024), contrast = mix(white, crimson, pale);
    const bands = line(sleeve.sub(0.125) as unknown as F, 0.012).add(line(sleeve.sub(0.165) as unknown as F, 0.012)).mul(arm).clamp(0, 1), waist = smoothstep(0.991, 0.988, p.y).mul(arm.oneMinus()), belt = line(p.y.sub(0.99) as unknown as F, 0.016).mul(arm.oneMinus());
    const jersey = mix(mix(mix(base, contrast, bands), mix(vec3(0.434, 0.266, 0.065), base, pale), waist), ink, belt);
    const squad = mix(ink, gold, smoothstep(0.003, -0.003, ax.mul(0.7).add(1.2).sub(p.y).abs().sub(0.018)));
    const knee = smoothstep(0.4, 0.396, p.y), side = line(p.z.sub(0.012) as unknown as F, 0.017).mul(smoothstep(0.1, 0.13, ax));
    const pants = mix(mix(base, mix(ink, vec3(0.3, 0.018, 0.024), smoothstep(0.5, 0.6, base.z)), side), white, knee);
    const cloth = select(mark.equal(cut.stripes), striped, select(mark.equal(cut.band), band, select(mark.equal(cut.jersey), jersey, squad)));
    out.assign(select(top.and(mark.greaterThan(4.5)), vec4(cloth.mul(light), 1), out));
    out.assign(select(bottom.and(mark.greaterThan(4.5)), vec4(select(mark.equal(cut.pants), pants, ink).mul(light), 1), out));
    return out;
  })();
  figure.needsUpdate = true;
}
