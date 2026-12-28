import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  LatheGeometry, Mesh, PlaneGeometry, SphereGeometry, Vector2,
} from "three";
import { hedges } from "./hedge.ts";
import { rect } from "./kit/plan.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { palette } from "./palette.ts";
import { chapterFlags } from "./sigmaNuFlags.ts";
import { buffalo } from "./sigmaNuMemorial.ts";
import { chapterSign, corner } from "./sigmaNuSign.ts";
import { gate, memorial, onChapterWalk, pavingRise, sidewalk, stairs, walkEdges } from "./sigmaNuWalks.ts";
import type { Elevation, Site } from "./site.ts";
import { limestone, metal, mulch, plain, walk } from "./surfaces/index.ts";

const fenceZ = -95.08, fenceX = -673.48, sculptureZ = -100.78;
const rails = [
  [-710.7, fenceZ, gate - 1.13, fenceZ],
  [gate + 1.13, fenceZ, fenceX, fenceZ],
  [fenceX, fenceZ, fenceX, -129.1],
];
const obstacle = (x: number, z: number, w: number, d: number, turn = 0) =>
  rect(x, z, w, d, turn).map(([x, z]) => ({ x, z }));

function approach(ground: Elevation) {
  const positions: number[] = [], index: number[] = [];
  // Sample across the fork as well as along it. The two halves share an
  // edge at the gate, then separate around the memorial.
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 48; i++) {
      const z = sidewalk + (stairs - sidewalk) * i / 48;
      const { center, inner, outer } = walkEdges(z);
      for (let j = 0; j <= 8; j++) {
        const x = center + s * (inner + (outer - inner) * j / 8);
        const k = positions.length / 3;
        positions.push(x, ground(x, z) + pavingRise, z);
        if (i && j) {
          const a = k - (s > 0 ? 9 : 1), b = k - (s > 0 ? 1 : 9);
          index.push(k - 10, a, b, b, a, k);
        }
      }
    }
  }
  const path = new BufferGeometry();
  path.setAttribute("position", new Float32BufferAttribute(positions, 3));
  path.setIndex(index);
  path.computeVertexNormals();
  const mesh = new Mesh(path, walk({ joints: 1.83 }));
  mesh.receiveShadow = true;
  return mesh;
}

function boundary(group: Group, ground: Elevation) {
  const paint = plain(), grey = 0xc4c6c6;
  const logs = tintedBatch(group, new CylinderGeometry(0.5, 0.5, 1, 10), paint, "Pleasant Street rails");
  const caps = tintedBatch(group, new SphereGeometry(0.5, 10, 6, 0, 2 * Math.PI, 0, Math.PI / 2), paint, "Fence caps");
  const edging = tintedBatch(group, new BoxGeometry(), paint, "Garden ties");
  const shrubs: Parameters<typeof hedges>[0][number][] = [];
  for (const [x0, z0, x1, z1] of rails) {
    const length = Math.hypot(x1 - x0, z1 - z0), count = Math.round(length / 2.34);
    const run = length / count, north = x1 === x0, yaw = north ? Math.PI / 2 : 0;
    for (let i = 0; i <= count; i++) {
      const x = x0 + (x1 - x0) * i / count, z = z0 + (z1 - z0) * i / count;
      const y = ground(x, z);
      if (i || !north) {
        logs.put(x, y + 0.54, z, 0.18, 1.22, 0.18, grey);
        caps.put(x, y + 1.15, z, 0.18, 0.12, 0.18, grey);
      }
      if (!i) continue;
      const xm = x - (north ? 0 : run / 2), zm = z + (north ? run / 2 : 0);
      const dy = y - ground(2 * xm - x, 2 * zm - z), mid = y - dy / 2;
      const span = Math.hypot(run, dy), angle = Math.atan2(dy, run);
      for (const h of [0.27, 0.64, 1.01]) logs.put(xm, mid + h, zm, 0.113, span, 0.113, grey, yaw, angle - Math.PI / 2);
      edging.put(xm + (north ? 0.11 : 0), mid + 0.06, zm + (north ? 0 : 0.11), span - 0.014, 0.18, 0.17, 0x865441, yaw, angle);
      const foot = mid - 0.06 - Math.abs(dy) / 2;
      shrubs.push({
        west: north ? x - 0.97 : x - run, east: north ? x - 0.18 : x,
        north: north ? z : z - 0.97, south: north ? z + run : z - 0.18,
        top: mid + 1.03 + Math.cos(i * 2.8) * 0.04, foot,
      });
    }
  }
  logs.finish();
  caps.finish();
  edging.finish();
  group.add(hedges(shrubs));
}

