import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, MeshStandardMaterial } from "three";
import type { CoreBuilding } from "./worlds/boulder/main-campus/core/footprints.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { abs, color, positionLocal, sin } from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { withNodes } from "./surfaces/index.ts";
import data from "../data/processed/boulder/main-campus/core/sewall.json" with { type: "json" };
import type { Site } from "./site.ts";

// OSM contributors, relation 2735662 (ways 46275959/60), field 203657391,
// passage 438929280 and fountain 571147054. The outline here is for the map; the walls stand where the scan has them.
type Point = [number, number];
const outer = data.outer as Point[];
export const sewallField = data.field as Point[];
export const sewallCourt = data.inner as Point[];
export const sewallHall: CoreBuilding = {
  id: "relation/2735662",
  name: "Sewall Hall",
  role: "hall",
  levels: null,
  material: "sandstone",
  roof: null,
  ring: outer,
  entrances: [
    { x: -2.56, z: -176.89, kind: "main" },
    { x: 14.52, z: -189.3, kind: "yes" },
    { x: -27.83, z: -202.27, kind: "main" },
    { x: -37.59, z: -193.76, kind: "yes" },
    { x: -37.71, z: -208.99, kind: "yes" },
  ],
};
const points = (ring: number[][]) => ring.map(([x, z]) => ({ x, z }));
const urns = [
  [-29.02, -204.73],
  [-29.02, -199.81],
  [-66.94, -207.82],
  [-66.02, -197.17],
];
const benches = [
  [-33.59, -198.09],
  [-33.59, -206.35],
];
function obstacle(x: number, z: number, w: number, d: number) {
  return points([
    [x - w, z - d],
    [x + w, z - d],
    [x + w, z + d],
    [x - w, z + d],
  ]);
}
export const sewallObstacles = [
  ...urns.map(([x, z]) => obstacle(x, z, 0.38, 0.38)),
  points(data.fountain),
  ...[-1, 1].map((side) => {
    const x = -22.58 + side * 6.2;
    return points([
      [x - 4.25, -171.5],
      [x + 4.25, -171.5],
      [x + 4.25, -171],
      [x - 4.25, -171],
    ]);
  }),
];

