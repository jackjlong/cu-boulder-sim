import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, type Object3D } from "three";
import { hollowed } from "../hollow.ts";
import type { Space } from "../interior.ts";
import { ANTE, ARCADE, BAYS, C, CLIFF, CLIMB, COVE, CROSS, DOOR, EAST, F, GLASS, GYM, HALL, L1, LOUNGE, LOWER, POOLSIDE, SPINE, STRIP, TOP, WAY } from "./plan.ts";

// Opens the outside model where the rooms and their windows are. Halls from src/kit/ cannot use `shell` and `hollow` of the
// Interior: all finishes of a hall share one set of corners, each with its own part of the index, and the close version is made
// when the walker comes near and thrown away far off. So the close version is cut here, each time it is made. The far version
// takes over at 95 to 125 m and stays whole.

export const HALLS = ["student-recreation-center", "student-recreation-center-halls"];
const e = 0.01;
/** One window: from just inside the room to just behind the outer face, a little smaller than its opening. */
const pane = (axis: "x" | "z", inner: number, outer: number, middle: number, wide: number, low: number, high: number): Space => {
  const way = Math.sign(outer - inner);
  const [a, b] = [inner - way * 0.06, outer - way * 0.02].sort((p, q) => p - q);
  const [c, d] = [middle - wide / 2 + e, middle + wide / 2 - e];
  return axis === "x" ? [a, b, low + e, high - e, c, d] : [c, d, low + e, high - e, a, b];
};
const slices = 14;
export const spaces: readonly Space[] = [
  // Rooms.
  [104.2, 109.2, F - 0.05, C, -101.7, -98.215],
  [STRIP.w, EAST, F - 0.05, C, STRIP.n - 0.8, STRIP.s + 0.05],
  [110.7, EAST, F - 0.05, C, STRIP.s, -99],
  [HALL.w, HALL.e + 0.05, F - 0.75, C, HALL.n, HALL.s + 0.02],
  [99, HALL.e + 0.05, C - 0.1, TOP, -133, -107.35],
  [LOWER.w, LOWER.e, L1 - 0.05, F, LOWER.n, LOWER.s],
  [SPINE.w - 0.05, SPINE.e + 0.05, F - 0.05, SPINE.top, SPINE.n - 0.05, SPINE.s + 0.05],
  [LOUNGE.w, LOUNGE.e, F - 0.05, LOUNGE.top, LOUNGE.n - 0.05, LOUNGE.s + 0.05],
  [113.25, LOUNGE.e, LOUNGE.top - 0.05, ANTE.top, LOUNGE.n, -180.2],
  [ANTE.e, CROSS.e, F - 0.05, CROSS.top, CROSS.n, CROSS.s],
  [LOUNGE.e - COVE.depth - 0.05, LOUNGE.e, LOUNGE.top - 0.05, ANTE.top, COVE.mid - COVE.radius - 0.05, COVE.mid + COVE.radius + 0.05],
  [CLIMB.w, CLIMB.e, L1 - 0.05, CLIMB.top, CLIMB.n, CLIMB.s],
  // The gym up to its eaves, its middle up to the flat roof, and the room and openings between it and the lounge.
  [GYM.w - 0.05, GYM.e + 0.05, F - 0.05, 3.1, GYM.n - 0.05, GYM.s + 0.05],
  [125.4, 182.6, 3, GYM.top + 0.05, -212.4, GYM.s + 0.05],
  [LOUNGE.e - 0.05, ANTE.e + 0.05, F - 0.05, ANTE.top + 0.05, ANTE.n - 0.05, ANTE.s + 0.05],
  [WAY.gym[0] - 0.05, WAY.gym[1] + 0.05, F - 0.05, WAY.gym[3] + 0.05, GYM.s - 0.05, ANTE.n + 0.05],
  // The gym's glass. The photo has it from floor to header, so whole bays go, with the model's guessed windows in them.
  ...GLASS.x.map((x): Space => [x - GLASS.half, x + GLASS.half, F + 0.08, GLASS.cut, GYM.outer.n - 0.12, GYM.n]),
  // The doorway, under the arch of the stone portal.
  ...Array.from({ length: slices }, (_, i): Space => {
    const at = (k: number) => -DOOR.half + (2 * DOOR.half * k) / slices;
    const low = Math.min(...[i, i + 1].map((k) => DOOR.spring + (DOOR.top - DOOR.spring) * (1 - (at(k) / DOOR.half) ** 2)));
    return [DOOR.x + at(i), DOOR.x + at(i + 1), F - 0.02, F + low, -98.22, -98.1];
  }),
  // Windows, as in lobby.ts and climb.ts.
  ...ARCADE.map((x) => pane("z", STRIP.s, -101.02, x, 1.95, F + 0.35, F + 2.7)),
  pane("x", STRIP.w, 87.05, -104.1, 2.4, F + 0.5, F + 2.8),
  pane("z", -99, -98.19, 112.35, 2.15, F + 0.35, F + 2.85),
  ...[-101.19, -104.39].map((z) => pane("x", EAST, 114, z, 1.4, F + 0.4, F + 2.9)),
  ...BAYS.map((z) => pane("x", HALL.e, 116.1, z, 2.6, -3.6, -1.2)),
  ...BAYS.slice(0, 6).map((z) => pane("x", HALL.e, 116.1, z, 2.6, 1, 3.2)),
  ...POOLSIDE.map((z) => pane("x", HALL.w, 87.2, z, 1.9, -3.95, -1.45)),
  ...CLIFF.slice(1).flatMap((z) => [pane("x", CLIMB.w, 110.9, z, 2.9, -4, -1.6), pane("x", CLIMB.w, 110.9, z, 2.9, 0.4, 2.8)]),
  pane("z", CLIMB.n, -214.6, 118.1, 2.9, -3, -0.7),
];