function memorialGarden(group: Group, ground: Elevation) {
  const stone = limestone(), hardware = metal({ color: 0xffffff }), paint = plain();
  const boxes = tintedBatch(group, new BoxGeometry(), paint, "Memorial timbers and plinth");
  const poles = tintedBatch(group, new CylinderGeometry(0.39, 0.5, 1, 16), hardware, "Flagstaffs");
  const finials = tintedBatch(group, new SphereGeometry(0.5, 12, 8), hardware, "Brass trucks");
  const plants = tintedBatch(group, new IcosahedronGeometry(0.5, 0), paint, "Planter leaves");
  const y = ground(memorial, sculptureZ), soil = mulch();
  const bison = buffalo();
  bison.position.set(memorial, y + 0.16, sculptureZ);
  group.add(bison);
  boxes.put(memorial, y + 0.032, sculptureZ, 3.06, 0.24, 1.86, 0x6a4d40);
  const bed = new Mesh(new PlaneGeometry(2.84, 1.65).rotateX(-Math.PI / 2), soil);
  bed.position.set(memorial, y + 0.154, sculptureZ);
  group.add(bed);
  // Sloped stone tablet. The small bronze dedication is unreadable in the
  // front photograph, so leave it unlettered.
  const plaque = new Mesh(new BoxGeometry(1.42, 0.39, 0.52), stone);
  plaque.position.set(memorial, y + 0.24, sculptureZ + 0.82);
  plaque.rotation.x = 0.56;
  group.add(plaque);
  boxes.put(memorial, y + 0.42, sculptureZ + 0.91, 0.4, 0.045, 1.08, 0x483329, Math.PI / 2, 0.56);

  const bowl = new LatheGeometry([[0, 0], [0.33, 0], [0.33, 0.09], [0.26, 0.13], [0.23, 0.24],
    [0.32, 0.28], [0.32, 0.32], [0.37, 0.34], [0.37, 0.52], [0.405, 0.54], [0.405, 0.6],
    [0.35, 0.6], [0.34, 0.51], [0, 0.51]].map(([r, y]) => new Vector2(r, y)), 10);
  for (const s of [-1, 1]) {
    const x = memorial + 2.12 * s, foot = ground(x, sculptureZ);
    const urn = new Mesh(bowl, stone);
    urn.position.set(x, foot - 0.025, sculptureZ);
    group.add(urn);
    for (let i = 0; i < 52; i++) {
      const a = i * 2.4, r = 0.08 + 0.22 * Math.abs(Math.sin(16 * i));
      plants.put(x + r * Math.cos(a), foot + 0.6, sculptureZ - r * Math.sin(a), 0.48, 0.047, 0.08,
        [0x918b3d, palette.grass, palette.dryGrass, 0xb7a558][i % 4], a, 0.48 - r * 2.1);
    }
  }

  const bedZ = -104.92, top = ground(memorial, bedZ) + 0.36;
  const dirt = new Mesh(new BoxGeometry(7.02, 0.41, 3.16), soil);
  dirt.position.set(memorial, top - 0.24, bedZ);
  group.add(dirt);
  for (let row = 0; row < 3; row++) {
    const level = top - 0.09 - row * 0.185;
    for (const s of [-1, 1]) {
      boxes.put(memorial + 3.52 * s, level, bedZ, 0.18, 0.18, 3.23, 0x815344);
      boxes.put(memorial, level, bedZ + s * 1.69, 7.22, 0.18, 0.18, 0x794a3e);
    }
  }
  const staffs = [-1, 0, 1].map(s => {
    const x = memorial + s * 2.64, z = -103.58, h = s ? 9.16 : 9.76;
    poles.put(x, top + h / 2 - 0.05, z, 0.16, h, 0.16, 0xc4c5ca);
    poles.put(x, top + 0.03, z, 0.29, 0.15, 0.29, 0x9d9da1);
    poles.put(x + 0.103, top + h / 2 + 0.57, z, 0.013, h - 1.26, 0.013, 0xdcd9cc);
    finials.put(x, top + h + 0.04, z, 0.196, 0.2, 0.196, palette.gold);
    return { x, top: top + h, z };
  });
  group.add(chapterFlags(staffs));
  for (const mesh of [bed, dirt, plaque]) mesh.receiveShadow = true;
  boxes.finish();
  poles.finish();
  finials.finish();
  plants.finish();
}

export const sigmaNuGrounds: Site = {
  name: "Sigma Nu grounds",
  low: [
    ...rails.map(([x, z, u, v]) => x === u ? obstacle(x - 0.4, (z + v) / 2, 1.1, z - v)
      : obstacle((x + u) / 2, z - 0.4, u - x, 1.1)),
    ...[-1, 1].map(s => obstacle(memorial + 2.12 * s, sculptureZ, 0.7, 0.7)),
    obstacle(memorial, -104.92, 7.22, 3.55),
  ],
  rings: [
    obstacle(memorial, sculptureZ, 3.06, 1.86),
    obstacle(corner.x, corner.z, 2.78, 0.54, -45),
  ],
  walk: base => (x, z) => base(x, z) + (onChapterWalk(x, z) ? pavingRise : 0),
  build(ground) {
    const group = new Group();
    group.name = "Sigma Nu grounds";
    boundary(group, ground);
    memorialGarden(group, ground);
    group.add(approach(ground), chapterSign(ground(corner.x, corner.z)));
    return { group, cull: "whole" };
  },
};
