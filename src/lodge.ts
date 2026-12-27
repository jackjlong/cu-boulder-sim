import { BoxGeometry, Group, MeshStandardMaterial } from "three";
import { ringOf, sites } from "./districts.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { arrivalRings, lodgeArrival } from "./lodgeArrival.ts";
import { clubRing, lodgeClub } from "./lodgeClub.ts";
import { lodgePool, obstacles, poolRing } from "./lodgePool.ts";
import { glass } from "./surfaces/glass.ts";
import type { Site } from "./site.ts";

// Existing OSM footprints. The Lodge's gallery shows two open galleries over a
// half basement. Heights, bay spacing and the street and west elevations are estimates.
const footprints = [212000871, 212000868];
const [east, west] = footprints.map((id) => sites.find((s) => s.id === id)!.ring);
export const lodgeView = { x: 1408.4, z: 598.85, yaw: Math.PI, pitch: -0.09 };
export const lodgeLocation = {
  name: "The Lodge",
  aliases: "apartments aurora pool",
  ring: east,
  extra: [west],
  entrances: [{ x: lodgeView.x, z: lodgeView.z }],
};
const grade = -27.5,
  deck = grade + 0.045;
const onDeck = (x: number, z: number) =>
  (x >= 1397 && x <= 1421 && z >= 600 && z <= 618) ||
  (x >= 1405.8 && x <= 1412 && z >= 587 && z < 600) ||
  (x >= 1412 && x <= 1421 && z >= 598 && z < 600);
const iron = 0x292c2e,
  siding = 0xd5d1c5,
  white = 0xf0ebe0,
  cedar = 0x9a4b2a;
