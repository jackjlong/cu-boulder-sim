import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  DoubleSide,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { attribute } from "three/tsl";
import type { Elevation } from "./site.ts";
import { leaves, withNodes } from "./surfaces/index.ts";
import { windy } from "./surfaces/trees/wind.ts";
import { bridgeAlong, bridgePoint, bridgeAcross, copingTop, damLine, damOffset, shoreDistance, waterLevel } from "./varsitySite.ts";

// The edge of Varsity Lake. Photographs show three kinds: a straight north wall with a flat stone coping, iris beds,
// and shrubs that hang over the water. Every plant and rock is placed by hand rules, not surveyed.

export type Bank = "wall" | "iris" | "shrubs" | "bridge" | "mixed";
export interface ShorePoint {
  x: number;
  z: number;
  /** Unit vector toward dry land. */
  nx: number;
  nz: number;
  bank: Bank;
}

const STEP = 0.55;

function randomFrom(seed: number) {
  return () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
}

function bankAt(x: number, z: number): Bank {
  if (damOffset(x, z) !== null) return "wall";
  if (Math.abs(bridgeAcross(x, z)) < 2.4 && Math.abs(bridgeAlong(x, z)) < 14.5) return "bridge";
  if (x < -321.5) return "iris";
  if (x < -302 && bridgeAcross(x, z) < 0) return "shrubs";
  return "mixed";
}

/**
 * Where the drawn ground meets the water, as chains of points. The banks at the bridge are raised, so this lies up to
 * five metres inside the mapped outline there. Marching squares on a half-metre grid.
 */
export function waterline(ground: Elevation): ShorePoint[][] {
  const x0 = -344, z0 = -154, cell = 0.5, columns = 200, rows = 156;
  const dry = (x: number, z: number) => (shoreDistance(x, z) > 2.5 ? 1 : ground(x, z) - waterLevel);
  const heights = new Float32Array(columns * rows);
  for (let r = 0; r < rows; r++) for (let q = 0; q < columns; q++) heights[r * columns + q] = dry(x0 + q * cell, z0 + r * cell);
  const at = (q: number, r: number) => heights[r * columns + q];
  const places = new Map<number, [number, number]>();
  const links = new Map<number, number[]>();
  // An edge goes by its lower corner, doubled, plus one where it runs south.
  const cut = (q: number, r: number, south: number) => {
    const key = (r * columns + q) * 2 + south;
    if (!places.has(key)) {
      const a = at(q, r), b = at(q + 1 - south, r + south), f = a / (a - b);
      places.set(key, [x0 + (q + (south ? 0 : f)) * cell, z0 + (r + (south ? f : 0)) * cell]);
    }
    return key;
  };
  const join = (a: number, b: number) => {
    for (const [from, to] of [[a, b], [b, a]]) {
      const list = links.get(from);
      if (list) list.push(to);
      else links.set(from, [to]);
    }
  };
  for (let r = 0; r + 1 < rows; r++)
    for (let q = 0; q + 1 < columns; q++) {
      const [a, b, c, d] = [at(q, r) > 0, at(q + 1, r) > 0, at(q + 1, r + 1) > 0, at(q, r + 1) > 0];
      const cuts: number[] = [];
      if (a !== b) cuts.push(cut(q, r, 0));
      if (b !== c) cuts.push(cut(q + 1, r, 1));
      if (c !== d) cuts.push(cut(q, r + 1, 0));
      if (d !== a) cuts.push(cut(q, r, 1));
      for (let i = 0; i + 1 < cuts.length; i += 2) join(cuts[i], cuts[i + 1]);
    }

  const chains: ShorePoint[][] = [];
  const used = new Set<number>();
  // Open chains first, from an end. What is left are loops.
  const starts = [...links.keys()].sort((a, b) => links.get(a)!.length - links.get(b)!.length);
  for (const start of starts) {
    if (used.has(start)) continue;
    const line: [number, number][] = [];
    for (let key: number | undefined = start; key !== undefined; key = links.get(key)!.find((next) => !used.has(next))) {
      used.add(key);
      line.push(places.get(key)!);
    }
    if (links.get(start)!.length === 2) line.push(line[0]);
    const even: [number, number][] = [];
    let left = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [u, v] = line[i];
      const length = Math.hypot(u - a, v - b);
      for (; left < length; left += STEP) even.push([a + ((u - a) * left) / length, b + ((v - b) * left) / length]);
      left -= length;
    }
    if (even.length < 6) continue;
    chains.push(
      even.map(([x, z], i) => {
        const [a, b] = even[Math.max(0, i - 2)], [u, v] = even[Math.min(even.length - 1, i + 2)];
        const length = Math.hypot(u - a, v - b) || 1;
        let nx = (b - v) / length, nz = (u - a) / length;
        if (dry(x + nx * 0.4, z + nz * 0.4) < dry(x - nx * 0.4, z - nz * 0.4)) [nx, nz] = [-nx, -nz];
        return { x, z, nx, nz, bank: bankAt(x, z) };
      }),
    );
  }
  return chains;
}

