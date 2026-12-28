import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D } from "three";
import type { Elevation, Ring } from "../site.ts";
import map from "./map.json" with { type: "json" };

// Parked cars. Two plain shapes, a sedan and a wagon on higher wheels, and no maker's badge. The front looks along +x.

type P = readonly [x: number, y: number, z: number];
/** One slice of the lower body: place, half width, sill, shoulder. */
type Slice = readonly [x: number, half: number, low: number, high: number];
interface Shape {
  slices: readonly Slice[];
  /** The cabin from the side: foot and top of the back window, then of the windscreen. */
  cabin: readonly [back: number, backTop: number, frontTop: number, front: number, top: number];
  axles: readonly [number, number];
  tyre: number;
}
const sedan: Shape = {
  slices: [[-2.32, 0.62, 0.5, 0.74], [-2.26, 0.8, 0.36, 0.95], [-2, 0.885, 0.27, 1.01], [-1.35, 0.915, 0.21, 1], [0, 0.92, 0.2, 0.96], [0.95, 0.915, 0.21, 0.93], [1.6, 0.9, 0.23, 0.86], [2.05, 0.86, 0.26, 0.77], [2.28, 0.76, 0.34, 0.67], [2.34, 0.56, 0.42, 0.58]],
  cabin: [-1.72, -0.98, 0.12, 1.02, 1.44], axles: [-1.36, 1.38], tyre: 0.33,
};
const wagon: Shape = {
  slices: [[-2.28, 0.7, 0.55, 0.9], [-2.24, 0.86, 0.42, 1.1], [-2.05, 0.92, 0.33, 1.13], [-1.35, 0.945, 0.28, 1.12], [0, 0.95, 0.27, 1.08], [0.95, 0.945, 0.28, 1.06], [1.6, 0.93, 0.3, 1.02], [2.05, 0.89, 0.33, 0.93], [2.25, 0.8, 0.4, 0.8], [2.31, 0.6, 0.48, 0.7]],
  cabin: [-2.12, -1.82, 0.1, 0.98, 1.72], axles: [-1.36, 1.4], tyre: 0.36,
};

const GLASS = [0.018, 0.022, 0.026], RUBBER = [0.012, 0.012, 0.013], RIM = [0.33, 0.34, 0.35], RED = [0.3, 0.012, 0.01], LAMP = [0.62, 0.62, 0.6], PLASTIC = [0.03, 0.03, 0.032];

