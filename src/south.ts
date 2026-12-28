import { BoxGeometry, Group, IcosahedronGeometry, MeshStandardMaterial } from "three";
import { lit } from "./kit/lit.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import type { Site } from "./site.ts";

type Lot = [number, number, number, number];
type Grade = (x: number, z: number) => number;
const signs = [-1, 1];
const stone = 0xd8c6a7,
  metal = 0x2c2a27,
  gold = 0xffdea0;

// Coordinates of the tree pits, handrails and low walls also constrain footsteps.
// Keep the centre aisle and paths between the beds open to both side courts.
const beds: Lot[] = signs.flatMap((side): Lot[] => [
  [258.5 + 7.8 * side, 225.4, 4.6, 2.52],
  [258.5 + 9 * side, 218.4, 6.35, 1.48],
  [501.86 + 8.2 * side, 438.25, 6.85, 1.65],
]);
const rails: Lot[] = signs.map((side) => [258.5 + 3.55 * side, 226.65, 0.17, 6.5]);
const posts: Lot[] = signs.flatMap((side): Lot[] => [
  [258.5 + 3.55 * side, 230, 0.4, 0.4],
  [258.5 + 1.31 * side, 230, 0.32, 0.32],
]);
function obstacle([x, z, w, d]: Lot) {
  return [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([u, v]) => ({ x: x + (u * w) / 2, z: z + (v * d) / 2 }));
}
// The door cap projects 36 cm beyond the surveyed porch. Keep both
// shoulders and the rising camera outside its face at the jump apex.
export const bakerThreshold = obstacle([258.5, 221.61, 2.94, 0.46]);
export const southObstacles = [...beds, ...rails, ...posts].map(obstacle);
// Only the lanterns rise above the camera. Don't pull in the boom across
// the full length of the handrails and low planters.
export const southLamps = rails.map(([x, z, , d]) => obstacle([x, z - d / 2, 0.16, 0.16]));

/** The planted terraces, handrails and lanterns in front of Baker, and the two beds in front of the Center for Community. */
export function createSouth(grade: Grade): Group {
  const group = new Group();
  group.name = "south-courts";
  const trim = new MeshStandardMaterial({ roughness: 0.89 });
  const details = tintedBatch(group, new BoxGeometry(), trim, "south-court-stonework");
  const shrubs = tintedBatch(group, new IcosahedronGeometry(1, 0), trim, "south-court-planting");
  const box = details.put;
  let seed = 2513;
  const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  // Shallow planted terraces from CU Living's south entrance photograph.
  // Each cap follows the local slope across the apron.
  for (const [x, z, w, d] of beds) {
    const segments = Math.ceil(w / 1.25);
    const width = w / segments;
    for (let i = 0; i < segments; i++) {
      const px = x - w / 2 + (i + 0.5) * width;
      const y = grade(px, z);
      box(px, y - 0.08, z, width, 0.96, d, 0xb57658);
      box(px, y + 0.42, z, width + 0.012, 0.12, d + 0.07, stone);
      box(px, y + 0.49, z, width, 0.04, d - 0.29, 0x533c2c);
      for (let j = 0; j < 7; j++) {
        const a = px + (rand() - 0.5) * width,
          b = z + (rand() - 0.5) * (d - 0.55);
        const h = 0.21 + rand() * 0.38;
        shrubs.put(a, y + 0.54, b, 0.37, h, 0.39, rand() > 0.6 ? 0x4f6828 : 0x687938, rand() * 3);
        if (j % 2 === 0)
          shrubs.put(
            a,
            y + 0.54 + h * 0.82,
            b,
            0.125,
            0.114,
            0.14,
            x > 400 ? 0xf2e5c4 : 0xebbc46,
            rand() * 3,
          );
      }
    }
  }
  for (const [x, z, w, d] of posts) {
    const y = grade(x, z);
    box(x, y + 0.31, z, w, 0.87, d, 0xc98b72);
    box(x, y + 0.76, z, w + 0.025, 0.06, d + 0.025, stone);
    box(x, y + 0.12, z, w + 0.04, 0.24, d + 0.04, 0xb57e65);
    box(x, y + 0.677, z, w + 0.015, 0.036, d + 0.015, 0xa76e54);
  }
  for (const [x, z, , length] of rails) {
    const spacing = length / 5;
    for (let i = 0; i <= 5; i++) {
      const p = z - length / 2 + i * spacing;
      const y = grade(x, p);
      box(x, y + 0.415, p, 0.056, 1.16, 0.056, metal);
      if (i === 5) continue;
      const dy = grade(x, p + spacing) - y;
      for (const h of [0.64, 0.98])
        box(
          x,
          y + dy / 2 + h,
          p + spacing / 2,
          Math.hypot(spacing, dy) + 0.05,
          0.044,
          0.054,
          metal,
          -Math.PI / 2,
          Math.atan2(dy, spacing),
        );
    }
  }
  // Pair of lanterns beside the entry aisle.
  for (const side of signs) {
    const x = 258.5 + side * 3.55,
      z = 223.4,
      y = grade(x, z);
    lit.lamps.push({ x, y: y + 4.1, z, style: "pole" });
    box(x, y + 1.84, z, 0.082, 3.85, 0.082, metal);
    box(x, y + 3.8, z, 0.28, 0.15, 0.28, metal);
    box(x, y + 4.1, z, 0.31, 0.48, 0.31, gold);
    for (const u of signs)
      for (const v of signs) box(x + u * 0.15, y + 4.1, z + v * 0.15, 0.03, 0.5, 0.03, metal);
    box(x, y + 4.36, z, 0.44, 0.09, 0.44, metal);
    box(x, y + 4.45, z, 0.34, 0.12, 0.34, metal);
    box(x, y + 4.53, z, 0.21, 0.07, 0.21, metal);
    box(x, y + 4.63, z, 0.063, 0.19, 0.063, metal);
    box(x, y + 3.66, z, 0.19, 0.14, 0.19, metal);
    box(x, y + 3.57, z, 0.146, 0.047, 0.146, gold);
  }
  details.finish();
  shrubs.finish();
  return group;
}

export const southSite: Site = {
  name: "Center for Community and Baker court",
  rings: [bakerThreshold],
  low: southObstacles,
  high: southLamps,
  clear: [[483, 521, 419, 446]],
  clearPlanted: [
    [455, 535, 417, 448],
    // Preserve the surveyed row along Baker but keep the open field clear.
    [215, 315, 217, 350],
  ],
  trees: [
    { x: 482, z: 428, height: 10, crown: 3.6 },
    { x: 521, z: 427, height: 12, crown: 4.4 },
    { x: 250.7, z: 225.4, height: 5.9, crown: 1.72 },
    { x: 266.3, z: 225.4, height: 5.9, crown: 1.72 },
  ],
  build: (ground) => ({ group: createSouth(ground) }),
};