const landings = [
  [1393.4, 1394.87, 568.4, 621.5],
  [1422.5, 1424, 568.4, 621.5],
  [1394.87, 1422.5, 620.01, 621.5],
];
export const lodgeSite: Site = {
  name: lodgeLocation.name,
  footprints,
  grade: (base) => (x, z) => {
    const weight = Math.min(1, (x - 1354) / 18, (1461 - x) / 18, (z - 543) / 15, (663 - z) / 16);
    const y = base(x, z);
    return weight <= 0 ? y : y + (grade - y) * weight;
  },
  walk: (base) => (x, z) => (onDeck(x, z) ? deck : base(x, z)),
  rings: [ringOf(clubRing)],
  low: [
    poolRing,
    [
      [1412.9, 598],
      [1415.15, 598],
      [1415.15, 598.36],
      [1412.9, 598.36],
    ],
    [
      [1394.86, 583.2],
      [1397.18, 583.2],
      [1397.18, 584.8],
      [1394.86, 584.8],
    ],
    [
      [1420.22, 583.2],
      [1422.54, 583.2],
      [1422.54, 584.8],
      [1420.22, 584.8],
    ],
    ...arrivalRings,
    ...obstacles,
    ...landings.map(([a, b, c, d]) => [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ]),
  ].map(ringOf),
  clearPlanted: [
    [1367, 1450, 556, 650],
    [1286, 1325, 561, 647],
  ],
  trees: [
    { x: 1396.3, z: 618.3, height: 12.4, crown: 2.85, form: "conifer" },
    { x: 1421.3, z: 618.8, height: 11.6, crown: 2.55, form: "conifer" },
    { x: 1396.3, z: 581, height: 7.9, crown: 2.15 },
    { x: 1421, z: 570, height: 8.1, crown: 2.3 },
  ],
  build(ground) {
    const group = new Group();
    group.name = lodgeLocation.name;
    const cube = new BoxGeometry();
    const walls = tintedBatch(group, cube, new MeshStandardMaterial({ roughness: 0.85 }), "Lodge walls");
    const trim = tintedBatch(group, cube, new MeshStandardMaterial({ roughness: 0.68 }), "Lodge trim", false);
    const panes = tintedBatch(
      group,
      cube,
      glass({ room: { floor: grade + 1.39, high: 2.89, wide: 3.3, deep: 5 } }),
      "Lodge windows",
      false,
    );
    // The rectangular roof sections meet behind the fascia. The outer wall follows
    // each surveyed segment, including the recess on the west side.
    function apartments(ring: number[][], floor: number, roofs: number[][]) {
      for (const [x0, x1, z0, z1] of roofs) walls.put((x0 + x1) / 2, floor + 7.46, (z0 + z1) / 2, x1 - x0, 0.19, z1 - z0, 0x585a58);
      for (const [i, [x, z]] of ring.entries()) {
        const [endX, endZ] = ring[(i + 1) % ring.length];
        const len = Math.hypot(endX - x, endZ - z);
        const dx = (endX - x) / len,
          dz = (endZ - z) / len,
          yaw = -Math.atan2(dz, dx);
        const court = ring === east && i >= 8 && i <= 10;
        const part = (at: number, y: number, out: number, w: number, h: number, d: number, color: number, batch = trim) =>
          batch.put(x + at * dx - out * dz, floor + y, z + at * dz + out * dx, w, h, d, color, yaw);
        const mid = len / 2;
        part(mid, 2.69, -0.1, len + 0.04, 9.44, 0.21, siding, walls);
        part(mid, -0.32, 0.01, len, 3.22, 0.06, 0x777572, walls);
        part(mid, 7.33, 0.22, len + 0.5, 0.27, 0.84, iron, walls);
        const bays = Math.max(1, Math.round(len / (court ? 6.2 : 4.4)));
        const span = len / bays;
        if (court) {
          part(mid, 7.28, 0.79, len, 0.17, 1.83, iron, walls);
          for (let j = 0; j <= bays; j++) part(j * span, 4.19, 1.39, 0.085, 6.18, 0.085, iron, walls);
          for (let j = 1; j < len / 0.19; j++) part(j * 0.19, 4.23, 0.014, 0.017, 5.97, 0.034, 0xbbb8ad);
        }
        for (const y of [1.39, 4.28]) {
          if (court) {
            part(mid, y - 0.11, 0.73, len, 0.22, 1.5, iron, walls);
            const opening = y < 2 && i !== 9;
            const gap = opening ? Math.abs((584 - z) / dz) : 0;
            for (const h of [0.09, 1]) {
              if (!opening) part(mid, y + h, 1.41, len, 0.045, 0.05, iron);
              else {
                part((gap - 0.75) / 2, y + h, 1.41, gap - 0.75, 0.045, 0.05, iron);
                part((len + gap + 0.75) / 2, y + h, 1.41, len - gap - 0.75, 0.045, 0.05, iron);
              }
            }
            const bars = Math.ceil(len / 0.145);
            for (let k = 0; k < bars; k++)
              if (!opening || Math.abs(((k + 0.5) * len) / bars - gap) > 0.75)
                part(((k + 0.5) * len) / bars, y + 0.55, 1.41, 0.019, 0.91, 0.019, iron);
          } else part(mid, y - 0.1, 0.045, len, 0.15, 0.12, 0xa8a59d);
          for (let j = 0; j < bays; j++) {
            const u = span * (j + 0.5);
            const w = court ? 1.82 : 2.32,
              a = u + (court ? 1.25 : 0);
            part(a, y + 1.39, 0.064, w + 0.15, 1.45, 0.1, white);
            part(a, y + 1.39, 0.121, w, 1.31, 0.024, 0xffffff, panes);
            part(a, y + 1.39, 0.149, 0.046, 1.34, 0.035, white);
            // Vary the drop of the blinds by apartment, keeping some fully raised.
            const blind = ((i * 5 + j * 7 + (y < 2 ? 3 : 0)) % 11) / 11;
            if (blind > 0.42) {
              const h = 1.48 * (blind - 0.27);
              part(a, y + 2.04 - h / 2, 0.14, w, h, 0.009, j % 2 ? 0xb6afa1 : 0xe3ded0);
              part(a, y + 2.04 - h, 0.15, w, 0.025, 0.018, 0x747067);
            }
            part(a, y + 0.68, 0.117, w + 0.18, 0.056, 0.19, white);
            if (y < 2) {
              part(a, 0.53, 0.06, w, 0.82, 0.06, 0xddd9d1);
              part(a, 0.53, 0.11, w - 0.12, 0.71, 0.05, 0x323e46);
              part(a, 0.53, 0.15, 0.04, 0.71, 0.04, white);
            }
            if (!court) continue;
            const door = u - 1.25;
            part(door, y + 1.08, 0.07, 1.74, 2.16, 0.1, cedar);
            for (const side of [-1, 1]) {
              const p = door + side * 0.404;
              part(p, y + 1.18, 0.137, 0.67, 1.76, 0.04, 0xffffff, panes);
              for (let k = 1; k < 5; k++) part(p, y + 0.3 + 0.352 * k, 0.163, 0.67, 0.028, 0.03, cedar);
              part(p, y + 1.18, 0.166, 0.024, 1.76, 0.03, cedar);
              part(door + side * 0.08, y + 1, 0.18, 0.04, 0.18, 0.072, 0xb49a66);
            }
            part(door + 1.04, y + 1.65, 0.14, 0.13, 0.33, 0.16, iron);
            part(door + 1.04, y + 1.65, 0.21, 0.094, 0.23, 0.055, 0xffe4b6);
            part(a, y + 0.4, 0.13, 0.96, 0.49, 0.21, 0x9e9b93);
            for (let k = 0; k < 6; k++) part(a, y + 0.25 + k * 0.057, 0.24, 0.82, 0.022, 0.025, 0x595855);
          }
        }
      }
    }
    apartments(east, grade, [
      [1370, 1393.45, 568.2, 625.45],
      [1423.95, 1447.5, 568.2, 625.45],
      [1380, 1437, 621.5, 645.9],
    ]);
    apartments(west, ground(1307, 602), [
      [1299.3, 1322.4, 564.45, 644.96],
      [1287.9, 1299.3, 564.4, 585],
      [1287.8, 1299.3, 624.96, 644.96],
    ]);
    const courtyard = lodgePool();
    courtyard.position.y = deck;
    const arrival = lodgeArrival();
    arrival.position.y = ground(1400, 592);
    const club = lodgeClub();
    club.position.y = deck;
    group.add(courtyard, arrival, club);
    // Service boxes behind the roof edges, repeated in pairs along the wings.
    for (const x of [1380, 1436]) {
      for (const z of [579, 592, 605, 618]) {
        walls.put(x, grade + 7.85, z, 2.4, 0.65, 1.45, 0xadaea3);
        trim.put(x, grade + 8.2, z, 2.53, 0.07, 1.52, 0x777975);
        for (const offset of [-0.59, 0.59]) trim.put(x + offset, grade + 8.24, z, 0.77, 0.025, 0.87, iron);
      }
    }
    // Short gallery stairways face the central lawn.
    for (const [x, direction] of [
      [1395, 1],
      [1422.4, -1],
    ]) {
      for (let i = 0; i < 8; i++) {
        const h = ((8 - i) * 1.39) / 8;
        walls.put(x + direction * i * 0.29, grade + h / 2 - 0.02, 584, 0.295, h + 0.04, 1.6, 0x918f86);
        for (const side of [-0.75, 0.75]) trim.put(x + direction * i * 0.29, grade + h + 0.4, 584 + side, 0.036, 0.91, 0.036, iron);
      }
      for (const side of [-0.75, 0.75])
        trim.put(x + direction * 1.015, grade + 1.65, 584 + side, 2.6, 0.06, 0.06, iron, 0, -direction * 0.54);
    }
    walls.put(1409, deck - 0.15, 609, 24, 0.3, 18, 0xc6b7a0);
    walls.put(1408.9, deck - 0.15, 593.5, 6.2, 0.3, 13, 0xbab4a7);
    walls.put(1416.5, deck - 0.15, 599, 9, 0.3, 2, 0xbab4a7);
    for (let i = 1; i < 8; i++) trim.put(1397 + 3 * i, deck + 0.002, 609, 0.014, 0.004, 18, 0x958979);
    for (let i = 1; i < 6; i++) trim.put(1409, deck + 0.002, 600 + 3 * i, 24, 0.004, 0.014, 0x958979);
    walls.finish();
    trim.finish();
    panes.finish();
    return { group };
  },
};