/** The water as a sheet of one-metre cells trimmed to the lake. `lakeDepth` lets the shader fade to silt at the edge. */
export function waterSheet(ground: Elevation, centre: { x: number; z: number }) {
  const west = -344, north = -154, columns = 100, rows = 78;
  const position: number[] = [], depth: number[] = [], index: number[] = [];
  const near: boolean[] = [], ids = new Int32Array(columns * rows).fill(-1);
  for (let r = 0; r < rows; r++) for (let q = 0; q < columns; q++) near.push(shoreDistance(west + q, north + r) < 2.5);
  const corner = (q: number, r: number) => {
    const k = r * columns + q;
    if (ids[k] < 0) {
      ids[k] = depth.length;
      const x = west + q, z = north + r;
      position.push(x - centre.x, 0, z - centre.z);
      depth.push(Math.max(0, waterLevel - ground(x, z)));
    }
    return ids[k];
  };
  for (let r = 0; r + 1 < rows; r++)
    for (let q = 0; q + 1 < columns; q++) {
      const k = r * columns + q;
      if (!near[k] && !near[k + 1] && !near[k + columns] && !near[k + columns + 1]) continue;
      const [a, b, c, d] = [corner(q, r), corner(q + 1, r), corner(q + 1, r + 1), corner(q, r + 1)];
      index.push(a, d, c, a, c, b);
    }
  const sheet = new BufferGeometry();
  sheet.setAttribute("position", new Float32BufferAttribute(position, 3));
  sheet.setAttribute("normal", new Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  sheet.setAttribute("lakeDepth", new Float32BufferAttribute(depth, 1));
  sheet.setIndex(index);
  return sheet;
}

function painted(geometry: BufferGeometry, hex: number, light = 1) {
  const c = new Color(hex).multiplyScalar(light);
  const count = geometry.getAttribute("position").count;
  geometry.setAttribute("color", new Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
  return geometry;
}

/** The north wall: long slabs of Lyons sandstone laid flat, on a wall that goes down into the water. */
function coping() {
  const random = randomFrom(419);
  const pieces: BufferGeometry[] = [];
  const [near, far] = [-0.16, 0.6];
  for (let i = 1; i < damLine.length; i++) {
    const [a, b] = damLine[i - 1], [u, v] = damLine[i];
    const length = Math.hypot(u - a, v - b);
    const [tx, tz] = [(u - a) / length, (v - b) / length];
    const lay = (from: number, to: number, bottom: number, top: number, d0: number, d1: number, hex: number, light = 1) => {
      const along = (from + to) / 2, out = (d0 + d1) / 2;
      const box = new BoxGeometry(to - from, top - bottom, d1 - d0).toNonIndexed().rotateY(-Math.atan2(tz, tx));
      // The line runs west, and dry land is on its right.
      pieces.push(painted(box.translate(a + tx * along - tz * out, (top + bottom) / 2, b + tz * along + tx * out), hex, light));
    };
    lay(-0.03, length + 0.03, waterLevel - 0.7, copingTop - 0.13, near + 0.05, far - 0.05, 0x6f5747);
    for (let s = 0; s < length; ) {
      const long = 1.15 + random() * 0.75;
      const end = length - s - long < 0.8 ? length : s + long;
      lay(s + 0.008, end - 0.008, copingTop - 0.13, copingTop - random() * 0.012, near - random() * 0.03, far, [0xb99c88, 0xad8d79, 0xc0a792, 0xb39480][Math.floor(random() * 4)], 0.92 + random() * 0.14);
      s = end;
    }
  }
  return pieces;
}

/** Sprays of leaves round a dark core, with the leaf picture of the campus shrubs. */
function shrubs(spots: readonly { x: number; y: number; z: number; r: number; h: number }[], random: () => number) {
  const list = { position: [] as number[], normal: [] as number[], uv: [] as number[], tangent: [] as number[], leaf: [] as number[], season: [] as number[] };
  const index: number[] = [];
  const cores: BufferGeometry[] = [];
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  for (const { x, y, z, r, h } of spots) {
    cores.push(painted(new IcosahedronGeometry(1, 1).scale(r * 0.66, h * 0.4, r * 0.66).translate(x, y + h * 0.4, z), 0x1c2813));
    const lean = random() * 6.3, warm = random();
    const sprays = Math.round(70 + r * h * 42);
    for (let i = 0; i < sprays; i++) {
      const a = random() * Math.PI * 2, rise = random() * 1.35 - 0.4, flat = Math.sqrt(Math.max(0, 1 - rise * rise));
      const out = v(Math.cos(a) * flat, rise, Math.sin(a) * flat);
      // Two or three lobes, so that no crown is a ball.
      const lobe = 0.8 + 0.2 * Math.sin(a * 2 + lean) + 0.11 * Math.sin(a * 5 - lean) + random() * 0.12;
      const face = v(random() - 0.5, random() - 0.3, random() - 0.5).add(out).normalize();
      const along = v(random() - 0.5, 0.5 + random(), random() - 0.5).addScaledVector(out, 0.6).projectOnPlane(face).normalize();
      const side = v(0, 0, 0).crossVectors(along, face);
      const size = 0.36 + random() * 0.2, tone = random();
      const at = v(x + out.x * r * lobe, Math.max(waterLevel + 0.12, y + h * (0.42 + out.y * 0.5 * lobe)), z + out.z * r * lobe);
      const u = Math.floor(random() * 2) / 4, first = list.position.length / 3;
      for (const [c, t] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
        list.position.push(...at.clone().addScaledVector(side, c * size).addScaledVector(along, (t - 0.4) * size).toArray());
        list.normal.push(...face.toArray());
        list.tangent.push(...side.toArray(), 1);
        list.uv.push(u + (c + 0.5) / 4, t / 4);
        list.leaf.push(Math.min(1, 0.66 + rise * 0.34), tone, 0.35, t);
        list.season.push(warm * 0.34, warm * 0.25 - 0.1, 0.95, 1);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const crowns = new BufferGeometry();
  for (const [name, values] of Object.entries(list))
    crowns.setAttribute(name, new Float32BufferAttribute(values, name === "uv" ? 2 : name === "normal" || name === "position" ? 3 : 4));
  crowns.setIndex(index);
  return { crowns, cores };
}

/** Where the shrubs stand: thick on the southwest bank, a few low ones at the foot of the bridge and along the east side. */
export function shrubSpots(chains: ShorePoint[][], ground: Elevation) {
  const random = randomFrom(977);
  const spots: { x: number; y: number; z: number; r: number; h: number; west: boolean }[] = [];
  for (const chain of chains)
    for (const { x, z, nx, nz, bank } of chain) {
      if (bank !== "shrubs" && bank !== "mixed") continue;
      const [u, v] = [Math.abs(bridgeAlong(x, z)), Math.abs(bridgeAcross(x, z))];
      const thick = bank === "shrubs", foot = v < 6 && u < 15;
      const r = thick ? 0.95 + random() * 0.6 : 0.65 + random() * 0.4;
      const h = thick ? 1.35 + random() * 0.95 : 0.8 + random() * 0.5;
      const chance = random();
      const back = r * (0.45 + random() * 0.35);
      const px = x + nx * back, pz = z + nz * back;
      if (chance > (thick ? 0.8 : foot ? 0.7 : 0.09)) continue;
      // Leave the arches and the deck open.
      if (Math.abs(bridgeAcross(px, pz)) < 2.5 + r && Math.abs(bridgeAlong(px, pz)) < 16) continue;
      if (spots.some((s) => Math.hypot(s.x - px, s.z - pz) < (s.r + r) * 0.72)) continue;
      spots.push({ x: px, y: ground(px, pz) - 0.05, z: pz, r, h, west: x < -302 });
    }
  return spots;
}

export function createShore(ground: Elevation) {
  const random = randomFrom(731);
  const chains = waterline(ground);
  const group = new Group();
  group.name = "varsity-shore";

  // Bare wet soil between turf and water. It lies just over the drawn ground, whose lawn picture runs into the lake.
  const soil = { position: [] as number[], color: [] as number[], index: [] as number[] };
  const tones = [0x2e2a1f, 0x3d3325, 0x574a34, 0x46502a].map((hex) => new Color(hex));
  const lay = (x: number, z: number, tone: Color, light: number) => {
    // The ground is flat triangles. Rise a little over a ridge between two of them, so that no lawn shows through.
    const y = ground(x, z), e = 0.3;
    const ridge = Math.max(0, y - (ground(x - e, z) + ground(x + e, z)) / 2, y - (ground(x, z - e) + ground(x, z + e)) / 2);
    soil.position.push(x, y + 0.04 + Math.min(0.12, ridge * 0.8), z);
    soil.color.push(tone.r * light, tone.g * light, tone.b * light);
  };
  const strip = (at: number, across: number) => {
    for (let k = 0; k + 1 < across; k++) soil.index.push(at + k, at + k + 1, at + k + across, at + k + 1, at + k + across + 1, at + k + across);
  };

  const blades = { position: [] as number[], normal: [] as number[], color: [] as number[], sway: [] as number[] };
  /** One leaf that bends over. Tall ones have a joint in the middle, short ones are a single point. */
  function blade(x: number, z: number, angle: number, height: number, reach: number, half: number, jointed: boolean, light: number) {
    const c = Math.cos(angle), s = Math.sin(angle), y = ground(x, z) - 0.03;
    const p = (o: number, up: number, w: number) => [x + c * o - s * w, y + up, z + s * o + c * w];
    const corners = jointed
      ? [[p(0, 0, -half), 0], [p(reach * 0.35, height * 0.65, -half), 0.65], [p(0, 0, half), 0], [p(0, 0, half), 0], [p(reach * 0.35, height * 0.65, -half), 0.65], [p(reach * 0.35, height * 0.65, half), 0.65], [p(reach * 0.35, height * 0.65, half), 0.65], [p(reach * 0.35, height * 0.65, -half), 0.65], [p(reach, height, 0), 1]]
      : [[p(0, 0, -half), 0], [p(reach, height, 0), 1], [p(0, 0, half), 0]];
    const up = new Vector3(c * 0.45, 1, s * 0.45).normalize();
    for (const [at, t] of corners as [number[], number][]) {
      blades.position.push(...at);
      // Lit mostly from above, like a clump and not like separate cards.
      blades.normal.push(up.x, up.y, up.z);
      blades.color.push((0.03 + 0.1 * t) * light, (0.055 + 0.145 * t) * light, (0.014 + 0.024 * t) * light);
      blades.sway.push(jointed ? t * height : t * 0.2);
    }
  }
  /** A fan of sword leaves, as an iris grows from its root. */
  function iris(x: number, z: number, height: number) {
    const fan = random() * Math.PI, light = 0.75 + random() * 0.5;
    for (let k = 0; k < 8; k++) {
      const spread = random() * 2 - 1, turn = fan + (spread < 0 ? Math.PI : 0) + (random() - 0.5) * 0.7;
      blade(x + (random() - 0.5) * 0.16, z + (random() - 0.5) * 0.16, turn, height * (0.65 + random() * 0.45), height * Math.abs(spread) * 0.5, 0.011 + random() * 0.009, true, light * (0.85 + random() * 0.3));
    }
  }

  const rocks: BufferGeometry[] = [];
  function rock(x: number, z: number, r: number) {
    const stone = new IcosahedronGeometry(1, r > 0.2 ? 1 : 0);
    const p = stone.getAttribute("position"), q = random() * 6, flat = 0.42 + random() * 0.22;
    for (let i = 0; i < p.count; i++) {
      const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
      // Shared corners move alike because the push depends on place alone.
      const push = 1 + 0.13 * Math.sin(a * 3.1 + q) + 0.11 * Math.sin(c * 3.7 - q) + 0.07 * Math.sin(b * 4.3 + q * 2);
      p.setXYZ(i, a * push * r, Math.min(b, 0.72) * push * r * flat, c * push * r * 0.78);
    }
    stone.rotateY(random() * 6).translate(x, ground(x, z) + r * flat * 0.18, z).computeVertexNormals();
    rocks.push(painted(stone, [0x806a57, 0x6f6154, 0x8a7564, 0x776a5d][Math.floor(random() * 4)], 0.8 + random() * 0.3));
  }

  for (const chain of chains) {
    let open = false;
    chain.forEach(({ x, z, nx, nz, bank }, i) => {
      if (bank === "wall") return void (open = false);
      const tangent = [-nz, nx];
      const wave = Math.sin(i * 0.31) + Math.sin(i * 0.83 + 1.7) * 0.6;
      const wide = 0.62 + wave * 0.14 + random() * 0.24;
      const at = soil.position.length / 3;
      const light = 0.85 + random() * 0.3;
      [-0.7, 0, wide * 0.5, wide].forEach((d, k) => lay(x + nx * d, z + nz * d, tones[k], light));
      if (open) strip(at - 4, 4);
      open = true;
      if (bank === "bridge") {
        if (random() < 0.55) rock(x + nx * (random() - 0.3) * 0.7, z + nz * (random() - 0.3) * 0.7, 0.13 + random() * 0.2);
        return;
      }
      const spot = (from: number, to: number): [number, number] => {
        const d = from + random() * (to - from), s = (random() - 0.5) * STEP * 1.6;
        return [x + nx * d + tangent[0] * s, z + nz * d + tangent[1] * s];
      };
      // Short turf hangs over the outer edge of the soil.
      for (let k = 0; k < 9; k++) {
        const [px, pz] = spot(wide - 0.16, wide + 0.12);
        blade(px, pz, random() * 6.3, 0.09 + random() * 0.13, 0.03 + random() * 0.08, 0.007, false, 0.8 + random() * 0.4);
      }
      // Beds with gaps between them. Only the northwest corner is planted without a break.
      const bed = bank === "iris" ? 4 : wave > (bank === "shrubs" ? 0.55 : 0.1) ? 2 : 0;
      for (let k = 0; k < bed; k++) iris(...spot(-0.42, bank === "iris" ? 1.35 : 0.4), 0.62 + random() * 0.42);
      if (random() < (wave < -0.6 ? 0.42 : 0.07)) rock(...spot(-0.2, 0.3), 0.12 + random() * random() * 0.3);
    });
  }

  // The path picture runs down the bank under each arch. Cover it with soil and loose stone.
  for (const side of [-1, 1]) {
    const across = 11;
    for (let i = 0; i <= 8; i++) {
      const u = side * (7.3 + i * 0.4), at = soil.position.length / 3;
      for (let k = 0; k < across; k++) {
        // Wind the two banks alike, as seen from above.
        const { x, z } = bridgePoint(u, side * -(k / (across - 1) - 0.5) * 4.1);
        lay(x, z, tones[1], 0.8 + random() * 0.5);
      }
      if (i) strip(at - across, across);
    }
    for (let i = 0; i < 16; i++) {
      const { x, z } = bridgePoint(side * (7.8 + random() * 1.9), (random() - 0.5) * 3.5);
      rock(x, z, 0.12 + random() * 0.17);
    }
  }

  const ground3 = new BufferGeometry();
  ground3.setAttribute("position", new Float32BufferAttribute(soil.position, 3));
  ground3.setAttribute("color", new Float32BufferAttribute(soil.color, 3));
  ground3.setIndex(soil.index);
  ground3.computeVertexNormals();
  const reeds = new BufferGeometry();
  reeds.setAttribute("position", new Float32BufferAttribute(blades.position, 3));
  reeds.setAttribute("normal", new Float32BufferAttribute(blades.normal, 3));
  reeds.setAttribute("color", new Float32BufferAttribute(blades.color, 3));
  reeds.setAttribute("sway", new Float32BufferAttribute(blades.sway, 1));

  const matte = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide });
  const add = (name: string, geometry: BufferGeometry, material: Mesh["material"], casts: boolean) => {
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  add("varsity-soil", ground3, matte(), false);
  add("varsity-coping", mergeGeometries(coping()), matte(), true);
  const sway = attribute<"float">("sway", "float");
  add("varsity-reeds", reeds, withNodes(matte(), { positionNode: windy(sway as never, sway.mul(0.4) as never) }), false);

  // The thick bank and the rest go in two meshes, so that one can be skipped when out of view.
  const spots = shrubSpots(chains, ground);
  const foliage = leaves("lilac");
  for (const west of [true, false]) {
    const some = spots.filter((spot) => spot.west === west);
    if (!some.length) continue;
    const { crowns, cores } = shrubs(some, random);
    add("varsity-shrubs", crowns, foliage, true);
    // IcosahedronGeometry has no index, like the rocks.
    rocks.push(...cores);
  }
  if (rocks.length) add("varsity-rocks", mergeGeometries(rocks), matte(), true);
  return group;
}
