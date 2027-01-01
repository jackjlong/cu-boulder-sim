import { Box3, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Space } from "./interior.ts";

type Corner = number[];

/** Keep the parts of a flat polygon that lie outside a box. Each corner starts with x, y, z. */
function outside(polygon: Corner[], [x0, x1, y0, y1, z0, z1]: Space) {
  const kept: Corner[][] = [];
  let inner = polygon;
  for (const [axis, edge, sign] of [
    [0, x0, -1],
    [0, x1, 1],
    [1, y0, -1],
    [1, y1, 1],
    [2, z0, -1],
    [2, z1, 1],
  ] as const) {
    const out: Corner[] = [];
    const rest: Corner[] = [];
    for (let i = 0; i < inner.length; i++) {
      const a = inner[i];
      const b = inner[(i + 1) % inner.length];
      const da = (a[axis] - edge) * sign;
      const db = (b[axis] - edge) * sign;
      (da > 0 ? out : rest).push(a);
      if (da > 0 !== db > 0) {
        const t = da / (da - db);
        const cut = a.map((v, k) => v + (b[k] - v) * t);
        out.push(cut);
        rest.push(cut);
      }
    }
    if (out.length > 2) kept.push(out);
    inner = rest;
    if (inner.length < 3) return kept;
  }
  return kept;
}

/** Cut boxes out of a drawn mesh. Returns undefined if none of it was touched. */
export function hollowed(source: BufferGeometry, matrix: Matrix4, spaces: readonly Space[]) {
  const flat = source.index ? source.toNonIndexed() : source;
  const names = Object.keys(flat.attributes).filter((name) => name !== "position");
  const position = flat.attributes.position;
  const p = new Vector3();
  const world = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) p.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(world, i * 3);
  const back = matrix.clone().invert();
  const result: Record<string, number[]> = { position: [] };
  for (const name of names) result[name] = [];
  const sizes = names.map((name) => flat.attributes[name].itemSize);
  const spare: number[] = [];
  let touched = false;
  const read = (i: number): Corner => {
    const corner = [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]];
    // As stored: kit halls keep their colors as whole bytes, and as fractions these would all turn black.
    names.forEach((name, n) => {
      for (let k = 0; k < sizes[n]; k++) corner.push(flat.attributes[name].array[i * sizes[n] + k]);
    });
    return corner;
  };
  const write = (corner: Corner) => {
    p.fromArray(corner).applyMatrix4(back).toArray(spare);
    result.position.push(spare[0], spare[1], spare[2]);
    let at = 3;
    names.forEach((name, n) => {
      for (let k = 0; k < sizes[n]; k++) result[name].push(corner[at++]);
    });
  };
  for (let i = 0; i < position.count; i += 3) {
    const low = [0, 1, 2].map((k) => Math.min(world[i * 3 + k], world[i * 3 + 3 + k], world[i * 3 + 6 + k]));
    const high = [0, 1, 2].map((k) => Math.max(world[i * 3 + k], world[i * 3 + 3 + k], world[i * 3 + 6 + k]));
    let pieces: Corner[][] = [[read(i), read(i + 1), read(i + 2)]];
    let cut = false;
    for (const space of spaces) {
      if ([0, 1, 2].some((k) => low[k] >= space[k * 2 + 1] || high[k] <= space[k * 2])) continue;
      cut = true;
      pieces = pieces.flatMap((piece) => outside(piece, space));
      if (!pieces.length) break;
    }
    touched ||= cut;
    for (const piece of pieces)
      for (let k = 2; k < piece.length; k++) {
        write(piece[0]);
        write(piece[k - 1]);
        write(piece[k]);
      }
  }
  if (!touched) return undefined;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(result.position), 3));
  names.forEach((name, n) => {
    const { array, normalized } = flat.attributes[name] as BufferAttribute;
    const Kind = array.constructor as new (from: number[]) => typeof array;
    geometry.setAttribute(name, new BufferAttribute(new Kind(result[name]), sizes[n], normalized));
  });
  return geometry;
}

const touches = (box: Box3, spaces: readonly Space[]) =>
  spaces.some(
    (s) =>
      box.min.x < s[1] && box.max.x > s[0] && box.min.y < s[3] && box.max.y > s[2] && box.min.z < s[5] && box.max.z > s[4],
  );

/** Empty the space inside a drawn building, so that its walls and floors do not cross the rooms. It works on any
 * model: whatever crosses the space is cut at its edge. It returns a switch between the closed building, for a distant
 * view, and the hollow one. */