/** The rose garden, the lion fountain and the furniture of the court. src/halls/sewall.ts draws the hall. */
export function createSewall(elevationAt: (x: number, z: number) => number) {
  const group = new Group();
  group.name = "sewall-garden";
  const grade = elevationAt(-22.58, -171.26);
  group.position.y = grade;
  const stone = 0xddcbb0,
    cap = 0xf0dec1,
    dark = 0x43312b;
  const trim = new MeshStandardMaterial({ roughness: 0.87 });
  const boxes = tintedBatch(group, new BoxGeometry(), trim, "sewall-trim");
  const box = boxes.put;
  // Klauder's south rose garden and recirculating lion fountain, described
  // in CU Boulder's Campus Design Guidelines, Landscaping Elements.
  const ornaments = tintedBatch(group, new IcosahedronGeometry(1, 0), trim, "sewall-planting");
  const oval = ornaments.put;
  const cx = -22.58,
    cz = -171.26;
  const basin = tintedBatch(group, new CylinderGeometry(1, 1, 1, 48), trim, "sewall-fountain");
  basin.put(cx, 0.138, cz, 1.72, 0.66, 1.72, 0xc39876);
  basin.put(cx, 0.403, cz, 1.78, 0.193, 1.78, stone);
  basin.put(cx, 0.51, cz, 1.53, 0.04, 1.53, 0x386468);
  for (let j = 0; j < 32; j++) {
    const a = (Math.PI * j) / 16;
    box(cx + 1.65 * Math.sin(a), 0.56, cz + 1.65 * Math.cos(a), 0.322, 0.159, 0.314, j % 3 ? stone : cap, a);
  }
  let seed = 436;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const sign of [-1, 1]) {
    const x = cx + sign * 6.2;
    box(x, 0.31, cz, 8.5, 0.93, 0.5, 0xb68462);
    box(x, 0.8, cz, 8.53, 0.14, 0.62, stone);
    for (const r of [2.01, 10.09]) {
      box(cx + sign * r, 0.55, cz, 0.73, 1.38, 0.73, 0xb8825e);
      box(cx + sign * r, 1.24, cz, 0.9, 0.17, 0.91, cap);
    }
    const lion = cx + sign * 2.01;
    oval(lion, 1.68, cz, 0.38, 0.5, 0.29, stone);
    oval(lion + sign * 0.18, 1.52, cz, 0.27, 0.25, 0.31, stone);
    oval(lion - sign * 0.154, 2.04, cz, 0.37, 0.39, 0.37, 0xbfaa8d);
    oval(lion - sign * 0.32, 2.05, cz, 0.29, 0.26, 0.27, cap);
    oval(lion - sign * 0.49, 1.98, cz, 0.2, 0.14, 0.19, stone);
    for (const side of [-1, 1]) {
      oval(lion - sign * 0.22, 2.28, cz + side * 0.21, 0.11, 0.112, 0.084, stone);
      oval(lion - sign * 0.53, 2.11, cz + side * 0.122, 0.035, 0.038, 0.035, dark);
      oval(lion - sign * 0.24, 1.51, cz + side * 0.15, 0.12, 0.28, 0.114, cap);
      oval(lion - sign * 0.318, 1.364, cz + side * 0.15, 0.17, 0.086, 0.118, stone);
    }
    for (let i = 0; i < 80; i++) {
      const px = x + (rand() - 0.5) * 7.65,
        pz = cz - 0.73 - rand() * 1.37;
      const h = 0.31 + 0.28 * rand();
      oval(px, h - 0.065, pz, 0.52, h + 0.08, 0.49, [0x486028, 0x334721, 0x617436][i % 3]);
      for (let k = 0; k < 3; k++)
        oval(
          px + rand() * 0.43 - 0.21,
          h * 2 + 0.026,
          pz + rand() * 0.43 - 0.21,
          0.079,
          0.063,
          0.077,
          [0xb42043, 0xf58172, 0xe74e53][k],
        );
    }
  }
  // The court paths stay clear. Two slatted benches sit just inside
  // the lawn and a pair of stone urns frame the inner doors.
  for (const [x, z] of benches) {
    const y = elevationAt(x, z) - grade;
    const side = z < -202 ? -1 : 1;
    for (const end of [-1, 1]) {
      box(x + 0.78 * end, y + 0.18, z, 0.22, 0.59, 0.54, stone);
      box(x + 0.78 * end, y + 0.64, z + 0.26 * side, 0.084, 0.8, 0.086, dark);
    }
    for (let i = 0; i < 5; i++) box(x, y + 0.48, z + (i - 2) * 0.11, 2.05, 0.072, 0.095, 0x885133);
    for (let i = 0; i < 3; i++) box(x, y + 0.68 + i * 0.134, z + 0.2 * side, 2.05, 0.115, 0.07, 0x70412a);
  }
  for (const [x, z] of urns) {
    const y = elevationAt(x, z) - grade;
    for (const [r, h, base] of [
      [0.39, 0.22, 0.02],
      [0.26, 0.48, 0.3],
      [0.39, 0.15, 0.575],
      [0.45, 0.12, 0.71],
    ])
      basin.put(x, y + base, z, r, h, r, stone);
    for (let k = 0; k < 60; k++) {
      const t = k / 60,
        r = 0.48 * (1 - t),
        a = k * 2.4;
      oval(
        x + r * Math.cos(a) * 0.63,
        y + 1 + t * 1.97,
        z + r * Math.sin(a) * 0.63,
        0.09 + r * 0.66,
        0.35,
        0.09 + r * 0.66,
        [0x355730, 0x486a3d, 0x203f2b][k % 3],
      );
    }
  }
  for (const z of [-211.5, -191.05]) {
    for (let i = 0; i < 120; i++) {
      const x = -56 + rand() * 11.6,
        pz = z + rand() * 1.96 - 0.98;
      const h = rand() * 0.42 + 0.37;
      oval(
        x,
        elevationAt(x, pz) - grade + h - 0.12,
        pz,
        0.59,
        h + 0.09,
        0.56,
        [0x33552a, 0x576e2f, 0x435f27][i % 3],
      );
    }
  }
  const water = new MeshStandardMaterial({ color: 0xc0e9ed, roughness: 0.19, metalness: 0.23 });
  // Bands of light run along each jet, away from the spout.
  const along = abs(positionLocal.x.add(22.58)).oneMinus().add(0.4);
  withNodes(water, {
    colorNode: color(0xc0e9ed).mul(sin(along.mul(35).sub(breezeTime.mul(14))).mul(0.46).add(0.82)),
  });
  const streams = tintedBatch(group, new CylinderGeometry(1, 1, 1, 6), water, "sewall-jets", false);
  for (const sign of [-1, 1]) {
    const jet = (t: number) => 1.96 + 0.68 * t - 2.12 * t * t;
    for (let i = 0; i < 20; i++) {
      const t = i / 20,
        dy = jet(t + 0.05) - jet(t);
      streams.put(
        cx + sign * (1.4 - t - 0.025),
        jet(t) + dy * 0.5,
        cz,
        0.023,
        Math.hypot(0.05, dy) + 0.015,
        0.023,
        0xffffff,
        0,
        Math.atan2(sign * 0.05, dy),
      );
    }
  }
  boxes.finish();
  ornaments.finish();
  basin.finish();
  streams.finish();
  return group;
}

export const sewallSite: Site = {
  name: "Sewall garden and court",
  rings: sewallObstacles,
  low: benches.map(([x, z]) => obstacle(x, z, 1.03, 0.32)),
  field: sewallField,
  clear: [[-75, 19, -232, -166]],
  build: (ground) => ({ group: createSewall(ground) }),
};
