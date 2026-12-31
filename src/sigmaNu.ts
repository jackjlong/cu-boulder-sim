import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group,
  IcosahedronGeometry, LatheGeometry, Mesh, PlaneGeometry, SphereGeometry, Vector2,
} from "three";
import { rect } from "./kit/plan.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { palette } from "./palette.ts";
import { chapterFlags } from "./sigmaNuFlags.ts";
import { buffalo } from "./sigmaNuMemorial.ts";
import { cornerBed, frontBed, frontSoil, hackberry, planting } from "./sigmaNuPlanting.ts";
import { chapterSign, corner } from "./sigmaNuSign.ts";
import { fence, memorial, onChapterWalk, pavingRise, sidewalk, stairs, walkEdges } from "./sigmaNuWalks.ts";
import type { Elevation, Site } from "./site.ts";
import { metal, mulch, plain, walk } from "./surfaces/index.ts";

/** Stained landscape timbers. No two have weathered alike. */
const stain = [0x76483f, 0x6c4139, 0x7e5046, 0x714640];
/** The timbers along the sidewalk were newer in 2008, so they are redder and lighter. */
const fresh = [0x8a5248, 0x804a42, 0x93594f, 0x844e46];
/** Fresh cedar bark. Beside the white fence it is nearly twice as light as the campus mulch. */
const bark = () => mulch({ color: new Color(1.8, 1.6, 1.5) });

const sculptureZ = -100.78;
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
  const paint = plain(), tones = [0xc3c8cd, 0xbcc2c8, 0xc9cdd0];
  const logs = tintedBatch(group, new CylinderGeometry(0.5, 0.5, 1, 10), paint, "Pleasant Street rails");
  const caps = tintedBatch(group, new SphereGeometry(0.5, 10, 3, 0, 2 * Math.PI, 0, Math.PI / 2), paint, "Fence caps");
  const edging = tintedBatch(group, new BoxGeometry(), paint, "Garden ties");
  // Bark mulch between the timbers and the lawn. The posts stand in it.
  const chips: number[] = [], index: number[] = [];
  let k = 0;
  for (const [x0, z0, x1, z1] of fence) {
    const length = Math.hypot(x1 - x0, z1 - z0), count = Math.round(length / 2.34);
    const run = length / count, north = x1 === x0, yaw = north ? Math.PI / 2 : 0;
    /** Out from the fence line: toward the street above 0, toward the lawn below. */
    const beside = (x: number, z: number, out: number) => north ? [x + out, z] : [x, z + out];
    for (let i = 0; i <= count; i++) {
      const x = x0 + (x1 - x0) * i / count, z = z0 + (z1 - z0) * i / count;
      const y = ground(x, z), grey = tones[(i * 7 + (north ? 1 : 0)) % 3];
      if (i || !north) {
        logs.put(x, y + 0.54, z, 0.19, 1.22, 0.19, grey);
        caps.put(x, y + 1.15, z, 0.19, 0.13, 0.19, grey);
      }
      if (!i) continue;
      const xm = x - (north ? 0 : run / 2), zm = z + (north ? run / 2 : 0);
      const dy = y - ground(2 * xm - x, 2 * zm - z), mid = y - dy / 2;
      const span = Math.hypot(run, dy), angle = Math.atan2(dy, run);
      for (const [j, h] of [0.27, 0.64, 1.01].entries()) {
        logs.put(xm, mid + h, zm, 0.113, span, 0.113, tones[(i + j) % 3], yaw, angle - Math.PI / 2);
        // Long checks in the round timber.
        if ((i * 5 + j * 3) % 4 < 3) {
          const at = ((i * 7 + j * 5) % 11 / 11 - 0.5) * run * 0.7;
          edging.put(xm + (north ? 0.052 : at), mid + h + 0.018 + 0.006 * (i % 2), zm + (north ? at : 0.052), 0.16 + (i * 5 + j * 3) % 7 * 0.08, 0.005, 0.01, 0x666b6f, yaw, angle + 0.02 * ((i + j) % 3 - 1));
        }
      }
      // Two courses of timber with their joints apart. They meet at the street corner, outside the last post.
      const [xe, ze] = beside(xm, zm, 0.37), low = Math.min(mid, ground(xe, ze)), first = north ? -0.29 : 0, last = !north && x1 === fence[3][0] ? 0.44 : 0;
      for (const [lift, high, lap, tone] of [[0.02, 0.17, 0, 0], [0.185, 0.155, 0.4, 2]]) {
        const from = i === 1 ? first : lap, to = i === count ? last : lap, off = (from + to) / 2 * (north ? -1 : 1);
        edging.put(xe + (north ? 0 : off), low + lift, ze + (north ? off : 0), span - 0.012 - from + to, high, 0.15, fresh[(i + tone) % 4], yaw, angle);
      }
      // Every third post a short timber ties the edging back to the fence.
      if (i % 3 === 1) { const [xt, zt] = beside(x, z, 0.19); edging.put(xt, y + 0.06, zt, 0.26, 0.15, 0.13, fresh[i % 4], yaw + Math.PI / 2); }
    }
    const steps = Math.ceil(length / 0.8);
    for (let i = 0; i <= steps; i++) {
      const x = x0 + (x1 - x0) * i / steps, z = z0 + (z1 - z0) * i / steps;
      for (const [j, out] of [0.32, -0.05, -0.5, -0.94 - 0.07 * Math.sin(i * 1.7) - 0.05 * Math.sin(i * 0.6)].entries()) {
        const [u, v] = beside(x, z, out);
        chips.push(u, ground(u, v) + [0.1, 0.09, 0.07, 0.012][j], v);
        if (i && j) index.push(k - 5, k - 1, k - 4, k - 4, k - 1, k);
        k++;
      }
    }
  }
  logs.finish();
  caps.finish();
  edging.finish();
  const strip = new BufferGeometry();
  strip.setAttribute("position", new Float32BufferAttribute(chips, 3));
  strip.setIndex(index);
  strip.computeVertexNormals();
  const mesh = new Mesh(strip, bark());
  mesh.receiveShadow = true;
  group.add(mesh);
}