export function* hollow(group: Object3D, spaces: readonly Space[]): Generator<void, (open: boolean) => void> {
  group.updateMatrixWorld(true);
  const swaps: { mesh: Mesh; whole: BufferGeometry; cut: BufferGeometry }[] = [];
  const hidden: { mesh: Mesh; mask: number }[] = [];
  const standIn = new Group();
  standIn.name = group.name + "-hollow";
  standIn.visible = false;
  const meshes: Mesh[] = [];
  group.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object);
  });
  const toGroup = group.matrixWorld.clone().invert();
  const box = new Box3();
  for (const mesh of meshes) {
    const { geometry } = mesh;
    geometry.computeBoundingBox();
    if (!(mesh instanceof InstancedMesh)) {
      if (!touches(box.copy(geometry.boundingBox!).applyMatrix4(mesh.matrixWorld), spaces)) continue;
      const cut = hollowed(geometry, mesh.matrixWorld, spaces);
      if (cut) swaps.push({ mesh, whole: geometry, cut });
      yield;
      continue;
    }
    // The campus keeps its own copy of these transforms to skip hidden ones, so draw a stand-in instead of editing them.
    const all = mesh.instanceMatrix.count;
    const kept: number[] = [];
    const cuts = new Map<string, BufferGeometry[]>();
    const own = new Matrix4();
    const place = new Matrix4();
    const tint = new Color();
    let found = false;
    for (let i = 0; i < all; i++) {
      mesh.getMatrixAt(i, own);
      place.multiplyMatrices(mesh.matrixWorld, own);
      if (!touches(box.copy(geometry.boundingBox!).applyMatrix4(place), spaces)) {
        kept.push(i);
        continue;
      }
      found = true;
      const cut = hollowed(geometry, place, spaces) ?? geometry.clone().toNonIndexed();
      if (!cut.attributes.position.count) continue;
      cut.applyMatrix4(place.premultiply(toGroup));
      if (mesh.instanceColor) mesh.getColorAt(i, tint);
      const key = tint.getHexString();
      cuts.set(key, [...(cuts.get(key) ?? []), cut]);
    }
    if (!found) continue;
    const copy = (shape: BufferGeometry, count: number) => {
      const twin = new InstancedMesh(shape, mesh.material, count);
      twin.castShadow = mesh.castShadow;
      twin.receiveShadow = mesh.receiveShadow;
      twin.renderOrder = mesh.renderOrder;
      standIn.add(twin);
      return twin;
    };
    if (kept.length) {
      const rest = copy(geometry, kept.length);
      kept.forEach((from, to) => {
        mesh.getMatrixAt(from, own);
        rest.setMatrixAt(to, own.premultiply(mesh.matrixWorld).premultiply(toGroup));
        if (mesh.instanceColor) {
          mesh.getColorAt(from, tint);
          rest.setColorAt(to, tint);
        }
      });
    }
    for (const [key, pieces] of cuts) {
      const piece = copy(mergeGeometries(pieces), 1);
      piece.setMatrixAt(0, own.identity());
      if (mesh.instanceColor) piece.setColorAt(0, tint.set("#" + key));
    }
    hidden.push({ mesh, mask: mesh.layers.mask });
    yield;
  }
  group.add(standIn);
  return (open) => {
    for (const { mesh, whole, cut } of swaps) mesh.geometry = open ? cut : whole;
    for (const { mesh, mask } of hidden) mesh.layers.mask = open ? 0 : mask;
    standIn.visible = open;
  };
}

// Halls from src/kit/ cannot use `hollow` above, nor `shell` and `hollow` of the Interior. All finishes of a hall share one set of
// corners, each with its own part of the index, and the close version is made when the walker comes near and thrown away far
// off. So the close version is cut here, each time it is made. The far version takes over at 95 to 125 m and stays whole.

/** Split what one mesh draws: the triangles clear of the rooms, still on the shared corners, and the cut remains of the others. */
export function split(source: BufferGeometry, matrix: Matrix4, boxes: readonly Space[]) {
  const { position } = source.attributes, index = source.index!;
  const { start } = source.drawRange, end = Math.min(index.count, start + source.drawRange.count);
  const { elements: m } = matrix;
  const world = (i: number, k: number) => m[k] * position.getX(i) + m[4 + k] * position.getY(i) + m[8 + k] * position.getZ(i) + m[12 + k];
  const clear: number[] = [], met: number[] = [], low = [0, 0, 0], high = [0, 0, 0];
  for (let i = start; i < end; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    for (let k = 0; k < 3; k++) {
      const p = world(a, k), q = world(b, k), r = world(c, k);
      low[k] = Math.min(p, q, r);
      high[k] = Math.max(p, q, r);
    }
    const hit = boxes.some((s) => low[0] < s[1] && high[0] > s[0] && low[1] < s[3] && high[1] > s[2] && low[2] < s[5] && high[2] > s[4]);
    (hit ? met : clear).push(a, b, c);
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
export function createOpener(scene: () => Object3D | null, names: readonly string[], boxes: readonly Space[]) {
  const done = new WeakSet<Group>();
  let halls: Hall[] = [];
  let pairs: { from: Mesh; to?: Mesh; whole: BufferGeometry }[] = [];
  return () => {
    if (halls.length < names.length) halls = names.map((name) => scene()?.getObjectByName(name) as Hall | undefined).filter((hall) => !!hall);
    for (const hall of halls) {
      const near = hall.near;
      if (!near || done.has(near.group)) continue;
      done.add(near.group);
      hall.updateMatrixWorld(true);
      for (const mesh of [...near.seen, near.shade]) {
        const parts = split(mesh.geometry, mesh.matrixWorld, boxes);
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
        to?.dispose();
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
