import { dice } from "./dice.ts";
import type { Paths } from "./paths.ts";

// Where people stay put: talking beside a walk, sitting on a lawn or a bench. The same place always has the same people.

export type Spot = { id: string; x: number; z: number; yaw: number; clip: string; seed: number; /** Raised above the ground. */ up: number; /** Wears a bag. */ bag: boolean; /** Has a bag beside them. */ pack: boolean };
/** A bench people may use: the middle of the seat, the way sitters face, and its length. Seats are taken to be about 0.47 m high. */
export type Bench = { x: number; z: number; yaw: number; length: number };

/** The slatted benches of Norlin's west terrace, which face the quad. */
export const benches: Bench[] = [-8.15, -4.9, 2.84, 6.09].map((z) => ({ x: -39.72, z, yaw: Math.PI / 2, length: 2.1 }));

/** Two friends by the lawns where people are most often seen from the main walks: x, z and the line between them. */
const known = [
  [334, 279, 1.3], [347, 297, -0.3], [274, 315, 2.2], [242, 276, -0.61], [6, -157, 2.5], [-26, -132, 1.9], [-75, 8, 0.17],
  [-124, -17, 0.38], [-146, 9, -1.03], [-184, -10, 2.36], [-209, 12, 0.58], [303, 308, 0.54], [309, 265, -1.19], [-70, -10, 0.72],
  // The Lodge courtyard lawn, bike rack and pool deck.
  [1401, 597, 0.4], [1419.3, 605, 1.0], [1396.2, 601, 1.3], [1403.6, 590, 1.5],
];
const CELL = 30;

export function createSpots(paths: Paths, lawns: number[][][], seats: Bench[]) {
  const greens = lawns.map((ring) => ({ ring, left: Math.min(...ring.map((p) => p[0])), right: Math.max(...ring.map((p) => p[0])), top: Math.min(...ring.map((p) => p[1])), bottom: Math.max(...ring.map((p) => p[1])) }));
  const onLawn = (x: number, z: number) =>
    greens.some(({ ring, left, right, top, bottom }) => {
      if (x < left || x > right || z < top || z > bottom) return false;
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > z !== ring[j][1] > z && x < ring[j][0] + ((ring[i][0] - ring[j][0]) * (z - ring[j][1])) / (ring[i][1] - ring[j][1])) inside = !inside;
      return inside;
    });
  const free = (x: number, z: number, r = 0.7) => !paths.blocked(x, z, r);
  const cells = new Map<string, Spot[]>();

  /** Friends around one point, each looking at the middle. */
  function ring(out: Spot[], id: string, x: number, z: number, angle: number, how: "stand" | "lawn", many: number, d: () => number) {
    const r = how === "stand" ? 0.42 + many * 0.11 : 0.72 + many * 0.09;
    for (let i = 0; i < many; i++) {
      const a = angle + ((i + (d() - 0.5) * 0.3) / many) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!free(px, pz, 0.4)) continue;
      const talks = d();
      const clip = how === "stand" ? (many === 1 ? "check" : talks < 0.4 ? "talk0" : talks < 0.7 ? "talk1" : talks < 0.85 ? "stand0" : talks < 0.95 ? "stand1" : "check") : talks < 0.45 ? "lawn0" : talks < 0.72 ? "lawn2" : "lawn1";
      // Facing the middle: forward at yaw 0 is -z.
      out.push({ id: `${id}.${i}`, x: px, z: pz, yaw: Math.atan2(Math.cos(a), Math.sin(a)) + (d() - 0.5) * 0.5, clip, seed: Math.floor(d() * 1e6), up: 0, bag: how === "stand", pack: how === "lawn" && d() < 0.6 });
    }
  }
  function fill(cx: number, cz: number) {
    const out: Spot[] = [], d = dice((cx + 700) * 2011 + (cz + 700) * 37);
    // A group on the grass, away from the walk.
    for (let tries = 0; tries < 3; tries++) {
      const x = (cx + d()) * CELL, z = (cz + d()) * CELL, chance = d();
      if (chance > 0.42 || !onLawn(x, z) || !free(x, z, 1.6) || paths.offWalk(x, z, 3.2) < 3.2) continue;
      const many = 1 + Math.floor(d() * 2.6);
      ring(out, `l${cx},${cz}`, x, z, d() * 6.28, "lawn", many, d);
      if (many === 1 && out.length) out[out.length - 1].clip = d() < 0.6 ? "lawn1" : "lawn2";
      break;
    }
    // A group standing just off a walk.
    const edges = paths.around((cx + 0.5) * CELL, (cz + 0.5) * CELL, 1);
    if (edges.length && d() < 0.5) {
      for (let tries = 0; tries < 6; tries++) {
        const e = paths.edges[edges[Math.floor(d() * edges.length)]], a = paths.nodes[e.a], b = paths.nodes[e.b], t = d(), side = d() < 0.5 ? -1 : 1, l = e.length || 1, off = 2.3;
        const x = a.x + (b.x - a.x) * t - ((b.z - a.z) / l) * off * side, z = a.z + (b.z - a.z) * t + ((b.x - a.x) / l) * off * side;
        if (Math.floor(x / CELL) !== cx || Math.floor(z / CELL) !== cz || !free(x, z, 1.1) || paths.offWalk(x, z, 1.9) < 1.9 || !onLawn(x, z)) continue;
        const n = d();
        ring(out, `s${cx},${cz}`, x, z, d() * 6.28, "stand", n < 0.2 ? 1 : n < 0.62 ? 2 : n < 0.88 ? 3 : 4, d);
        break;
      }
    }
    known.forEach(([x, z, angle], k) => { if (Math.floor(x / CELL) === cx && Math.floor(z / CELL) === cz) ring(out, `k${k}`, x, z, angle, k % 2 ? "stand" : "lawn", 2 + (k % 3 === 0 ? 1 : 0), d); });
    seats.forEach((s, k) => {
      if (Math.floor(s.x / CELL) !== cx || Math.floor(s.z / CELL) !== cz) return;
      const many = k % 3 === 0 ? 1 : 2, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
      for (let i = 0; i < many; i++) {
        const along = many === 1 ? 0.35 : (i - 0.5) * Math.min(1.1, s.length * 0.5);
        out.push({ id: `b${k}.${i}`, x: s.x + along * c, z: s.z - along * n, yaw: s.yaw, clip: many === 1 ? "sit2" : i ? "sit3" : k % 2 ? "sit0" : "sit1", seed: 400 + k * 10 + i, up: 0, bag: false, pack: false });
      }
    });
    return out;
  }
  return {
    /** Everyone who stays put within `r` metres, nearest cells first, up to `most`. Cells are worked out once. */
    near(x: number, z: number, r: number, most: number) {
      const out: Spot[] = [];
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
        for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
          const id = `${i},${j}`;
          let cell = cells.get(id);
          if (!cell) cells.set(id, (cell = fill(i, j)));
          for (const s of cell) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) out.push(s);
        }
      if (out.length > most) { out.sort((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 - (b.x - x) ** 2 - (b.z - z) ** 2); out.length = most; }
      return out;
    },
  };
}