/** The timbers and bark of the round bed behind the sign, and the flush timber round the patio under the pergola. */
function beds(group: Group, ground: Elevation) {
  const boxes = tintedBatch(group, new BoxGeometry(), plain(), "Bed timbers");
  const { x, z, r, rise } = cornerBed, top = ground(x, z) + rise, side = 2 * r * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    for (const [row, y] of [top - 0.02, top - 0.2, top - 0.38].entries())
      boxes.put(x + r * Math.cos(a), y, z + r * Math.sin(a), side + (row % 2 ? 0.05 : 0.13), 0.17, 0.17, stain[(i + row) % 4], -a - Math.PI / 2);
  }
  boxes.finish();
  const soil = new Mesh(new CylinderGeometry(r / Math.cos(Math.PI / 8), r, 0.1, 8).rotateY(Math.PI / 8), bark());
  soil.position.set(x, top - 0.05, z);
  soil.receiveShadow = true;
  group.add(soil);
}

function memorialGarden(group: Group, ground: Elevation) {
  const hardware = metal({ color: 0xffffff }), paint = plain();
  const boxes = tintedBatch(group, new BoxGeometry(), paint, "Memorial timbers and plinth");
  const poles = tintedBatch(group, new CylinderGeometry(0.39, 0.5, 1, 16), hardware, "Flagstaffs");
  const finials = tintedBatch(group, new SphereGeometry(0.5, 12, 8), hardware, "Brass trucks");
  const plants = tintedBatch(group, new IcosahedronGeometry(0.5, 0), paint, "Planter leaves");
  const y = ground(memorial, sculptureZ), soil = bark(), cast = plain({ color: 0xd6c49c, flatShading: true });
  const bison = buffalo();
  bison.position.set(memorial + 0.05, y + 0.135, sculptureZ);
  group.add(bison);
  // A mitred timber frame, bark, and the pale slab the bronze stands on.
  for (const s of [-1, 1]) {
    boxes.put(memorial, y + 0.05, sculptureZ + s * 0.86, 3.06, 0.23, 0.15, stain[s + 1]);
    boxes.put(memorial + s * 1.455, y + 0.05, sculptureZ, 0.15, 0.226, 1.58, stain[s + 2]);
  }
  boxes.put(memorial + 0.05, y + 0.06, sculptureZ - 0.06, 2.12, 0.15, 0.82, 0xa9a596);
  const bed = new Mesh(new PlaneGeometry(2.8, 1.6).rotateX(-Math.PI / 2), soil);
  bed.position.set(memorial, y + 0.105, sculptureZ);
  group.add(bed);
  // A wide sandstone lectern leans back toward the bronze. The dedication cannot be read in the photograph, so the
  // plate only has its border, lines of raised type and a badge at each end.
  const plaque = new Mesh(new BoxGeometry(1.5, 0.3, 0.6), plain({ color: 0xcfc3a4 }));
  plaque.position.set(memorial, y + 0.2, sculptureZ + 0.78);
  plaque.rotation.x = 0.5;
  group.add(plaque);
  const plate = (u: number, v: number, w: number, h: number, lift: number, color: number) => {
    const c = Math.cos(0.5), n = Math.sin(0.5), up = 0.15 + lift;
    boxes.put(memorial + u, y + 0.2 + up * c - v * n, sculptureZ + 0.78 + up * n + v * c, h, 0.02, w, color, Math.PI / 2, 0.5);
  };
  plate(0, 0.02, 1.02, 0.44, 0.004, 0x3a2b23);
  for (const s of [-1, 1]) {
    plate(0, 0.02 + s * 0.2, 0.98, 0.012, 0.01, 0x6b523b);
    plate(s * 0.485, 0.02, 0.012, 0.4, 0.01, 0x6b523b);
    plate(s * 0.39, -0.1, 0.09, 0.09, 0.01, 0x64503b);
  }
  for (const [v, w] of [[-0.11, 0.5], [-0.03, 0.66], [0.04, 0.6], [0.11, 0.68], [0.17, 0.4]]) plate(0, v, w, 0.022, 0.008, 0x5e4733);

  // Cast stone planters, eight-sided and stout, with a panel on each face of the bowl.
  const profile = [[0, 0], [0.345, 0], [0.345, 0.1], [0.3, 0.14], [0.27, 0.27], [0.315, 0.33], [0.315, 0.37], [0.29, 0.39],
    [0.375, 0.47], [0.385, 0.66], [0.42, 0.69], [0.42, 0.745], [0.35, 0.745], [0.34, 0.68], [0, 0.68]];
  const bowl = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 8, Math.PI / 8).toNonIndexed();
  bowl.computeVertexNormals();
  for (const s of [-1, 1]) {
    const x = memorial + 2.13 * s, foot = ground(x, sculptureZ) - 0.03;
    const urn = new Mesh(bowl, cast);
    urn.position.set(x, foot, sculptureZ);
    group.add(urn);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, reach = 0.35;
      for (const t of [-1, 0, 1]) boxes.put(x + reach * Math.cos(a) + 0.075 * t * Math.sin(a), foot + 0.565, sculptureZ - reach * Math.sin(a) + 0.075 * t * Math.cos(a),
        0.075, 0.075, 0.024, 0xc2ae84, a + Math.PI / 2, Math.PI / 4);
    }
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4, r = 0.1 + 0.25 * Math.abs(Math.sin(16 * i));
      plants.put(x + r * Math.cos(a), foot + 0.8 - r * 0.16, sculptureZ - r * Math.sin(a), 0.44, 0.03, 0.05,
        [0x918b3d, palette.grass, palette.dryGrass, 0xb7a558][i % 4], a, 0.62 - r * 3);
    }
  }

  const { north, south, half } = frontBed, middle = (north + south) / 2, top = frontSoil(ground, south) + 0.04;
  const dirt = new Mesh(new PlaneGeometry(2 * half, south - north, 1, 4).rotateX(-Math.PI / 2), soil), spots = dirt.geometry.getAttribute("position");
  for (let i = 0; i < spots.count; i++) spots.setY(i, frontSoil(ground, spots.getZ(i) + middle));
  dirt.geometry.computeVertexNormals();
  dirt.position.set(memorial, 0, middle);
  group.add(dirt);
  // The dedication stone lies back among the boulders.
  const stoneTilt = 0.62, tablet = new Mesh(new BoxGeometry(0.84, 0.2, 0.62), plain({ color: 0xd6cbb0 }));
  const lying = frontSoil(ground, -104.55) + 0.19;
  tablet.position.set(memorial + 1.2, lying, -104.55);
  tablet.rotation.x = stoneTilt;
  group.add(tablet);
  boxes.put(memorial + 1.24, lying + 0.107 * Math.cos(stoneTilt) + 0.05 * Math.sin(stoneTilt), -104.55 + 0.107 * Math.sin(stoneTilt) - 0.05 * Math.cos(stoneTilt), 0.19, 0.016, 0.33, 0x46362b, Math.PI / 2, stoneTilt);
  for (let row = 0; row < 3; row++) {
    const level = top - 0.09 - row * 0.185;
    for (const s of [-1, 1]) boxes.put(memorial + half * s, level, middle - 0.05, 0.18, 0.178, south - north - 0.1, stain[(row + s + 1) % 4]);
    // Two lengths to a course, joined in a different place each time.
    const joint = [-0.9, 1.3, 0.1][row];
    for (const [from, to] of [[-3.61, joint - 0.004], [joint + 0.004, 3.61]])
      boxes.put(memorial + (from + to) / 2, level, south, to - from, 0.178, 0.18, stain[(row + (from > -3 ? 2 : 0) + 2) % 4]);
  }
  const staffs = [-1, 0, 1].map(s => {
    const x = memorial + s * 2.64, z = -103.58, h = s ? 9.16 : 9.76, top = frontSoil(ground, z) + 0.04;
    poles.put(x, top + h / 2 - 0.05, z, 0.16, h, 0.16, 0xc4c5ca);
    poles.put(x, top + 0.03, z, 0.29, 0.15, 0.29, 0x9d9da1);
    poles.put(x + 0.103, top + h / 2 + 0.57, z, 0.013, h - 1.26, 0.013, 0xdcd9cc);
    finials.put(x, top + h + 0.04, z, 0.196, 0.2, 0.196, palette.gold);
    return { x, top: top + h, z };
  });
  group.add(chapterFlags(staffs));
  for (const mesh of [bed, dirt, plaque, tablet]) mesh.castShadow = mesh.receiveShadow = true;
  boxes.finish();
  poles.finish();
  finials.finish();
  plants.finish();
}

