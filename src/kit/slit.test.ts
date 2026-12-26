import assert from "node:assert/strict";
import test from "node:test";
import { drawHall, type HallPlan, type Mass } from "./hall.ts";
import { Sink } from "./mesh.ts";
import { box, type Pt } from "./plan.ts";
import { flat } from "./roof.ts";

// Two masses whose walls are nearly in line must close up. A level ray from outside has to meet the front of a face
// first. If it meets the back of one, or nothing, there is a slit.

type Ray = readonly [x: number, y: number, z: number, dx: number, dz: number];

function slits(plan: HallPlan, rays: readonly Ray[], far: boolean) {
  const { sink } = drawHall(plan, new Sink(far), () => 0);
  const p = sink.position.list, open: Ray[] = [];
  for (const ray of rays) {
    const [x, y, z, dx, dz] = ray;
    let first = Infinity, front = false;
    for (const { index } of sink.batches.values())
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => index.list[i + k] * 3);
        const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2], fx = p[c] - p[a], fy = p[c + 1] - p[a + 1], fz = p[c + 2] - p[a + 2];
        const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, turn = nx * dx + nz * dz;
        if (Math.abs(turn) < 1e-12) continue;
        const t = (nx * (p[a] - x) + ny * (p[a + 1] - y) + nz * (p[a + 2] - z)) / turn;
        if (t < 0 || t >= first) continue;
        const qx = x + dx * t - p[a], qy = y - p[a + 1], qz = z + dz * t - p[a + 2], size = nx * nx + ny * ny + nz * nz;
        const u = ((qy * fz - qz * fy) * nx + (qz * fx - qx * fz) * ny + (qx * fy - qy * fx) * nz) / size;
        const v = ((ey * qz - ez * qy) * nx + (ez * qx - ex * qz) * ny + (ex * qy - ey * qx) * nz) / size;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        first = t;
        front = turn < 0;
      }
    if (!front) open.push(ray);
  }
  return open;
}

const gaps = [0, 0.001, 0.002, 0.003, 0.004, 0.01, 0.019, 0.02, 0.021, 0.04, 0.06, 0.1];
const swap = (ring: readonly Pt[]): Pt[] => ring.map(([x, z]): Pt => [z, x]);

for (const far of [false, true])
  test(`walls a few millimetres apart leave no slit, ${far ? "far" : "near"}`, () => {
    for (const gap of gaps)
      for (const sign of [1, -1])
        for (const turned of [false, true])
          for (const order of [false, true]) {
            const east = 5 + gap * sign;
            const outlines = [box(0, 5, 0, 10), box(3, east, 9.9, 12)];
            // The second is lower, so a part of the wall runs on above it.
            const masses = outlines.map((ring, i): Mass => ({ outline: turned ? swap(ring) : ring, roof: flat({ y: 4 - i * 0.5, parapet: 0.2 }) }));
            if (order) masses.reverse();
            const rays: Ray[] = [];
            for (let z = 9.5; z < 10.4; z += 0.0101)
              for (const y of [0.31, 2.03, 3.4])
                for (const lean of [-1.5, 0, 1.5]) {
                  const ray = [5.5, y, z + lean * 0.5, -1, -lean] as const;
                  rays.push(turned ? [ray[2], y, ray[0], ray[4], ray[3]] : ray);
                }
            assert.deepEqual(slits({ name: "Two walls", floor: 0, masses }, rays, far).slice(0, 3), [], `gap ${gap * sign}, turned ${turned}, swapped ${order}`);
          }
  });