/** The painted skin, and everything else with its own colours. */
export function carShape({ slices, cabin: [back, backTop, frontTop, front, top], axles, tyre }: Shape) {
  const skin: number[] = [], rest: number[] = [], tint: number[] = [];
  const tri = (into: number[], a: P, b: P, c: P) => into.push(...a, ...b, ...c);
  /** Corners run counter-clockwise as seen from outside on the +z side. The other side is its mirror. */
  const both = (into: number[], a: P, b: P, c: P, d: P, colour?: number[]) => {
    const m = ([x, y, z]: P): P => [x, y, -z];
    tri(into, a, b, c); tri(into, a, c, d);
    tri(into, m(a), m(c), m(b)); tri(into, m(a), m(d), m(c));
    if (colour) for (let i = 0; i < 12; i++) tint.push(...colour);
  };
  const ring = ([x, w, low, high]: Slice): P[] => {
    const waist = low + (high - low) * 0.55;
    return [[x, low, w * 0.86], [x, low + 0.07, w * 0.97], [x, waist, w], [x, high - 0.06, w * 0.965], [x, high, w * 0.88], [x, high + 0.028, w * 0.45], [x, high + 0.036, 0]];
  };
  for (let i = 1; i < slices.length; i++) {
    const [a, b] = [ring(slices[i - 1]), ring(slices[i])];
    for (let k = 1; k < a.length; k++) both(skin, a[k - 1], b[k - 1], b[k], a[k]);
  }
  for (const [slice, way] of [[slices[0], -1], [slices.at(-1)!, 1]] as const) {
    const r = ring(slice);
    for (let k = 1; k < r.length; k++) {
      const [p, q]: P[] = [[r[k - 1][0], r[k - 1][1], 0], [r[k][0], r[k][1], 0]];
      if (way > 0) both(skin, p, q, r[k], r[k - 1]); else both(skin, p, r[k - 1], r[k], q);
    }
  }
  const belt = (x: number) => { const i = Math.max(1, slices.findIndex((s) => s[0] >= x)), [a, b] = [slices[i - 1], slices[i]], t = (x - a[0]) / (b[0] - a[0]); return a[3] + (b[3] - a[3]) * t; };
  const [foot, roof] = [0.8, 0.6];
  // Cabin: roof and pillars in paint, and panes a little proud of them.
  const c: Record<string, P> = { a: [back, belt(back) - 0.02, foot], b: [front, belt(front) - 0.02, foot], c: [frontTop, top - 0.03, roof], d: [backTop, top - 0.03, roof] };
  both(skin, c.a, c.b, c.c, c.d);
  both(skin, c.d, c.c, [frontTop, top, roof * 0.6], [backTop, top, roof * 0.6]);
  both(skin, [backTop, top, roof * 0.6], [frontTop, top, roof * 0.6], [frontTop, top + 0.015, 0], [backTop, top + 0.015, 0]);
  both(skin, c.b, [front, belt(front), 0], [frontTop, top + 0.01, 0], c.c);
  both(skin, [back, belt(back), 0], c.a, c.d, [backTop, top + 0.01, 0]);
  const pane = (x: number, up: number): P => {
    const low = belt(x) + 0.05, high = top - 0.09, y = low + (high - low) * up, t = (y - belt(x)) / (top - 0.03 - belt(x));
    return [x, y, foot + (roof - foot) * t + 0.012];
  };
  const edge = (from: number, to: number, up: number) => from + (to - from) * (0.1 + up * 0.8);
  const middle = (frontTop + backTop) / 2 + 0.08;
  both(rest, pane(edge(back, backTop, 0) + 0.12, 0), pane(middle - 0.04, 0), pane(middle - 0.04, 1), pane(edge(back, backTop, 1) + 0.1, 1), GLASS);
  both(rest, pane(middle + 0.04, 0), pane(edge(front, frontTop, 0) - 0.12, 0), pane(edge(front, frontTop, 1) - 0.08, 1), pane(middle + 0.04, 1), GLASS);
  const slope = (x0: number, x1: number, t: number, z: number, out: number): P => [x0 + (x1 - x0) * t + out, belt(x0) + (top - belt(x0)) * t + 0.014, z];
  both(rest, slope(front, frontTop, 0.08, 0.7, 0.012), slope(front, frontTop, 0.08, 0, 0.012), slope(front, frontTop, 0.9, 0, 0.012), slope(front, frontTop, 0.9, 0.55, 0.012), GLASS);
  both(rest, slope(back, backTop, 0.1, 0, -0.012), slope(back, backTop, 0.1, 0.68, -0.012), slope(back, backTop, 0.88, 0.54, -0.012), slope(back, backTop, 0.88, 0, -0.012), GLASS);
  // Lamps, bumpers and plates.
  const [first, , tail] = slices, nose = slices.at(-2)!;
  both(rest, [nose[0] - 0.13, nose[3] - 0.02, nose[1] * 1.045], [nose[0] + 0.045, nose[3] - 0.08, nose[1] * 0.8], [nose[0] + 0.045, nose[3] - 0.2, nose[1] * 0.8], [nose[0] - 0.13, nose[3] - 0.17, nose[1] * 1.07], LAMP);
  both(rest, [first[0] + 0.03, tail[3] - 0.09, first[1] * 1.12], [tail[0] - 0.08, tail[3] - 0.07, tail[1] * 0.972], [tail[0] - 0.08, tail[3] - 0.25, tail[1] * 0.985], [first[0] + 0.03, tail[3] - 0.26, first[1] * 1.12], RED);
  both(rest, [nose[0] + 0.066, nose[2] + 0.02, 0], [nose[0] + 0.066, nose[2] + 0.14, 0], [nose[0] + 0.052, nose[2] + 0.14, nose[1] * 0.68], [nose[0] + 0.052, nose[2] + 0.02, nose[1] * 0.68], PLASTIC);
  both(rest, [axles[0] + 0.4, 0.2, 0.86], [axles[1] - 0.4, 0.2, 0.86], [axles[1] - 0.4, slices[4][2] + 0.08, 0.915], [axles[0] + 0.4, slices[4][2] + 0.08, 0.915], PLASTIC);
  for (const x of axles) {
    const at = (r: number, i: number, z: number): P => [x + Math.cos((i / 18) * Math.PI * 2) * r, tyre + Math.sin((i / 18) * Math.PI * 2) * r, z];
    const side = slices[4][1];
    for (let i = 0; i < 18; i++) {
      both(rest, at(0, 0, side + 0.004), at(tyre + 0.07, i, side + 0.004), at(tyre + 0.07, i + 1, side + 0.004), at(0, 0, side + 0.004), PLASTIC);
      both(rest, at(tyre * 0.6, i, side + 0.016), at(tyre, i, side + 0.012), at(tyre, i + 1, side + 0.012), at(tyre * 0.6, i + 1, side + 0.016), RUBBER);
      both(rest, at(0, 0, side + 0.006), at(tyre * 0.6, i, side + 0.018), at(tyre * 0.6, i + 1, side + 0.018), at(0, 0, side + 0.006), i % 3 === 2 ? PLASTIC : RIM);
      both(rest, at(tyre, i, side - 0.2), at(tyre, i + 1, side - 0.2), at(tyre, i + 1, side + 0.012), at(tyre, i, side + 0.012), RUBBER);
    }
  }
  const body = new BufferGeometry();
  body.setAttribute("position", new Float32BufferAttribute(skin, 3));
  body.computeVertexNormals();
  smooth(body, 0.75);
  const parts = new BufferGeometry();
  parts.setAttribute("position", new Float32BufferAttribute(rest, 3));
  parts.setAttribute("color", new Float32BufferAttribute(tint, 3));
  parts.computeVertexNormals();
  return { body, parts };
}

