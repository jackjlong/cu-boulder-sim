import sites from "../data/processed/boulder/districts/sites.json" with { type: "json" };
import surfaces from "../data/processed/boulder/districts/surfaces.json" with { type: "json" };
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

export { sites, surfaces };

// The mapped area. Its paint covers this much.
export const extent = { left: -576, top: -1170, right: 2781, bottom: 1818 };
export const width = extent.right - extent.left,
  depth = extent.bottom - extent.top;
export const works = [
  [
    [378, 254],
    [474, 254],
    [474, 343],
    [378, 343],
  ],
  // Business field. The fence keeps clear of the Leeds yard, its drive and the sidewalk along Regent Drive.
  [
    [684, 280],
    [792, 273],
    [792, 343],
    [768, 387],
    [715, 434],
    [700, 420],
    [690, 410],
    [684, 405.5],
  ],
];
export const ringOf = (ring: number[][]) => ring.map(([x, z]) => ({ x, z }));
// The level-one connector between ITLL and the Discovery Learning
// Center spans Regent's west walkway. OSM way 242655942 continues below.
export const engineeringBridge = 706728928;
/** Mapped walls and work fences. `left` are buildings that bring walls of their own. */
export const wallsWithout = (left: Set<string | number>) =>
  [...sites.filter((b) => b.id !== engineeringBridge && !left.has(b.id)).map((b) => b.ring), ...works].map(ringOf);
export const districtWalls = wallsWithout(new Set());
// Short independent rail sections leave the bridge heads open. The 19th Street way runs down the bank before it
// becomes a bridge. src/ground/bridges.ts draws the two bridges by the campus, and perimeter.ts the rails of the third.
export const rails: number[][][] = [];
export const eastRails: number[][][] = [];
const bridgeFrom = new Map([[896855306, 9], [665208361, 1], [663976513, 1]]);
for (const { id, line } of surfaces.streets) {
  for (let i = bridgeFrom.get(id) ?? Infinity; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [a, b] = line[i],
      dx = a - x,
      dz = b - z,
      length = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const at = (u: number, r: number) => [
        x + dx * u + (side * r * dz) / length,
        z + dz * u - (side * r * dx) / length,
      ];
      rails.push([at(0, 1.85), at(1, 1.85), at(1, 1.99), at(0, 1.99)]);
      if (id === 663976513) eastRails.push(rails[rails.length - 1]);
    }
  }
}
export const banks = surfaces.water.map(ringOf);

// Sample lawn pixels after painting walks, building buffers and water.
// This keeps planting deterministic without testing each tree against
// thousands of outlines at startup.
export function districtTrees(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = "#ff00ff";
  ctx.lineWidth = 7;
  for (const { ring } of sites) {
    ctx.beginPath();
    for (const [x, z] of ring) ctx.lineTo(x, z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const pixels = ctx.getImageData(0, 0, width, depth).data;
  ctx.restore();
  let seed = 213;
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const trees: TreeInstance[] = [];
  for (let a = 0; a < width; a += 19)
    for (let b = 0; b < depth; b += 19) {
      const i = a + 4 + Math.floor(random() * 11),
        j = b + 4 + Math.floor(random() * 11);
      const x = i + extent.left,
        z = j + extent.top;
      if (i >= width - 2 || j >= depth - 2 || (x > -410 && x < 576 && z > -307 && z < 486)) continue;
      if (x > 2150 && z > 200 && random() < 0.7) continue;
      if (
        [0, -1, 1, -width, width].some(
          (d) => pixels[4 * (j * width + i + d)] !== 0 || pixels[4 * (j * width + i + d) + 1] !== 0,
        )
      )
        continue;
      const pine = random() < 0.18,
        height = 6 + random() * 11;
      trees.push({
        x,
        z,
        height,
        trunk: 0.11 + height * 0.012,
        crown: height * (pine ? 0.23 : 0.31),
        mapped: false,
        form: pine ? "conifer" : "broadleaf",
      });
    }
  return trees;
}
