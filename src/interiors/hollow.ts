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
    names.forEach((name, n) => {
      for (let k = 0; k < sizes[n]; k++) corner.push(flat.attributes[name].getComponent(i, k));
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
