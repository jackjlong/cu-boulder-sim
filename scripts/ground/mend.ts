// Places where the scan is not the ground of today, or shows the land under a bridge.
import { lengthOf, nearLine, sample, type Scan, type Way } from "./land.ts";

const ease = (t: number) => t * t * (3 - 2 * t);

/** Short road bridges over a path. The street wins: the ground carries it across, and the path below is lost. */
const decks: { id: number; before?: number; after?: number }[] = [
  { id: 194216322 }, // Regent Drive over the Broadway path
  { id: 194216326 }, // Broadway path
  { id: 1528590405 }, // path at the east edge
  { id: 194217256 }, { id: 194217257 }, // footbridges at Kittredge
  { id: 718736822, before: 3, after: 4 }, // Folsom Street sidewalk over the creek path
];

export function mend(scan: Scan, ways: Way[]) {
  const { x0, z0, columns, rows, heights } = scan;
  for (const { id, before = 2, after = 2 } of decks) {
    const way = ways.find((w) => w.id === id);
    if (!way) throw new Error("No way " + id);
    const long = lengthOf(way.line);
    const at = sample({ ...scan, heights: heights.slice() });
    const [a, b] = [way.line[0], way.line[way.line.length - 1]];
    const out = (p: number[], q: number[], by: number) => {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      return at(p[0] + ((p[0] - q[0]) / d) * by, p[1] + ((p[1] - q[1]) / d) * by);
    };
    const [ya, yb] = [out(a, way.line[1], before), out(b, way.line[way.line.length - 2], after)];
    const half = way.width / 2 + 0.8;
    nearLine(way.line, half + 2.5, (x, z, away, along) => {
      const c = x - x0,
        r = z - z0;
      if (c < 0 || r < 0 || c >= columns || r >= rows) return;
      const deck = ya + ((yb - ya) * along) / long;
      const k = r * columns + c;
      const hold = 1 - ease(Math.min(1, Math.max(0, (away - half) / 2.5)));
      heights[k] = Math.max(heights[k], heights[k] + (deck - heights[k]) * hold);
    });
  }
}
