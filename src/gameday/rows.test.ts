import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, type Indoors } from "../motion.ts";
import { seats } from "../stadium/plan.ts";
import { createRows } from "./rows.ts";

test("whoever comes down among the fans walks out, and nobody walks into a row from the stairs", () => {
  const fans = [...seats()], indoors: Indoors = { within: () => true, owns: () => false, floorAt: () => undefined, push: () => false };
  const close = (p: { x: number; z: number }, y: number, far: number) => fans.filter((f) => Math.abs(f.y - y) < 1 && Math.abs(f.x - p.x) < far && Math.abs(f.z - p.z) < far).map(({ x, z }) => ({ x, z }));
  const walk = (from: { x: number; z: number }, y: number, [vx, vz]: number[], landed: boolean) => {
    const p = { ...from, y }, rows = createRows(), row = close(p, y, 6);
    for (let i = 0; i < 60; i++) {
      const near = row.filter((f) => Math.abs(f.x - p.x) < 1.6 && Math.abs(f.z - p.z) < 1.6);
      advance(p, { x: vx, z: vz }, { x: vx, z: vz }, 1 / 60, { rings: [], nearTrunks: rows(near, p, landed && !i), indoors });
    }
    return Math.hypot(p.x - from.x, p.z - from.z);
  };
  for (let i = 400; i < fans.length; i += Math.floor(fans.length / 30))
    for (const [dx, dz] of [[0, 0], [0.23, 0], [0.2, 0.4]]) {
      const { x, y, z } = fans[i], ways = [[2, 0], [-2, 0], [0, 2], [0, -2]].map((way) => walk({ x: x + dx, z: z + dz }, y, way, true));
      assert(Math.max(...ways) > 1, `held at ${x.toFixed(1)}, ${z.toFixed(1)}: ${ways.map((w) => w.toFixed(2))}`);
    }
  const pair = [{ x: 0, z: 0 }, { x: 0.5, z: 0 }], rows = createRows(), p = { x: 0.25, z: 2, y: 0 };
  for (let i = 0; i < 120; i++) advance(p, { x: 0, z: -2 }, { x: 0, z: -2 }, 1 / 60, { rings: [], nearTrunks: rows(pair, p, false), indoors });
  assert(p.z > 0.35, `walked into the row, to ${p.z.toFixed(2)}`);
});
