import type { Kit } from "./kit.ts";
import { centre, chords, fieldWall, midfield, pitch, southWalk, spotAt, turfAt, type P2, type P3 } from "./plan.ts";

const on = ([x, z]: P2, up = 0): P3 => [x, turfAt(x) + up, z];

/** Distance from the turning centre to the two straight edges where the black bank starts. */
export const bankFoot = (degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return 24.7 / (Math.cos(a) + 0.262 * Math.abs(Math.sin(a)));
};
export const bankY = (degrees: number, r: number) => {
  const foot = bankFoot(degrees);
  const [x] = spotAt(degrees, foot);
  return turfAt(x) + 0.015 + 0.265 * Math.max(0, r - foot);
};
/** Where the edge runs into the wall. */
export const bankEnd = 58.5;

export function turfMesh(kit: Kit) {
  // The straights, in strips across the crown.
  const xs = [-fieldWall.s, -26, -18, -9, 0, 9, 18, 26, fieldWall.s].map((d) => centre.x + d);
  const zs = [-149.6, -135, -120, -105, -90, -75, -60, -45];
  for (let j = 1; j < zs.length; j++)
    for (let i = 1; i < xs.length; i++)
      kit.quad("turf", on([xs[i - 1], zs[j]]), on([xs[i], zs[j]]), on([xs[i], zs[j - 1]]), on([xs[i - 1], zs[j - 1]]));
  // The south end, out to the wall, and further into the two corners with the stairs.
  const us = chords(-90, 90, 4.5);
  const rings = [0, 9, 18, 26, 30.4, 34.4];
  for (let i = 1; i < us.length; i++)
    for (let k = 1; k < rings.length; k++) {
      const [a, b] = [us[i - 1], us[i]];
      kit.quad("turf", on(spotAt(a, rings[k])), on(spotAt(b, rings[k])), on(spotAt(b, rings[k - 1])), on(spotAt(a, rings[k - 1])));
    }
  for (const [a, b] of [[-90, -84.7], [-84.7, -southWalk.half], [southWalk.half, 84.7], [84.7, 90]])
    kit.quad("turf", on(spotAt(a, 37.4)), on(spotAt(b, 37.4)), on(spotAt(b, 34.4)), on(spotAt(a, 34.4)));
  // The bank climbs from its edge to the wall below the south rows.
  const bankUs = [...Array(41).keys()].map((i) => -bankEnd + (i * 2 * bankEnd) / 40);
  for (let i = 1; i < bankUs.length; i++) {
    const [a, b] = [bankUs[i - 1], bankUs[i]];
    const at = (u: number, r: number): P3 => {
      const [x, z] = spotAt(u, r);
      return [x, bankY(u, r), z];
    };
    const [f, h, w] = [bankFoot(a), bankFoot(b), southWalk.wall + 0.02];
    kit.quad("bank", at(a, w), at(b, w), at(b, h), at(a, f));
    // Pale kerb along the edge.
    const lip = (u: number, r: number, up: number): P3 => {
      const [x, z] = spotAt(u, r);
      return [x, turfAt(x) + up, z];
    };
    kit.quad("precast", lip(a, f, 0.05), lip(b, h, 0.05), lip(b, h - 0.12, 0.05), lip(a, f - 0.12, 0.05));
    kit.quad("precast", lip(a, f - 0.12, 0.05), lip(b, h - 0.12, 0.05), lip(b, h - 0.12, -0.02), lip(a, f - 0.12, -0.02));
  }
}

