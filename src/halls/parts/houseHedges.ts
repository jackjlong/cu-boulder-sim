import { BoxGeometry, Group, IcosahedronGeometry, LOD, Mesh, PerspectiveCamera, type Camera } from "three";
import { hedges } from "../../hedge.ts";
import { mergeStatic } from "../../landmarkMesh.ts";
import { plain } from "../../surfaces/index.ts";

type Boxes = Parameters<typeof hedges>[0];
type Crown = Boxes[number] & { rounded?: boolean; yaw?: number };

// A shadow pass must keep the level selected by the player's camera.
class Beds extends LOD {
  override update(camera: Camera) {
    if (camera instanceof PerspectiveCamera) super.update(camera);
  }
}

/** Keep the leafy edges by the sidewalk. From across the block only the clipped outlines are visible. */
export function houseHedges(close: Boxes, distant: readonly Crown[], density: number) {
  const beds = new Beds(), group = new Group(), far = new Group();
  const green = plain({ color: 0x304724, roughness: 1 });
  for (const { west, east, north, south, foot, top, rounded, yaw = 0 } of distant) {
    const shape = rounded ? new IcosahedronGeometry(0.6) : new BoxGeometry();
    const core = new Mesh(shape, green);
    core.rotation.y = yaw;
    core.scale.set(east - west, top - foot, south - north);
    core.position.set((east + west) / 2, (foot + top) / 2, (north + south) / 2);
    core.castShadow = core.receiveShadow = true;
    far.add(core);
  }
  const near = mergeStatic(hedges(close, density));
  const light = mergeStatic(far);
  beds.position.set(
    (Math.min(...close.map(b => b.west)) + Math.max(...close.map(b => b.east))) / 2,
    Math.max(...close.map(b => b.top)),
    (Math.min(...close.map(b => b.north)) + Math.max(...close.map(b => b.south))) / 2,
  );
  for (const [level, distance] of [[near, 0], [light, 65]] as const) {
    level.position.copy(beds.position).negate();
    // Do not let a later static merge pull these meshes out of their level.
    for (const mesh of level.children) mesh.renderOrder = 0.001;
    beds.addLevel(level, distance, 0.05);
  }
  group.add(beds);
  return group;
}
