// Places where the scan is not the ground of today, or shows the land under a bridge.
import { inRing, lengthOf, nearLine, sample, type Line, type Scan, type Way } from "./land.ts";

const ease = (t: number) => t * t * (3 - 2 * t);

/** Short road bridges over a path. The street wins: the ground carries it across, and the path below is lost. */
const decks: { id: number; before?: number; after?: number }[] = [
  { id: 194216322 }, // Regent Drive over the Broadway path
  { id: 194216326 }, // Broadway path
  { id: 1528590405 }, // path at the east edge
  { id: 194217256 }, { id: 194217257 }, // footbridges at Kittredge
  { id: 718736822, before: 3, after: 4 }, // Folsom Street sidewalk over the creek path
];

/** Level places the scan did not see. Their walls are in src/ground/walls.ts. */
const levels: { ring: Line; y: number }[] = [
  // West yard of the East District Energy Plant. The scan has a hole here with the yard's edge at -15.3 on its north
  // side. The aerial of 2019 shows one level yard as far as the walls.
  { ring: [[915.9, 350.5], [935, 350.5], [935, 383.1], [919.2, 383.1], [915.9, 379.4]], y: -15.3 },
];

export function mend(scan: Scan, ways: Way[]) {
  const { x0, z0, columns, rows, heights } = scan;
  // College Avenue's pedestrian underpass cuts both carriageways of Broadway.
  // Interpolate just the span, using the scanned approaches on either side.
  const college = [
    [[-347.06, 133.08], [-342.92, 139.58], [-338.27, 145.96]],
    [[-338.47, 126.06], [-335.73, 130.55], [-333.06, 134.56], [-326.07, 143.32]],
  ];
  for (const { id, before = 2, after = 2 } of decks) {
    const way = ways.find((w) => w.id === id);
    if (!way) throw new Error("No way " + id);
    span(way.line, way.width, before, after);
  }
  for (const line of college) span(line, 7.5, 2, 2);
  function span(line: Line, width: number, before: number, after: number) {
    const long = lengthOf(line);
    const at = sample({ ...scan, heights: heights.slice() });
    const [a, b] = [line[0], line[line.length - 1]];
    const out = (p: number[], q: number[], by: number) => {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      return at(p[0] + ((p[0] - q[0]) / d) * by, p[1] + ((p[1] - q[1]) / d) * by);
    };
    const [ya, yb] = [out(a, line[1], before), out(b, line[line.length - 2], after)];
    const half = width / 2 + 0.8;
    nearLine(line, half + 2.5, (x, z, away, along) => {
      const c = x - x0,
        r = z - z0;
      if (c < 0 || r < 0 || c >= columns || r >= rows) return;
      const deck = ya + ((yb - ya) * along) / long;
      const k = r * columns + c;
      const hold = 1 - ease(Math.min(1, Math.max(0, (away - half) / 2.5)));
      heights[k] = Math.max(heights[k], heights[k] + (deck - heights[k]) * hold);
    });
  }
  for (const { ring, y } of levels) {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    for (let z = Math.ceil(Math.min(...zs)); z <= Math.max(...zs); z++)
      for (let x = Math.ceil(Math.min(...xs)); x <= Math.max(...xs); x++) if (inRing(ring, x, z)) heights[(z - z0) * columns + x - x0] = y;
  }
  // North-west of Rustandy the scan of 2020 shows spoil heaps of the building site. Even them out.
  {
    const from = heights.slice();
    const [w, e, n, s] = [552, 590, 252, 348];
    for (let z = n; z <= s; z++)
      for (let x = w; x <= e; x++) {
        let [sum, count] = [0, 0];
        for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) if (i * i + j * j < 50 && x + i < 592) (sum += from[(z + j - z0) * columns + x + i - x0]), count++;
        const k = (z - z0) * columns + x - x0;
        heights[k] += (sum / count - heights[k]) * ease(Math.min(1, Math.min(x - w, z - n, s - z, e - x) / 6));
      }
  }
}
