import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  Path,
  Quaternion,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { concrete, leaves, metal, mulch, plain } from "./surfaces/index.ts";

// The Lodge's bicycle row and its street sign, in campus metres on a ground plane at y = 0.
// The black hoops and the closely parked bikes follow a photograph of the pool lawn. Their number,
// the sign and its planting are illustrative. The sign is an original design.
const RACKS = { x: 1400, z: 592, gap: 1.1, count: 5 };
const SIGN = { x: 1396, z: 566 };

const box = (x0: number, x1: number, z0: number, z1: number) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Outlines that stop the walker, as [x, z] corners: the row of racks with its bikes, then the sign. */
export const arrivalRings: number[][][] = [
  box(RACKS.x - 2.85, RACKS.x + 2.85, RACKS.z - 0.95, RACKS.z + 0.95),
  box(SIGN.x - 1.8, SIGN.x + 1.8, SIGN.z - 0.27, SIGN.z + 0.27),
];

const UP = new Vector3(0, 1, 0);
const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);

/** Pieces of one finish. Each piece is painted with a vertex color, so the finish is one draw. */
class Batch {
  parts: BufferGeometry[] = [];
  add(source: BufferGeometry, hex = 0xffffff) {
    const piece = source.index ? source.toNonIndexed() : source;
    piece.deleteAttribute("uv");
    const { r, g, b } = new Color(hex);
    const count = piece.getAttribute("position").count;
    piece.setAttribute("color", new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
    this.parts.push(piece);
    return piece;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex?: number) {
    return this.add(new BoxGeometry(w, h, d).translate(x, y, z), hex);
  }
  /** A straight bar. Ends are open unless `capped`, because most of them run into a joint. */
  bar(a: Vector3, b: Vector3, r: number, hex: number, capped = false, end = r) {
    const axis = b.clone().sub(a), long = axis.length();
    const turn = new Quaternion().setFromUnitVectors(UP, axis.normalize());
    const middle = a.clone().lerp(b, 0.5);
    return this.add(new CylinderGeometry(end, r, long, 6, 1, !capped).applyQuaternion(turn).translate(middle.x, middle.y, middle.z), hex);
  }
  mesh(name: string, material: Material) {
    const mesh = new Mesh(mergeGeometries(this.parts), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

const BLACK = 0x25272a, SILVER = 0xb3b5b2, RUBBER = 0x232426, CHARCOAL = 0x2b2e31, IVORY = 0xf1ece0, CEDAR = 0xb8703a;

type Bike = { paint: number; saddle: number; wheel: number; upright?: boolean; basket?: boolean };

/** One bicycle rolling toward +x with both tires on y = 0. `park` then moves its pieces into place. */
function bicycle(shiny: Batch, matte: Batch, spokes: number[], { paint, saddle, wheel, upright, basket }: Bike, park: (g: BufferGeometry) => void, parkPoint: (p: Vector3) => Vector3) {
  const from = [shiny.parts.length, matte.parts.length];
  const tire = 0.019, axle = wheel + tire;
  const rear = v(-0.52, axle), front = v(0.54, axle), crank = v(-0.09, 0.285);
  const seat = v(-0.25, saddle - 0.14), low = v(0.4, 0.68), top = v(0.365, 0.81);
  for (const hub of [rear, front]) {
    matte.add(new TorusGeometry(wheel, tire, 5, 20).translate(hub.x, hub.y, 0), RUBBER);
    shiny.add(new TorusGeometry(wheel - 0.023, 0.009, 3, 20).translate(hub.x, hub.y, 0), SILVER);
    shiny.bar(v(hub.x, axle, -0.05), v(hub.x, axle, 0.05), 0.02, SILVER, true);
    // Crossed spokes run from alternate sides of the hub.
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, b = a + (i % 4 < 2 ? 0.9 : -0.9), side = i % 2 ? 0.03 : -0.03;
      for (const p of [v(hub.x + Math.cos(b) * 0.02, axle + Math.sin(b) * 0.02, side), v(hub.x + Math.cos(a) * (wheel - 0.025), axle + Math.sin(a) * (wheel - 0.025))])
        spokes.push(...parkPoint(p).toArray());
    }
  }
  // Main frame, with paired stays around the rear wheel and a raked fork.
  shiny.bar(crank, seat, 0.016, paint);
  shiny.bar(crank, low, 0.02, paint);
  shiny.bar(upright ? v(-0.16, 0.5) : v(-0.235, saddle - 0.2), upright ? low : top, 0.016, paint);
  shiny.bar(low, top, 0.021, paint, true);
  for (const s of [-1, 1]) {
    shiny.bar(v(rear.x, axle, s * 0.055), v(crank.x, crank.y, s * 0.025), 0.009, paint);
    shiny.bar(v(rear.x, axle, s * 0.055), v(-0.225, saddle - 0.22, s * 0.014), 0.008, paint);
    shiny.bar(v(front.x, axle, s * 0.052), v(low.x, low.y, s * 0.035), 0.011, paint);
    // Cranks stand level and opposite, with the pedals outside them.
    const foot = v(crank.x + s * 0.165, crank.y, s * 0.065);
    shiny.bar(v(crank.x, crank.y, s * 0.065), foot, 0.009, SILVER);
    matte.box(0.085, 0.02, 0.075, foot.x, foot.y, s * 0.11, BLACK);
  }
  shiny.bar(v(crank.x, crank.y, 0.045), v(crank.x, crank.y, 0.052), 0.088, 0x55585a, true);
  // Both runs of the chain.
  for (const s of [-1, 1]) matte.box(0.44, 0.011, 0.007, (rear.x + crank.x) / 2, (axle + crank.y) / 2 + s * 0.058, 0.05, 0x3a3936);
  shiny.bar(seat, v(-0.28, saddle - 0.02), 0.013, SILVER);
  // Saddle: a wide tail under a tapering nose.
  matte.add(new CylinderGeometry(0.028, 0.075, 0.27, 6).rotateZ(-Math.PI / 2).scale(1, 0.42, 1).translate(-0.235, saddle, 0), BLACK);
  // Bars: flat for a town bike, swept back and higher for an upright one.
  const height = upright ? 1.03 : 0.95, clamp = v(upright ? 0.33 : 0.39, height);
  shiny.bar(top, clamp, 0.014, SILVER);
  for (const s of [-1, 1]) {
    const bend = v(clamp.x + 0.01, height + 0.015, s * 0.17), grip = v(clamp.x - (upright ? 0.15 : 0.03), height + 0.015, s * 0.28);
    shiny.bar(clamp, bend, 0.011, SILVER);
    matte.bar(bend, grip, 0.016, BLACK, true);
  }
  matte.box(0.02, 0.045, 0.045, -0.3, saddle - 0.09, 0, 0xa3241c);
  if (basket) {
    const x = clamp.x + 0.2, y = 0.9;
    matte.box(0.25, 0.012, 0.3, x, y - 0.1, 0, 0x8a6a42);
    for (const s of [-1, 1]) {
      matte.box(0.25, 0.2, 0.012, x, y, s * 0.15, 0x9a784c);
      matte.box(0.012, 0.2, 0.3, x + s * 0.125, y, 0, 0x9a784c);
    }
  }
  for (const piece of [...shiny.parts.slice(from[0]), ...matte.parts.slice(from[1])]) park(piece);
}

function bicycleRow(shiny: Batch, matte: Batch, spokes: number[]) {
  // One entry for each hoop: the bike on its west side, then on its east side.
  const bikes: (Bike | null)[][] = [
    [{ paint: 0x2f6f86, saddle: 0.94, wheel: 0.32 }, null],
    [{ paint: 0x33363a, saddle: 0.99, wheel: 0.325 }, { paint: 0xa33a2a, saddle: 0.92, wheel: 0.315 }],
    [null, { paint: 0xd9d5c8, saddle: 0.9, wheel: 0.32, upright: true, basket: true }],
    [{ paint: 0x4f6b46, saddle: 0.97, wheel: 0.32 }, null],
    [null, { paint: 0x2c4670, saddle: 0.95, wheel: 0.325 }],
  ];
  bikes.forEach((pair, i) => {
    const x = RACKS.x + (i - (RACKS.count - 1) / 2) * RACKS.gap;
    const hoop = [[-0.08, -0.4], [0.62, -0.4], [0.79, -0.34], [0.85, -0.2], [0.85, 0.2], [0.79, 0.34], [0.62, 0.4], [-0.08, 0.4]];
    const curve = new CatmullRomCurve3(hoop.map(([y, z]) => v(x, y, RACKS.z + z)), false, "catmullrom", 0.35);
    shiny.add(new TubeGeometry(curve, 18, 0.025, 7), BLACK);
    for (const s of [-1, 1]) {
      shiny.add(new CylinderGeometry(0.07, 0.07, 0.012, 10).translate(x, 0.006, RACKS.z + s * 0.4), BLACK);
      for (const b of [-1, 1]) shiny.add(new CylinderGeometry(0.009, 0.009, 0.01, 5).translate(x + b * 0.048, 0.016, RACKS.z + s * 0.4), SILVER);
    }
    pair.forEach((bike, n) => {
      if (!bike) return;
      // Neighbours face opposite ways so their handlebars pass, and each leans on its hoop.
      const side = n ? 1 : -1, heading = side * (Math.PI / 2) + (((i * 7) % 5) - 2) * 0.012;
      const lean = side * 0.1, shift = side * 0.17, along = (((i * 3 + n) % 4) - 1.5) * 0.03;
      bicycle(shiny, matte, spokes, bike,
        (g) => g.rotateY(heading).rotateZ(lean).translate(x + shift, 0, RACKS.z + along),
        (p) => p.applyAxisAngle(UP, heading).applyAxisAngle(v(0, 0, 1), lean).add(v(x + shift, 0, RACKS.z + along)));
    });
  });
}

type Outline = { width: number; shape: Shape };
/** Plain block capitals one unit high, drawn here so that no font is needed. */
function capital(letter: string): Outline {
  const s = 0.19;
  const poly = (width: number, points: number[][]) => ({ width, shape: new Shape().setFromPoints(points.map(([x, y]) => new Vector2(x, y))) });
  if (letter === "L") return poly(0.56, [[0, 0], [0.56, 0], [0.56, s], [s, s], [s, 1], [0, 1]]);
  if (letter === "T") return poly(0.66, [[0.235, 0], [0.425, 0], [0.425, 1 - s], [0.66, 1 - s], [0.66, 1], [0, 1], [0, 1 - s], [0.235, 1 - s]]);
  if (letter === "H") return poly(0.7, [[0, 0], [s, 0], [s, 0.405], [0.51, 0.405], [0.51, 0], [0.7, 0], [0.7, 1], [0.51, 1], [0.51, 0.595], [s, 0.595], [s, 1], [0, 1]]);
  if (letter === "E") return poly(0.58, [[0, 0], [0.58, 0], [0.58, s], [s, s], [s, 0.405], [0.52, 0.405], [0.52, 0.595], [s, 0.595], [s, 1 - s], [0.58, 1 - s], [0.58, 1], [0, 1]]);
  /** Points round an ellipse, by degrees. */
  const arc = (cx: number, rx: number, ry: number, a0: number, a1: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
      return [cx + rx * Math.cos(a), 0.5 + ry * Math.sin(a)];
    });
  const ringed = (width: number, outer: number[][], inner: number[][]) => {
    const made = poly(width, outer);
    made.shape.holes.push(new Path().setFromPoints(inner.map(([x, y]) => new Vector2(x, y))));
    return made;
  };
  if (letter === "D") return ringed(0.76, [[0, 0], ...arc(0.3, 0.46, 0.5, -90, 90, 9), [0, 1]], [[s, s], ...arc(0.3, 0.27, 0.31, -90, 90, 9), [s, 1 - s]]);
  if (letter === "G") return poly(0.82, [...arc(0.41, 0.41, 0.5, 40, 356, 16), [0.43, 0.465], [0.43, 0.285], ...arc(0.41, 0.22, 0.31, 316, 40, 13)]);
  return ringed(0.84, arc(0.42, 0.42, 0.5, 0, 342, 19), arc(0.42, 0.23, 0.31, 0, 342, 19));
}

/** Raised letters standing on `y`, starting at `x`, with their backs on the plane `z`. */
function lettering(batch: Batch, text: string, x: number, y: number, z: number, height: number, space: number, hex: number) {
  for (const letter of text) {
    const { width, shape } = capital(letter);
    batch.add(new ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false }).scale(height, height, 1).translate(x, y, z), hex);
    x += width * height + space;
  }
  return x - space;
}

