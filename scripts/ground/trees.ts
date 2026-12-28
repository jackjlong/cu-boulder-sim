// Chooses the trees of the whole map. On campus they are the 8,504 places of the laser scan with its height and crown.
import { readFileSync } from "node:fs";
import type { Species } from "../../src/surfaces/trees/grow.ts";
import type { Line } from "./field.ts";
import { inRing, json } from "./land.ts";

type At = (x: number, z: number) => number;
interface Box { x0: number; z0: number; x1: number; z1: number }
export interface Placed { x: number; z: number; height: number; crown: number; kind: Species | "broadleaf" | "conifer"; scanned: boolean }

export const kinds = ["broadleaf", "conifer", "ash", "maple", "locust", "pine", "spruce", "lilac"] as const;

/** Trees of the 2020 scan that stood where something was built or cleared later. */
const gone: Box[] = [];

/** Kinds from the City of Boulder's inventory (public domain, CC0) for trees within 3 m of a scanned one. */
const named = JSON.parse(readFileSync(new URL("city-trees.json", import.meta.url), "utf8")) as [x: number, z: number, kind: Species][];

/** Trees that the scan has and neither list does, seen one by one: place, height and crown. This one is a street tree before Sigma Nu. */
const missed: [x: number, z: number, height: number, crown: number][] = [[-727.5, -92.4, 7.5, 2.2]];

export function chooseTrees({ street, walk, hall, halls, pitches, main, extent }: {
  street: At; walk: At; hall: At; halls: Line[]; pitches: Line[]; main: Box; extent: { left: number; top: number; right: number; bottom: number };
}) {
  const count = { scanned: 0, inHall: 0, inStreet: 0, moved: 0, later: 0, low: 0, named: 0, invented: 0 };
  const placed: Placed[] = [];
  const boxes = halls.map((ring) => ({ ring, x0: Math.min(...ring.map((p) => p[0])), x1: Math.max(...ring.map((p) => p[0])), z0: Math.min(...ring.map((p) => p[1])), z1: Math.max(...ring.map((p) => p[1])) }));
  for (const [x0, z0, , height, radius, kind, chance] of json("main-campus/scan/trees.json").trees as [number, number, number, number, number, string, number][]) {
    let [x, z] = [x0, z0];
    if (gone.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) { count.later++; continue; }
    // Hedges and shrubs under 1.6 m are not trees.
    if (height < 1.6) { count.low++; continue; }
    if (hall(x, z) < 0.35) { count.inHall++; continue; }
    // The scan gives the middle of the crown. A trunk leans or grows to one side, so it is moved off the paving if that is near.
    const clear = (a: number, b: number) => Math.min(street(a, b) - 0.35, walk(a, b) - 0.25, hall(a, b) - 0.5);
    if (clear(x, z) < 0) {
      let best = 9, to = [x, z];
      for (let r = 0.4; r <= Math.min(2.6, 0.8 + radius * 0.55) && best > 8; r += 0.3)
        for (let a = 0; a < 16; a++) {
          const [p, q] = [x + r * Math.cos((a * Math.PI) / 8), z + r * Math.sin((a * Math.PI) / 8)];
          if (clear(p, q) >= 0 && r < best) (best = r), (to = [p, q]);
        }
      if (best < 9) ([x, z] = to), count.moved++;
      else if (street(x, z) < 0.2) { count.inStreet++; continue; } // a car, a lamp or a crown far over the road
      // Otherwise it stands in a plaza, in a hole in the paving.
    }
    const near = named.reduce<{ d: number; kind?: Species }>((b, [a, c, k]) => { const d = Math.hypot(a - x0, c - z0); return d < b.d ? { d, kind: k } : b; }, { d: 3 });
    const slim = radius / height;
    const conifer = kind === "c" || (kind === "u" && chance > 0.42);
    if (near.kind) count.named++;
    placed.push({ x, z, height, crown: radius, scanned: true, kind: near.kind ?? (conifer ? "conifer" : height < 5.2 && slim > 0.36 ? "lilac" : "broadleaf") });
    count.scanned++;
  }
  // Keep the old seed and origin beyond the scan. The new strip uses inventoried trees instead.
  // The inventory measures trunk diameter in inches. Height and crown spread are estimates.
  const hill = JSON.parse(readFileSync(new URL("hillTrees.json", import.meta.url), "utf8")) as [number, number, number, Placed["kind"]][];
  for (const [x, z, diameter, kind] of hill) {
    if (street(x, z) < 0.9 || walk(x, z) < 0.15) continue;
    if (boxes.some((h) => x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1 && inRing(h.ring, x, z))) continue;
    const height = Math.min(22, 1.8 + 2.65 * Math.sqrt(diameter));
    const pine = kind === "conifer" || kind === "pine" || kind === "spruce";
    placed.push({ x, z, height, crown: height * (pine ? 0.22 : 0.32), kind, scanned: false });
  }
  let seed = 213;
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  for (let a = -576 + 6; a < extent.right - 6; a += 19)
    for (let b = extent.top + 6; b < extent.bottom - 6; b += 19) {
      const x = a + random() * 11, z = b + random() * 11;
      const [skip, pine, tall] = [random(), random() < 0.18, 6 + random() * 11];
      if (x < -546 && z > -658 && z < 977) continue;
      if (x > main.x0 + 14 && x < main.x1 - 4 && z > main.z0 + 30 && z < main.z1 - 4) continue;
      if (x > 2150 && z > 200 && skip < 0.7) continue;
      if (street(x, z) < 1.2 || walk(x, z) < 0.8 || pitches.some((ring) => inRing(ring, x, z))) continue;
      if (boxes.some((h) => x > h.x0 - 3 && x < h.x1 + 3 && z > h.z0 - 3 && z < h.z1 + 3)) continue;
      placed.push({ x, z, height: tall, crown: tall * (pine ? 0.23 : 0.31), kind: pine ? "conifer" : "broadleaf", scanned: false });
      count.invented++;
    }
  // Last, so that every other tree keeps its number.
  for (const [x, z, height, crown] of missed) placed.push({ x, z, height, crown, kind: "broadleaf", scanned: false });
  // Decimetres: x, z, height, crown, and the kind with 8 added where the scan has the tree.
  const packed = placed.flatMap((t) => [Math.round(t.x * 10), Math.round(t.z * 10), Math.round(t.height * 10), Math.round(t.crown * 10), kinds.indexOf(t.kind) + (t.scanned ? 8 : 0)]);
  return { placed, packed, report: count };
}