/** Split what one mesh draws: the triangles clear of the rooms, still on the shared corners, and the cut remains of the others. */
export function split(source: BufferGeometry, matrix: Matrix4, boxes: readonly Space[] = spaces) {
  const { position } = source.attributes, index = source.index!;
  const { start } = source.drawRange, end = Math.min(index.count, start + source.drawRange.count);
  const { elements: m } = matrix;
  const world = (i: number, k: number) => m[k] * position.getX(i) + m[4 + k] * position.getY(i) + m[8 + k] * position.getZ(i) + m[12 + k];
  const clear: number[] = [], met: number[] = [];
  for (let i = start; i < end; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const span = [0, 1, 2].map((k) => {
      const [a, b, c] = corners.map((v) => world(v, k));
      return [Math.min(a, b, c), Math.max(a, b, c)];
    });
    const hit = boxes.some((box) => span.every(([low, high], k) => low < box[k * 2 + 1] && high > box[k * 2]));
    (hit ? met : clear).push(...corners);
  }
  if (!met.length) return undefined;
  const share = (list: number[]) => {
    const geometry = new BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute);
    geometry.setIndex(new BufferAttribute(new Uint32Array(list), 1));
    geometry.boundingBox = source.boundingBox;
    geometry.boundingSphere = source.boundingSphere;
    return geometry;
  };
  const rest = hollowed(share(met), matrix, boxes);
  rest?.computeBoundingBox();
  rest?.computeBoundingSphere();
  return { clear: share(clear), rest };
}

/** The parts of a kit hall that matter here. */
type Hall = Object3D & { near?: { group: Group; seen: Mesh[]; shade: Mesh }; ready?: () => unknown };

/** Call before each frame while the rooms are drawn. It works once for every close version, and then only keeps materials in step. */
export function createOpener(scene: () => Object3D | null) {
  const done = new WeakSet<Group>();
  let halls: Hall[] = [];
  let pairs: { from: Mesh; to?: Mesh; whole: BufferGeometry }[] = [];
  return () => {
    if (halls.length < HALLS.length) halls = HALLS.map((name) => scene()?.getObjectByName(name) as Hall | undefined).filter((hall) => !!hall);
    for (const hall of halls) {
      const near = hall.near;
      if (!near || done.has(near.group)) continue;
      done.add(near.group);
      hall.updateMatrixWorld(true);
      for (const mesh of [...near.seen, near.shade]) {
        const parts = split(mesh.geometry, mesh.matrixWorld);
        if (!parts) continue;
        const pair: (typeof pairs)[number] = { from: mesh, whole: mesh.geometry };
        pairs.push(pair);
        mesh.geometry = parts.clear;
        if (!parts.rest?.attributes.position.count) continue;
        const twin = new Mesh(parts.rest, mesh.material);
        twin.name = mesh.name + "-cut";
        twin.castShadow = mesh.castShadow;
        twin.receiveShadow = mesh.receiveShadow;
        twin.renderOrder = mesh.renderOrder;
        twin.layers.mask = mesh.layers.mask;
        mesh.add(twin);
        twin.updateMatrixWorld(true);
        pair.to = twin;
      }
      // Free versions that were thrown away. The whole geometry shares its corners with meshes still in use, so not before.
      pairs = pairs.filter(({ from, to, whole }) => {
        if (halls.some((h) => h.near && from.parent === h.near.group)) return true;
        whole.dispose();
        to?.geometry.dispose();
        return false;
      });
    }
    // A hall swaps its materials while it changes to the far version.
    for (const { from, to } of pairs) {
      if (!to) continue;
      to.material = from.material;
      to.renderOrder = from.renderOrder;
    }
  };
}
