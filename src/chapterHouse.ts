import { Group, Vector3 } from "three";
import { chapterHouse, ivyPatches } from "./halls/chapterHouse.ts";
import { hedge, yardTrees } from "./halls/parts/houseYard.ts";
import { leafSprays } from "./hedge.ts";
import type { Frame } from "./kit/index.ts";
import type { Elevation, Props, Site } from "./site.ts";

// The party house on University Hill with its yard: the building is halls/chapterHouse.ts, the things in the yard are
// halls/parts/houseYard.ts, the ground is scripts/ground/hill.ts, and the name is hill/chapter.ts.

export { houseArrival, westLawn } from "./halls/parts/houseYard.ts";

/** Leaves of the hedge along the fence and of the creeper on the walls. */
function leaves(ground: Elevation): Props {
  const group = new Group(), hedged = leafSprays(4177, [0.24, 0.12]), climbing = leafSprays(9319, [0.26, 0.14]);
  group.name = "party-house-leaves";
  type Side = "front" | "back" | "top";
  const cover = ({ random, spray }: typeof hedged, f: Frame, [u0, u1]: readonly number[], [v0, v1]: readonly number[], [w0, w1]: readonly number[], side: Side, thick: number) => {
    const out = side === "top" ? new Vector3(0, 1, 0) : new Vector3(...f.out).multiplyScalar(side === "front" ? 1 : -1);
    const area = (u1 - u0) * (side === "top" ? w1 - w0 : v1 - v0), some = area * thick;
    for (let i = Math.floor(some) + (random() < some % 1 ? 1 : 0); i > 0; i--) {
      const u = u0 + random() * (u1 - u0), v = side === "top" ? v1 : v0 + random() * (v1 - v0), w = side === "top" ? w0 + random() * (w1 - w0) : side === "front" ? w1 : w0;
      spray(new Vector3(...f.at(u, v, w)).addScaledVector(out, random() * 0.07 - 0.08), out);
    }
  };
  for (const { f, u, v, w, ends } of hedge(ground)) {
    for (const side of ["front", "back", "top"] as const) cover(hedged, f, u, v, w, side, 62);
    ends.forEach((open, i) => {
      if (!open) return;
      const out = new Vector3(...f.right).multiplyScalar(i ? 1 : -1);
      for (let k = 0; k < (v[1] - v[0]) * (w[1] - w[0]) * 75; k++) hedged.spray(new Vector3(...f.at(u[i], v[0] + hedged.random() * (v[1] - v[0]), w[0] + hedged.random() * (w[1] - w[0]))).addScaledVector(out, -0.05), out);
    });
  }
  for (const [f, u0, u1, v0, v1, out] of ivyPatches) {
    cover(climbing, f, [u0, u1], [v0, v1], [0, out + 0.05], "front", 58);
    // Deep growth, as round a pier, shows its sides too.
    if (out > 0.2) for (const s of [-1, 1]) {
      const side = f.at(s < 0 ? u0 : u1, 0, 0), across = new Vector3(...f.right).multiplyScalar(s);
      for (let i = 0; i < (v1 - v0) * 0.7 * 58; i++) climbing.spray(new Vector3(side[0], f.at(0, v0 + climbing.random() * (v1 - v0))[1], side[2]).addScaledVector(new Vector3(...f.out), out - climbing.random() * 0.8), across);
    }
  }
  group.add(hedged.mesh(), climbing.mesh());
  return { group, cull: "whole" };
}

export const chapterHouseSite: Site = { ...chapterHouse, trees: yardTrees, props: leaves };
