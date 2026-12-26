import { Color, Group, Mesh, type InstancedBufferGeometry, type Node } from "three/webgpu";
import { COLUMNS, column, figureGeometry, figureMaterial, numbers, poseTexture } from "./figure.ts";
import type { Look } from "./look.ts";
import { BONES, matrices, newPlaced, place, type Pose } from "./skeleton.ts";

// A group of people who share one table of places, clothes and poses.

const WIDE = BONES * 12;
const tint = new Color();
type Build = "m" | "f" | "you";

/** A library of loops, each worked out once. Every pose is one row. */
export function createClips(clips: Record<string, { frames: number; pose: (part: number) => Pose }>) {
  const total = Object.values(clips).reduce((n, c) => n + c.frames, 0);
  const map = poseTexture(total), data = map.image.data as Float32Array, placed = newPlaced();
  const start: Record<string, [from: number, frames: number]> = {};
  let row = 0;
  for (const [name, { frames, pose }] of Object.entries(clips)) {
    start[name] = [row, frames];
    for (let i = 0; i < frames; i++) matrices(place(pose(i / frames), placed), data, row++ * WIDE);
  }
  return { map, start };
}
export type Clips = ReturnType<typeof createClips>;

type CastOptions = { capacity: number; builds: Build[]; details: number[]; clips?: Clips; mask?: Node | null; shadowMask?: Node | null; /** Details from this one on skip last frame's pose. */ stillFrom?: number; shadowsTo?: number };

export function createCast({ capacity, builds, details, clips, mask = null, shadowMask = null, stillFrom = 2, shadowsTo = 9 }: CastOptions) {
  const table = numbers(COLUMNS, capacity), cells = table.image.data as Float32Array;
  // Without clips every person has two rows of their own: this frame's pose and the last one's.
  const poses = clips?.map ?? poseTexture(capacity * 2), live = clips ? null : (poses.image.data as Float32Array);
  const group = new Group();
  const materials = new Map<boolean, ReturnType<typeof figureMaterial>>();
  const at = (person: number, col: number) => (person * COLUMNS + col) * 4;
  const fresh = new Uint8Array(capacity).fill(1);
  const latest = new Uint8Array(capacity);
  const placed = newPlaced();
  const meshes = builds.map((build) =>
    details.map((detail) => {
      const still = detail >= stillFrom;
      let material = materials.get(still);
      if (!material) materials.set(still, (material = figureMaterial(table, poses, { still, mask, shadowMask })));
      const mesh = new Mesh(figureGeometry(build, detail, capacity), material);
      mesh.name = `people-${build}-${detail}`;
      mesh.frustumCulled = false;
      mesh.castShadow = detail <= shadowsTo;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    }),
  );

  const paint = (person: number, col: number, hex: number, w: number) => {
    tint.setHex(hex);
    cells.set([tint.r, tint.g, tint.b, w], at(person, col));
  };
  return {
    group,
    meshes,
    capacity,
    dress(person: number, look: Look) {
      const o = at(person, column.build);
      cells[o + 2] = look.full;
      cells[o + 3] = look.wears;
      cells[at(person, column.pose) + 3] = look.tall;
      paint(person, column.skin, look.skin, look.brow);
      paint(person, column.hair, look.hair, 0);
      paint(person, column.top, look.top, look.pattern);
      paint(person, column.trim, look.trim, 0);
      paint(person, column.bottom, look.bottom, look.denim);
      paint(person, column.shoe, look.shoe, 0);
      paint(person, column.bag, look.bag, 0);
    },
    /** Call once a frame for everyone who will be drawn. `slope` is the ground's rise to the figure's right and behind it. */
    stand(person: number, x: number, y: number, z: number, yaw: number, slopeX = 0, slopeZ = 0) {
      const o = at(person, column.place), old = at(person, column.oldPlace);
      const jump = fresh[person] || Math.hypot(cells[o] - x, cells[o + 2] - z) > 1.5;
      if (!jump) cells.copyWithin(old, o, o + 4);
      cells.set([x, y, z, yaw], o);
      if (jump) cells.set([x, y, z, yaw], old);
      cells[at(person, column.build)] = slopeX;
      cells[at(person, column.build) + 1] = slopeZ;
      fresh[person] = 0;
    },
    /** Play a clip at `part` of the way through, 0 to 1. */
    play(person: number, name: string, part: number) {
      const [from, frames] = clips!.start[name], f = (part - Math.floor(part)) * frames, i = Math.floor(f) % frames;
      const o = at(person, column.pose), old = at(person, column.oldPose);
      const first = cells[o + 1] === 0 && cells[o] === 0;
      if (!first) cells.copyWithin(old, o, o + 3);
      cells[o] = from + i;
      cells[o + 1] = from + ((i + 1) % frames);
      cells[o + 2] = f - Math.floor(f);
      if (first) cells.copyWithin(old, o, o + 3);
    },
    /** Between a moment of one clip and a moment of another, for starting and stopping. `t` 0 is all `a`. */
    cross(person: number, a: string, partA: number, b: string, partB: number, t: number) {
      const row = (name: string, part: number) => { const [from, frames] = clips!.start[name]; return from + (Math.round((part - Math.floor(part)) * frames) % frames); };
      const o = at(person, column.pose), old = at(person, column.oldPose);
      cells.copyWithin(old, o, o + 3);
      cells[o] = row(a, partA); cells[o + 1] = row(b, partB); cells[o + 2] = t;
    },
    /** Give one person a pose of their own. Only for a cast made without clips. */
    pose(person: number, pose: Pose, sudden = false) {
      const now = person * 2 + (latest[person] ^= 1), before = person * 2 + (latest[person] ^ 1);
      matrices(place(pose, placed), live!, now * WIDE);
      const o = at(person, column.pose), old = at(person, column.oldPose);
      cells[o] = cells[o + 1] = now;
      cells[old] = cells[old + 1] = sudden || cells[old + 3] === 0 ? now : before;
      cells[old + 3] = 1;
      poses.needsUpdate = true;
    },
    /**
     * Who is drawn, by build and detail, both as places in the lists given at the start. `unseen` are people outside the view
     * whose shadow falls into it.
     */
    show(lists: number[][][], unseen?: number[][][]) {
      for (const [b, row] of meshes.entries())
        for (const [d, mesh] of row.entries()) {
          const list = lists[b]?.[d] ?? [], more = unseen?.[b]?.[d] ?? [], person = mesh.geometry.getAttribute("person"), geometry = mesh.geometry as InstancedBufferGeometry;
          person.array.set(list);
          person.array.set(more, list.length);
          const all = list.length + more.length;
          person.needsUpdate = all > 0;
          geometry.instanceCount = list.length;
          mesh.visible = all > 0;
          mesh.onBeforeShadow = () => { geometry.instanceCount = all; };
          mesh.onAfterShadow = () => { geometry.instanceCount = list.length; };
        }
      table.needsUpdate = true;
    },
    touch: () => { table.needsUpdate = true; },
  };
}
export type Cast = ReturnType<typeof createCast>;
