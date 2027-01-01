import { BoxGeometry, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ringOf } from "../districts.ts";
import { concrete, metal } from "../surfaces/index.ts";
import type { Elevation, Site } from "../site.ts";

// The two footbridges over Boulder Creek. The line is the mapped way and the height of the deck is from the laser
// scan. The rail, the edge beam and the piers are plain guesses, and so are the last metres down to the path.

type Spot = [x: number, z: number, y: number];
interface Bridge {
  name: string;
  half: number;
  line: Spot[];
}
const bridges: Bridge[] = [
  {
    name: "22nd Street Pedestrian Bridge",
    half: 1.85,
    line: [
      [451.5, -232.4, -20.65], [447.65, -236.15, -20.8], [426.98, -244.51, -22.35], [415.06, -253.5, -23.4], [409.3, -265.34, -24.2], [407.97, -276.3, -24.75],
      [405.98, -285.35, -25.15], [400.51, -293.9, -25.8], [392.58, -300.7, -26.65], [362.18, -313.67, -28.85],
    ],
  },
  {
    name: "19th Street Pedestrian Bridge",
    half: 1.85,
    line: [
      [144.68, -252.48, -21.35], [137.28, -250.07, -21.3], [128.01, -248.73, -21.3], [120.5, -249.81, -21.3], [112.42, -252.75, -21.3],
      [103.01, -264.78, -21.3], [99.89, -272.15, -21.3], [98.05, -278.26, -21.8], [97.15, -287.46, -22.75], [96.95, -318.71, -24.3],
      [95.97, -325.57, -24.55], [91.86, -335.11, -25], [87.31, -340.19, -25.35],
      [82, -344.5, -26.1], [76.3, -347.1, -26.8],
    ],
  },
];

/** Height of a deck at a place, or nothing beside it. */
function deckAt({ line, half }: Bridge, x: number, z: number) {
  let best = half,
    y: number | undefined;
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1],
      [bx, bz, by] = line[i];
    const dx = bx - ax,
      dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const away = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (away < best) {
      best = away;
      y = ay + (by - ay) * t;
    }
  }
  return y;
}
const box = bridges.map(({ line }) => [Math.min(...line.map((p) => p[0])) - 3, Math.max(...line.map((p) => p[0])) + 3, Math.min(...line.map((p) => p[1])) - 3, Math.max(...line.map((p) => p[1])) + 3]);

export const bridgeDecks = (base: Elevation): Elevation => (x, z) => {
  const under = base(x, z);
  for (let i = 0; i < bridges.length; i++) {
    const [w, e, n, s] = box[i];
    if (x < w || x > e || z < n || z > s) continue;
    const y = deckAt(bridges[i], x, z);
    if (y !== undefined) return Math.max(under, y);
  }
  return under;
};

/** Where a deck lies on the bank, the scan took it for the ground, and grass came up through the slab. The ground goes below it there, and meets it at both ends. */
const underDecks = (base: Elevation): Elevation => (x, z) => {
  const ground = base(x, z);
  for (let i = 0; i < bridges.length; i++) {
    const [w, e, n, s] = box[i], { line, half } = bridges[i];
    if (x < w || x > e || z < n || z > s) continue;
    const deck = deckAt({ ...bridges[i], half: half + 1 }, x, z);
    if (deck === undefined) continue;
    let deep = 0.4;
    for (const [[x0, z0], [x1, z1]] of [line.slice(0, 2), line.slice(-2).reverse()])
      if (Math.hypot(x - x0, z - z0) < 4) deep = Math.min(deep, 0.02 + (0.1 * ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0))) / Math.hypot(x1 - x0, z1 - z0));
    if (deep > 0) return Math.min(ground, deck - deep);
  }
  return ground;
};

/** Points at the sides of a line, square to it, with the corners joined. */
function side(line: Spot[], by: number): Spot[] {
  return line.map(([x, z, y], i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [x - ((b[1] - a[1]) / l) * by, z + ((b[0] - a[0]) / l) * by, y];
  });
}
function strip(sections: [by: number, up: number][], line: Spot[]) {
  const position: number[] = [];
  for (let k = 1; k < sections.length; k++) {
    const [p, q] = [sections[k - 1], sections[k]].map(([by, up]) => side(line, by).map(([x, z, y]) => [x, y + up, z]));
    for (let i = 1; i < line.length; i++) for (const c of [p[i - 1], q[i - 1], p[i], p[i], q[i - 1], q[i]]) position.push(...c);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return geometry;
}
/** The mapped lines have corners. A point every 3 m on a smooth curve through them. */
function curved(line: Spot[]): Spot[] {
  const out: Spot[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
    const parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3));
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      out.push([0, 1, 2].map((n) => b[n] + 0.5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + t * (3 * (b[n] - c[n]) + d[n] - a[n])))) as Spot);
    }
  }
  return [...out, line[line.length - 1]];
}
for (const bridge of bridges) bridge.line = curved(bridge.line);

/** The rails as drawn. They hold whoever is on the deck, and whoever walks below. */
const rails = bridges.flatMap(({ line, half }) =>
  [-1, 1].flatMap((s) => {
    const [a, b] = [side(line, s * half), side(line, s * (half + 0.14))];
    return a.slice(1).map((_, i) => ringOf([a[i], a[i + 1], b[i + 1], b[i]]));
  }));

export const bridgeSite: Site = {
  name: "Creek footbridges",
  grade: underDecks,
  walk: bridgeDecks,
  low: rails,
  clear: [(x, z) => bridges.some((bridge) => deckAt({ ...bridge, half: 3.5 }, x, z) !== undefined)],
  build(ground) {
    const group = new Group();
    group.name = "creek-footbridges";
    const slabs: BufferGeometry[] = [],
      steel: BufferGeometry[] = [];
    for (const { line, half } of bridges) {
      const w = half + 0.12;
      slabs.push(strip([[-w, -0.55], [-w, 0.04], [-half + 0.1, 0.04], [-half + 0.1, 0.01], [half - 0.1, 0.01], [half - 0.1, 0.04], [w, 0.04], [w, -0.55], [-w, -0.55]], line));
      for (const s of [-1, 1]) {
        for (const up of [0.15, 0.42, 0.69, 0.96, 1.2]) {
          const r = up === 1.2 ? 0.035 : 0.016;
          steel.push(strip([[-r, -r], [-r, r], [r, r], [r, -r], [-r, -r]].map(([by, h]) => [s * half + by, up + h]), line));
        }
        for (const [x, z, y] of side(line, s * half)) {
          const post = new BoxGeometry(0.06, 1.2, 0.06).translate(x, y + 0.6, z).toNonIndexed();
          post.deleteAttribute("uv");
          steel.push(post);
        }
      }
      // A pier about every 15 m where the deck is well above the ground.
      for (let i = 5; i < line.length - 2; i += 5) {
        const [x, z, y] = line[i];
        const foot = ground(x, z);
        if (y - foot < 1.6) continue;
        const pier = new BoxGeometry(1.1, y - foot + 0.4, 1.1).translate(x, (y + foot) / 2 - 0.45, z).toNonIndexed();
        pier.deleteAttribute("uv");
        slabs.push(pier);
      }
    }
    const deck = new Mesh(mergeGeometries(slabs), concrete({ color: 0xc8c0b4, boards: false, side: DoubleSide }));
    const rail = new Mesh(mergeGeometries(steel), metal({ color: 0x5b4334, side: DoubleSide }));
    for (const mesh of [deck, rail]) mesh.castShadow = mesh.receiveShadow = true;
    group.add(deck, rail);
    return { group };
  },
};
