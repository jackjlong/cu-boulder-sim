import baked from "./marks.json" with { type: "json" };
import hill from "../hill/marks.json" with { type: "json" };
import { attribute, float, mix, positionWorld, smoothstep, texture, vec2 } from "three/tsl";
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, Uint8BufferAttribute, type Node, type PerspectiveCamera } from "three/webgpu";
import type { Elevation } from "../site.ts";
import { concrete, SurfaceMaterial } from "../surfaces/index.ts";
import { asphaltNodes } from "../surfaces/ground.ts";
import { surfaceMap } from "../surfaces/textures.ts";

// Kerb stones and road paint, from src/ground/marks.json and src/hill/marks.json. They lie on the ground, so each square of the map is made
// when the walker first comes near it, and is skipped when it is far away.

const CELL = 96;
/** How far off each is drawn for someone on foot. A kerb is 13 cm tall and paint lies flat. Seen from the air both
 * reach farther. */
const KERBS = 110,
  PAINT = 170,
  FROM_AIR = 420;

type Stretch = { x: number; z: number; low: number }[];
type Stripe = number[];
interface Square {
  x: number;
  z: number;
  kerbs: Stretch[];
  stripes: Stripe[];
  stones?: Mesh;
  paint?: Mesh;
}

function squares() {
  const all = new Map<string, Square>();
  const at = (x: number, z: number) => {
    const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const key = i + "," + j;
    let square = all.get(key);
    if (!square) all.set(key, (square = { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, kerbs: [], stripes: [] }));
    return square;
  };
  for (const steps of [...baked.kerbs, ...hill.kerbs]) {
    let [x, z] = [0, 0];
    let last: Stretch[number] | undefined,
      now: Stretch | undefined,
      home: Square | undefined;
    for (let i = 0; i < steps.length; i += 3) {
      x += steps[i];
      z += steps[i + 1];
      const spot = { x: x / 100, z: z / 100, low: steps[i + 2] };
      if (last) {
        const square = at((last.x + spot.x) / 2, (last.z + spot.z) / 2);
        if (square !== home || !now) (now = [last]), square.kerbs.push(now), (home = square);
        now.push(spot);
      }
      last = spot;
    }
  }
  for (const stripe of [...baked.stripes, ...hill.stripes]) at(stripe[2] / 100, stripe[3] / 100).stripes.push(stripe);
  return [...all.values()];
}

/** Kerb: the face to the road, a small chamfer, the top, and the back down into the lawn. Metres away from the road, and up. */
const PROFILE = [[-0.015, -0.2], [0, 0.115], [0.02, 0.13], [0.16, 0.13], [0.165, -0.2]];
/** On a ramp the stone lies almost level with the road. */
const RAMP = 0.02;

function stoneMesh(kerbs: Stretch[], ground: Elevation, material: Mesh["material"]) {
  const position: number[] = [],
    index: number[] = [];
  for (const line of kerbs) {
    // A row about every metre, and two close together where a ramp begins.
    const spots: { x: number; z: number; tall: number }[] = [];
    line.forEach((b, i) => {
      const a = line[i - 1];
      if (!a) return void spots.push({ x: b.x, z: b.z, tall: b.low ? RAMP : 0.13 });
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.max(1, Math.round(long / 1.1));
      for (let k = 1; k <= n; k++) spots.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, tall: b.low && a.low ? RAMP : 0.13 });
    });
    spots.forEach(({ x, z, tall }, i) => {
      const a = spots[Math.max(0, i - 1)],
        b = spots[Math.min(spots.length - 1, i + 1)];
      const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      // The street is on the left of the line.
      const [nx, nz] = [(b.z - a.z) / long, -(b.x - a.x) / long];
      const road = ground(x - nx * 0.4, z - nz * 0.4),
        back = ground(x + nx * 0.4, z + nz * 0.4);
      const top = Math.max(road + tall * 0.8, Math.min(road + tall * 1.3, back + 0.02));
      const row = position.length / 3;
      for (const [out, up] of PROFILE) position.push(x + nx * out, up < 0 ? Math.min(road, back) + up : top + up - 0.13, z + nz * out);
      if (i) for (let k = 0; k < 4; k++) index.push(row + k - 5, row + k, row + k - 4, row + k, row + k + 1, row + k - 4);
      if (i === 0 || i === spots.length - 1) for (let k = 1; k < 4; k++) index.push(...(i ? [row, row + k + 1, row + k] : [row, row + k, row + k + 1]));
    });
  }
  const shared = new BufferGeometry();
  shared.setAttribute("position", new Float32BufferAttribute(position, 3));
  shared.setIndex(index);
  const geometry = shared.toNonIndexed();
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.name = "kerbs";
  mesh.receiveShadow = true;
  return mesh;
}

