import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Sphere, type Material, type Vector3 } from "three";
import { packIndex, type Volumes } from "../visibility.ts";
import { handover, type HallModel } from "./site.ts";

/** One finish, and the triangles that have it: a list for each hall that `owners` names. */
type Batch = { material: Material; name: string; owners: number[]; lists: Uint32Array[] };

/**
 * Draws the far versions of all halls together. A hall takes about twelve draws, one for each of its finishes, and from the
 * air a hundred halls are in sight. Together, halls share the draws of the finishes that they share. A hall still draws itself
 * while it changes to its near version, and it always throws its own shadow.
 */
export function joinFar(halls: readonly HallModel[]) {
  const corners = halls.reduce((sum, { far }) => sum + far.shade.geometry.getAttribute("position").count, 0);
  const position = new BufferAttribute(new Float32Array(corners * 3), 3), normal = new BufferAttribute(new Float32Array(corners * 3), 3);
  const color = new BufferAttribute(new Uint8Array(corners * 4), 4, true);
  const bounds = halls.map((hall) => new Box3().setFromObject(hall).expandByScalar(1)), all = new Box3();
  let batches: Batch[] = [], first = 0;
  halls.forEach(({ far }, i) => {
    all.union(bounds[i]);
    // The meshes of a hall share its corners, and each has a part of its index.
    const { attributes, index } = far.shade.geometry;
    position.array.set(attributes.position.array, first * 3);
    normal.array.set(attributes.normal.array, first * 3);
    color.array.set(attributes.color.array, first * 4);
    batches = lineUp(batches, far.seen, ({ geometry }, batch) => {
      const { start, count } = geometry.drawRange, list = new Uint32Array(count);
      for (let k = 0; k < count; k++) list[k] = index!.array[start + k] + first;
      batch.owners.push(i);
      batch.lists.push(list);
    });
    first += attributes.position.count;
  });

  const group = new Group(), ball = all.getBoundingSphere(new Sphere());
  group.name = "far-halls";
  const parts = batches.map(({ material, name, owners, lists }) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", color);
    geometry.setIndex(new BufferAttribute(new Uint32Array(lists.reduce((sum, { length }) => sum + length, 0)), 1));
    geometry.boundingBox = all;
    geometry.boundingSphere = ball;
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // After the halls that stand in front of them. All have the same middle, so three keeps them in the order of the list.
    mesh.renderOrder = 0.002;
    group.add(mesh);
    return { mesh, owners, pack: packIndex(geometry, lists) };
  });
  const drawn = halls.map(() => false), changed = halls.map(() => true);
  return {
    group,
    cull(eye: Vector3, view: Pick<Volumes, "box">) {
      halls.forEach((hall, i) => {
        hall.apart = hall.hold !== undefined || hall.away(eye) < handover.to;
        const on = !hall.apart && view.box(bounds[i]);
        changed[i] = on !== drawn[i];
        drawn[i] = on;
      });
      for (const { mesh, owners, pack } of parts) {
        if (owners.some((i) => changed[i])) mesh.visible = pack((k) => drawn[owners[k]]) > 0;
      }
    },
  };
}

/**
 * Adds the meshes of one hall to the batches of those before it. From afar, trim and the wall behind it can be equally deep, and
 * the one that is drawn later covers the other. So every hall keeps its own order, and a finish can appear in the list more
 * than once. As many meshes as possible fall together with what is there.
 */
function lineUp(batches: Batch[], meshes: Mesh[], put: (mesh: Mesh, batch: Batch) => void) {
  const n = batches.length, m = meshes.length;
  /** How many of the meshes from `b` on can fall together with batches from `a` on. */
  const shared = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let a = n - 1; a >= 0; a--)
    for (let b = m - 1; b >= 0; b--)
      shared[a][b] = batches[a].material === meshes[b].material ? shared[a + 1][b + 1] + 1 : Math.max(shared[a + 1][b], shared[a][b + 1]);
  const next: Batch[] = [];
  for (let a = 0, b = 0; a < n || b < m; ) {
    const together = a < n && b < m && batches[a].material === meshes[b].material;
    if (b < m && !together && (a === n || shared[a][b + 1] >= shared[a + 1][b])) {
      const { material, name } = meshes[b];
      next.push({ material: material as Material, name: "far-halls-" + name.split("-far-").at(-1), owners: [], lists: [] });
      put(meshes[b++], next.at(-1)!);
      continue;
    }
    next.push(batches[a++]);
    if (together) put(meshes[b++], next.at(-1)!);
  }
  return next;
}
