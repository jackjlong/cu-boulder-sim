import { Box3, InstancedMesh, Matrix4, Mesh, type Object3D, Vector3 } from "three";
import type { Roofs } from "./ground.ts";

type Job = (roofs: Roofs) => Generator<void>;

/**
 * Lists every solid part of the campus for `createRoofs`. Culling rewrites the
 * index lists and the instance matrices as the camera turns, so call this
 * before the first frame, which copies them. Then run the jobs a little at a time.
 */
export function roofSurvey(solids: Object3D[]) {
  const jobs: Job[] = [];
  const [ground, ...rest] = solids;
  const visit = (object: Object3D) => {
    // The bare terrain has nothing on it to clear, and is the largest mesh by far.
    if (object.name === "core-ground") return;
    // What only throws a shadow is there a second time to be seen.
    if (!(object.layers.mask & 1)) return;
    if (object instanceof InstancedMesh) jobs.push(instances(object));
    else if (object instanceof Mesh) jobs.push(triangles(object));
  };
  for (const solid of [...ground.children, ...rest]) {
    solid.updateWorldMatrix(true, true);
    solid.traverse(visit);
  }
  return function* (roofs: Roofs, elevationAt: (x: number, z: number) => number): Generator<void> {
    for (const job of jobs) yield* job(roofs);
    jobs.length = 0;
    roofs.keepAbove(elevationAt, 0.9);
  };
}

function triangles(mesh: Mesh): Job {
  const { position } = mesh.geometry.attributes;
  const index = mesh.geometry.userData.buildingEnds ? mesh.geometry.index?.array.slice() : mesh.geometry.index?.array;
  // The meshes of a hall share its corners, and each draws a part of one index.
  const { start, count: most } = mesh.geometry.drawRange;
  const matrix = mesh.matrixWorld;
  return function* (roofs) {
    if (!position) return;
    const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
    const end = Math.min(index ? index.length : position.count, start + most);
    for (let i = start; i + 2 < end; i += 3) {
      for (let k = 0; k < 3; k++) corners[k].fromBufferAttribute(position, index ? index[i + k] : i + k).applyMatrix4(matrix);
      roofs.add(...corners);
      if (i % 3000 === 0) yield;
    }
  };
}

/** Repeated parts such as columns and lamps count as their boxes. */
function instances(mesh: InstancedMesh): Job {
  const matrices = mesh.instanceMatrix.array.slice(0, mesh.count * 16);
  mesh.geometry.computeBoundingBox();
  const shape = mesh.geometry.boundingBox!;
  const world = mesh.matrixWorld;
  return function* (roofs) {
    const matrix = new Matrix4(),
      box = new Box3();
    for (let i = 0; i < matrices.length; i += 16) {
      box.copy(shape).applyMatrix4(matrix.fromArray(matrices, i).premultiply(world));
      const { min, max } = box;
      const a = { x: min.x, y: max.y, z: min.z },
        b = { x: max.x, y: max.y, z: min.z },
        c = { x: max.x, y: max.y, z: max.z },
        d = { x: min.x, y: max.y, z: max.z };
      roofs.add(a, b, c);
      roofs.add(a, c, d);
      if (i % 3200 === 0) yield;
    }
  };
}