const COLOURS = [[205, 203, 196], [204, 148, 38], [28, 70, 150], [205, 203, 196], [226, 226, 222]];
/** Signs drawn as strokes: x to the right and y up the lane, in metres, and how wide. */
const circle = (x: number, y: number, r: number, from = 0, to = 360) => Array.from({ length: 11 }, (_, i) => { const a = ((from + ((to - from) * i) / 10) * Math.PI) / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const WHEELCHAIR = [circle(-0.05, -0.13, 0.27, 150, 400), [[-0.05, 0.36], [-0.05, 0.02], [0.2, 0.02], [0.32, -0.3], [0.42, -0.26]], [[-0.05, 0.2], [0.16, 0.2]], circle(-0.05, 0.44, 0.04)];
const BICYCLE = [circle(-0.33, -0.1, 0.24), circle(0.33, -0.1, 0.24), [[-0.33, -0.1], [-0.12, 0.28], [0.22, 0.28], [0, -0.1], [-0.33, -0.1]], [[0, -0.1], [-0.16, 0.4]], [[0.33, -0.1], [0.2, 0.44], [0.34, 0.46]], [[-0.4, 0.75], [0, 1.1], [0.4, 0.75]], [[-0.4, 1.05], [0, 1.4], [0.4, 1.05]]];

function paintMesh(stripes: Stripe[], ground: Elevation, material: Mesh["material"]) {
  const position: number[] = [],
    colour: number[] = [],
    index: number[] = [];
  const line = (spots: number[][], wide: number, tint: number[], lift: number) => {
    const rows: number[][] = [];
    spots.forEach((b, i) => {
      const a = spots[i - 1];
      if (!a) return void rows.push(b);
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
      for (let k = 1; k <= n; k++) rows.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    });
    rows.forEach(([x, z], i) => {
      const a = rows[Math.max(0, i - 1)],
        b = rows[Math.min(rows.length - 1, i + 1)];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, nz] = [(-(b[1] - a[1]) / long) * wide * 0.5, ((b[0] - a[0]) / long) * wide * 0.5];
      const row = position.length / 3;
      for (const s of [1, -1]) {
        position.push(x + nx * s, ground(x + nx * s, z + nz * s) + lift, z + nz * s);
        colour.push(...tint, 255);
      }
      if (i) index.push(row - 2, row, row - 1, row, row + 1, row - 1);
    });
  };
  for (const [kind, wide, ...at] of stripes) {
    const tint = COLOURS[kind];
    if (kind === 2 || kind === 3) {
      const angle = (at[2] * Math.PI) / 180;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const place = ([x, y]: number[]) => [at[0] / 100 - s * x + c * y, at[1] / 100 + c * x + s * y];
      if (kind === 2) line([place([0, -0.62]), place([0, 0.62])], 1.24, tint, 0.012);
      for (const stroke of kind === 2 ? WHEELCHAIR : BICYCLE) line(stroke.map((p) => place(kind === 2 ? p : [p[0], p[1] * 1.3])), 0.085, COLOURS[0], 0.017);
      continue;
    }
    const spots: number[][] = [];
    for (let i = 0; i < at.length; i += 2) spots.push([at[i] / 100, at[i + 1] / 100]);
    line(spots, wide / 100, tint, 0.012);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute("paint", new Uint8BufferAttribute(colour, 4, true));
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, material);
  mesh.name = "road-paint";
  mesh.receiveShadow = true;
  return mesh;
}

/** Kerbs and road paint round the walker. Call `update` when the camera moves. */
export function createStreets(ground: Elevation) {
  const group = new Group();
  group.name = "streets";
  const all = squares();
  const stone = concrete({ color: 0xbfa58f, boards: false });
  const base = asphaltNodes();
  const grain = surfaceMap(new URL("../surfaces/tex/grain.jpg", import.meta.url).href);
  const p = positionWorld.xz;
  // Tyres wear paint away in flecks and streaks.
  const worn = smoothstep(0.3, 0.62, texture(grain, vec2(p.x, p.y).div(1.9)).b.mul(0.6).add(texture(grain, vec2(p.y, p.x).div(7.3)).b.mul(0.4)));
  const tint = attribute<"vec4">("paint", "vec4").rgb as Node<"vec3">;
  const paint = new SurfaceMaterial("ground", { name: "road-paint", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, {
    colorNode: mix(base.colorNode as Node<"vec3">, tint.mul(tint).mul(0.82), worn.mul(0.34).oneMinus()),
    normalNode: base.normalNode,
    roughnessNode: float(0.8),
  });
  return {
    group,
    update(camera: PerspectiveCamera) {
      const { x, y, z } = camera.position;
      const lift = Math.max(0, y - ground(x, z) - 6);
      const [stoneReach, paintReach] = [KERBS + lift, Math.min(FROM_AIR, PAINT + lift * 4)];
      for (const square of all) {
        const away = Math.hypot(Math.max(0, Math.abs(x - square.x) - CELL / 2), Math.max(0, Math.abs(z - square.z) - CELL / 2), lift);
        if (away < Math.min(stoneReach, 200) && square.kerbs.length) {
          if (!square.stones) group.add((square.stones = stoneMesh(square.kerbs, ground, stone)));
          square.stones.visible = true;
        } else if (square.stones) square.stones.visible = false;
        if (away < paintReach && square.stripes.length) {
          if (!square.paint) group.add((square.paint = paintMesh(square.stripes, ground, paint)));
          square.paint.visible = true;
        } else if (square.paint) square.paint.visible = false;
      }
    },
  };
}