/** The sign faces +z while it is drawn and is then turned to face north. */
function monument(shiny: Batch, matte: Batch, base: Batch) {
  const from = [shiny.parts.length, matte.parts.length];
  base.box(3.5, 0.72, 0.46, 0, 0.02, 0);
  shiny.box(3.0, 0.9, 0.2, 0.2, 0.83, 0, CHARCOAL);
  shiny.box(3.06, 0.035, 0.28, 0.2, 1.297, 0, BLACK);
  // Cedar posts at one end repeat the pool pergola.
  for (let i = 0; i < 3; i++) matte.box(0.085, 1.08, 0.24, -1.63 + i * 0.125, 0.92, 0, CEDAR);
  lettering(shiny, "THE", -1.03, 1.11, 0.1, 0.12, 0.035, IVORY);
  const end = lettering(shiny, "LODGE", -1.03, 0.49, 0.1, 0.54, 0.13, IVORY);
  shiny.box(end + 0.62, 0.016, 0.012, (end - 0.62) / 2, 1.17, 0.106, CEDAR);
  for (const piece of [...shiny.parts.slice(from[0]), ...matte.parts.slice(from[1]), ...base.parts])
    piece.rotateY(Math.PI).translate(SIGN.x, 0, SIGN.z);
}

/** Mounded shrubs behind and beside the sign, with fine grass and low flowers in front. Leaves sway with the campus trees. */
function planting(matte: Batch, random: () => number) {
  const list = { position: [] as number[], normal: [] as number[], uv: [] as number[], tangent: [] as number[], leaf: [] as number[], season: [] as number[] };
  const index: number[] = [];
  for (const [dx, dz, r, h] of [[-2.12, 0.12, 0.36, 0.62], [2.12, 0.16, 0.38, 0.66], [-1.1, 0.68, 0.36, 0.7], [0.05, 0.72, 0.36, 0.64], [1.15, 0.68, 0.37, 0.72]]) {
    const x = SIGN.x + dx, z = SIGN.z + dz;
    matte.add(new IcosahedronGeometry(1, 1).scale(r * 0.8, h * 0.46, r * 0.8).translate(x, h * 0.44, z), 0x1c2813);
    for (let i = 0; i < 95; i++) {
      const a = random() * Math.PI * 2, rise = random() * 1.15 - 0.15, flat = Math.sqrt(Math.max(0, 1 - rise * rise));
      const out = v(Math.cos(a) * flat, rise, Math.sin(a) * flat);
      const face = v(random() - 0.5, random() - 0.3, random() - 0.5).add(out).normalize();
      const along = v(random() - 0.5, 0.6 + random(), random() - 0.5).addScaledVector(out, 0.5).projectOnPlane(face).normalize();
      const side = new Vector3().crossVectors(along, face), size = 0.2 + random() * 0.09, tone = random();
      const at = v(x + out.x * r * 0.86, h * 0.46 + out.y * h * 0.46, z + out.z * r * 0.86);
      const u = Math.floor(random() * 2) / 4, first = list.position.length / 3;
      for (const [c, t] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
        list.position.push(...at.clone().addScaledVector(side, c * size).addScaledVector(along, (t - 0.4) * size).toArray());
        list.normal.push(...face.toArray());
        list.tangent.push(...side.toArray(), 1);
        list.uv.push(u + (c + 0.5) / 4, t / 4);
        list.leaf.push(0.6 + rise * 0.38, tone, 0, t);
        list.season.push(0, -0.1, 0.95, 1);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const shrubs = new BufferGeometry();
  for (const [name, values] of Object.entries(list)) shrubs.setAttribute(name, new Float32BufferAttribute(values, name === "uv" ? 2 : name === "normal" || name === "position" ? 3 : 4));
  shrubs.setIndex(index);

  // Arching blades, each a bent strip that narrows to a point.
  const blades = (x: number, z: number, count: number, height: number, reach: number, tones: number[]) => {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = height * (0.7 + random() * 0.4), out = reach * (0.3 + random() * 0.8);
      const at = (o: number, y: number, w: number) => [x + c * o - s * w, y, z + s * o + c * w];
      const [p, q, m, n, tip] = [at(0.03, 0.02, -0.008), at(0.03, 0.02, 0.008), at(out * 0.4, h * 0.72, -0.006), at(out * 0.4, h * 0.72, 0.006), at(out, h, 0)];
      const blade = new BufferGeometry();
      blade.setAttribute("position", new Float32BufferAttribute([p, m, q, q, m, n, n, m, tip].flat(), 3));
      // Lit mostly from above, like a tuft and not like separate cards.
      const lit = v(c * 0.45, 1, s * 0.45).normalize().toArray();
      blade.setAttribute("normal", new Float32BufferAttribute(Array.from({ length: 9 }, () => lit).flat(), 3));
      matte.add(blade, tones[Math.floor(random() * tones.length)]);
    }
  };
  const green = [0x6f7f45, 0x85905a, 0x9b9a63];
  for (const dx of [-1.72, 1.72]) blades(SIGN.x + dx, SIGN.z - 0.58, 34, 0.52, 0.3, green);
  for (const dx of [-0.95, 0, 0.95]) blades(SIGN.x + dx, SIGN.z - 0.5, 24, 0.24, 0.2, green);
  for (const dx of [-1.32, -0.48, 0.48, 1.32])
    for (let i = 0; i < 6; i++) {
      const x = SIGN.x + dx + (random() - 0.5) * 0.36, z = SIGN.z - 0.62 + (random() - 0.5) * 0.26, h = 0.16 + random() * 0.08;
      blades(x, z, 2, h * 0.8, 0.09, [0x4f6a35]);
      matte.add(new CylinderGeometry(0.036, 0.008, 0.028, 6, 1).translate(x, h, z), i % 3 ? 0xe0a02c : 0xc4562c);
    }
  return shrubs;
}

/** The Lodge's parked bicycles and its monument sign. Move the group in y to stand it on the ground. */
export function lodgeArrival(): Group {
  let seed = 2900;
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const shiny = new Batch(), matte = new Batch(), base = new Batch();
  const spokes: number[] = [];
  bicycleRow(shiny, matte, spokes);
  monument(shiny, matte, base);
  const shrubs = new Mesh(planting(matte, random), leaves("lilac"));
  shrubs.name = "lodge-sign-shrubs";
  shrubs.castShadow = shrubs.receiveShadow = true;

  const group = new Group();
  group.name = "lodge-arrival";
  // The bed reaches below the plane so that a gentle slope shows no gap.
  const bed = new Mesh(new CylinderGeometry(1, 1.02, 0.3, 32).scale(2.6, 1, 1.15).translate(SIGN.x, -0.11, SIGN.z), mulch());
  bed.name = "lodge-sign-bed";
  bed.receiveShadow = true;
  const wire = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(spokes, 3));
  const lines = new LineSegments(wire, new LineBasicMaterial({ color: 0x9e9d92, transparent: true, opacity: 0.42, depthWrite: false }));
  lines.name = "lodge-bicycle-spokes";
  group.add(
    shiny.mesh("lodge-arrival-metal", metal({ color: 0xffffff, vertexColors: true })),
    matte.mesh("lodge-arrival-matte", plain({ vertexColors: true, side: DoubleSide })),
    base.mesh("lodge-sign-base", concrete()),
    bed,
    shrubs,
    lines,
  );
  return group;
}