/** Goal posts, nets, benches and the things that stand along the sideline on a game day. */
export function furniture(kit: Kit) {
  const mid = midfield.x;
  for (const [z, away] of [[pitch.north, -1], [pitch.south, 1]] as const) {
    const y = turfAt(mid);
    const base = z + away * 1.98;
    // One bent post with a pad round its foot, a bar at 3.05 m and uprights 5.64 m apart.
    kit.bar("black", [mid, y, base], [mid, y + 1.9, base], 0.56, 0.56, 10);
    kit.bar("white", [mid, y + 1.9, base], [mid, y + 2.35, base], 0.17, 0.17, 10);
    const bend: P3[] = [...Array(7).keys()].map((i) => {
      const t = (i / 6) * (Math.PI / 2);
      return [mid, y + 2.35 + 0.7 * Math.sin(t), base - away * 0.7 * (1 - Math.cos(t))];
    });
    bend.push([mid, y + 3.05, z]);
    for (let i = 1; i < bend.length; i++) kit.bar("white", bend[i - 1], bend[i], 0.17, 0.17, 10, false);
    kit.bar("white", [mid - 2.87, y + 3.05, z], [mid + 2.87, y + 3.05, z], 0.16, 0.16, 10);
    for (const s of [-2.87, 2.87]) {
      kit.bar("white", [mid + s, y + 3, z], [mid + s, y + 13.75, z], 0.1, 0.1, 8);
      kit.sheet("ribbon", [mid + s, y + 13.72, z], [mid + s + 0.5, y + 13.6, z + 0.05], [mid + s + 0.5, y + 13.68, z + 0.05], [mid + s, y + 13.8, z]);
    }
    for (const x of [pitch.west, pitch.east]) for (const line of [z, z - away * 9.14]) kit.box("orange", x, line, turfAt(x), turfAt(x) + 0.46, 0.1, 0.1, 0, "b");
  }
  // Two tall poles hold the ball net behind the south goal. They stand on the black bank at the foot of the wall, placed
  // from the 2025 aerial and an end zone photograph. The net itself is raised only for kicks.
  for (const x of [329.15, 343.4]) {
    const [dx, dz] = [x - centre.x, -11.5 - centre.z];
    const y = bankY((Math.atan2(dx, dz) * 180) / Math.PI, Math.hypot(dx, dz));
    kit.bar("black", [x, y - 0.1, -11.5], [x, -3.3, -11.5], 0.14, 0.14, 8);
  }
  // Team benches between the thirty-five yard lines, one row for each team, with a table at each end.
  for (const side of [-1, 1]) {
    const x = centre.x + side * 28.4;
    const y = turfAt(x);
    for (let i = 0; i < 8; i++) {
      const z = midfield.z + (i - 3.5) * 3.5;
      kit.box("silver", x, z, y + 0.42, y + 0.47, 0.36, 3.2);
      kit.box("silver", x + side * 0.24, z, y + 0.68, y + 0.9, 0.05, 3.2);
      for (const s of [-1.2, 0, 1.2]) {
        kit.box("steel", x, z + s, y, y + 0.42, 0.34, 0.05);
        kit.box("steel", x + side * 0.22, z + s, y, y + 0.9, 0.05, 0.05);
      }
    }
    for (const s of [-1, 1]) {
      const z = midfield.z + s * 16;
      kit.box("black", x, z, y + 0.7, y + 0.76, 0.75, 2.2);
      for (const [a, b] of [[-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1]]) kit.box("steel", x + a, z + b, y, y + 0.7, 0.05, 0.05);
      for (const k of [-0.6, 0, 0.6]) kit.bar("orange", [x, y + 0.76, z + k], [x, y + 1.28, z + k], 0.34, 0.34, 10);
    }
  }
}

/** The two paved ramps beside Dal Ward, from the streets on the north side down to the field. */
export const ramps = {
  west: {
    rows: [
      { z: -148.2, x0: 299.4, x1: 312.9, y: -20.2 }, { z: -150.5, x0: 299.2, x1: 312.9, y: -20.12 },
      { z: -155, x0: 299.6, x1: 312.9, y: -19.43 }, { z: -166, x0: 301, x1: 312.9, y: -18.68 },
      { z: -171.4, x0: 298.6, x1: 308.9, y: -18.1 }, { z: -180, x0: 297, x1: 308.7, y: -17 },
      { z: -180.4, x0: 297, x1: 303.2, y: -16.9 }, { z: -186, x0: 296.6, x1: 303.2, y: -16 },
      { z: -195, x0: 296.2, x1: 303.2, y: -14.95 }, { z: -201.5, x0: 296, x1: 303.2, y: -14.25 },
    ],
  },
  east: {
    rows: [
      { z: -148.2, x0: 359.9, x1: 369.8, y: -20.2 }, { z: -150, x0: 359.9, x1: 370, y: -20.1 },
      { z: -160, x0: 359.9, x1: 372.5, y: -19.1 }, { z: -168.4, x0: 359.9, x1: 374.6, y: -18.6 },
      { z: -171.4, x0: 364, x1: 375.6, y: -18.45 }, { z: -180, x0: 364.2, x1: 378.6, y: -18.1 },
      { z: -180.4, x0: 369.8, x1: 378.7, y: -18.08 }, { z: -186, x0: 369.8, x1: 380.4, y: -17.9 },
      { z: -196, x0: 369.8, x1: 381.5, y: -17.2 }, { z: -202, x0: 369.8, x1: 381.5, y: -16.95 },
    ],
  },
} as const;

export function rampMesh(kit: Kit) {
  for (const { rows } of [ramps.west, ramps.east])
    for (let i = 1; i < rows.length; i++) {
      const [p, q] = [rows[i - 1], rows[i]];
      const n = 3;
      for (let k = 0; k < n; k++) {
        const x = (r: typeof p, t: number) => r.x0 + ((r.x1 - r.x0) * t) / n;
        kit.quad("paving", [x(p, k), p.y, p.z], [x(p, k + 1), p.y, p.z], [x(q, k + 1), q.y, q.z], [x(q, k), q.y, q.z]);
      }
    }
  // The field carpet ends at a drain in front of the paving.
  kit.box("black", centre.x, -148.1, -20.4, -20.22, 73, 0.3, 0, "b");
}