export const sigmaNuGrounds: Site = {
  name: "Sigma Nu grounds",
  low: [
    ...fence.map(([x, z, u, v]) => x === u ? obstacle(x - 0.27, (z + v) / 2, 1.4, z - v)
      : obstacle((x + u) / 2, z - 0.27, u - x, 1.4)),
    ...[-1, 1].map(s => obstacle(memorial + 2.13 * s, sculptureZ, 0.76, 0.76)),
    obstacle(memorial, (frontBed.north + frontBed.south) / 2, 7.22, frontBed.south - frontBed.north + 0.18),
    obstacle(memorial, sculptureZ, 3.06, 1.86),
  ],
  rings: [
    obstacle(corner.x, corner.z, 2.78, 0.54, -45),
  ],
  clear: [{ ...hackberry, r: 0.5 }],
  // The great honeylocust on 11th Street, 16.5 m tall in the scan.
  trees: [{ x: -671.25, z: -104.9, height: 16.5, crown: 4.7, species: "locust" }],
  props: planting,
  walk: base => (x, z) => base(x, z) + (onChapterWalk(x, z) ? pavingRise : 0),
  build(ground) {
    const group = new Group();
    group.name = "Sigma Nu grounds";
    boundary(group, ground);
    memorialGarden(group, ground);
    beds(group, ground);
    group.add(approach(ground), chapterSign(ground(corner.x, corner.z)));
    return { group, cull: "whole" };
  },
};