/** Joins the normals of corners that share a place and nearly a direction, so panels curve and creases stay. */
function smooth(geometry: BufferGeometry, least: number) {
  const { array: p } = geometry.getAttribute("position"), { array: n } = geometry.getAttribute("normal");
  const at = new Map<string, number[]>();
  for (let i = 0; i < p.length; i += 3) {
    const key = [p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 500)).join();
    (at.get(key) ?? at.set(key, []).get(key)!).push(i);
  }
  const out = new Float32Array(n.length);
  for (const list of at.values())
    for (const i of list) {
      const sum = [0, 0, 0];
      for (const j of list) if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > least) for (let k = 0; k < 3; k++) sum[k] += n[j + k];
      const size = Math.hypot(...sum) || 1;
      for (let k = 0; k < 3; k++) out[i + k] = sum[k] / size;
    }
  geometry.setAttribute("normal", new Float32BufferAttribute(out, 3));
}

const colours = [0xd9dbdc, 0x15171a, 0x8f979c, 0x50575d, 0x2a4467, 0x6d1f1d, 0xe6e4de, 0x2f4038, 0x7d6f5d, 0x1f2b3a];

export function createCars(ground: Elevation) {
  const group = new Object3D(), low: Ring[] = [];
  const paint = new MeshStandardMaterial({ roughness: 0.32, metalness: 0.25 }), other = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
  [sedan, wagon].forEach((shape, which) => {
    const { body, parts } = carShape(shape);
    const own = map.cars.filter(([, , , n]) => (n % 10 < 5 ? 0 : 1) === which);
    const meshes = [new InstancedMesh(body, paint, own.length), new InstancedMesh(parts, other, own.length)];
    own.forEach(([a, b, turn, n], i) => {
      const [x, z, yaw] = [a / 100, b / 100, (turn * Math.PI) / 180];
      const [dx, dz] = [Math.cos(yaw), Math.sin(yaw)];
      // The car stands on the slope of the street.
      const rise = (ground(x + dx * 1.4, z + dz * 1.4) - ground(x - dx * 1.4, z - dz * 1.4)) / 2.8;
      const lean = (ground(x - dz * 0.75, z + dx * 0.75) - ground(x + dz * 0.75, z - dx * 0.75)) / 1.5;
      const matrix = new Matrix4().set(dx, -dx * rise - -dz * lean, -dz, x, rise, 1, lean, ground(x, z), dz, -dz * rise - dx * lean, dx, z, 0, 0, 0, 1);
      for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
      meshes[0].setColorAt(i, new Color(colours[Math.floor(n / 10) % colours.length]));
      low.push([[-2.3, -0.9], [2.3, -0.9], [2.3, 0.9], [-2.3, 0.9]].map(([u, v]) => ({ x: x + dx * u - dz * v, z: z + dz * u + dx * v })));
    });
    for (const mesh of meshes) {
      mesh.name = "hill-cars";
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  });
  return { group, low };
}
