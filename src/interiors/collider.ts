import { Box3, BufferAttribute, BufferGeometry, Line3, Ray, Vector3, type Triangle } from "three";
import { MeshBVH } from "three-mesh-bvh";

/** What a collision surface does.
 * - `floor` carries the walker, and stops the camera. Use smooth ramps for stairs.
 * - `wall` stops the walker and the camera.
 * - `block` stops the walker only: rails, furniture.
 * - `lid` stops the camera only: ceilings, beams overhead. */
export type Stop = "floor" | "wall" | "block" | "lid";

export type P3 = readonly [x: number, y: number, z: number];

const down = new Vector3(0, -1, 0);
const up = new Vector3(0, 1, 0);

/** Gathers plain triangles for collision. They are never drawn, so keep them few and simple. */
export class Shapes {
  readonly points: Record<Stop, number[]> = { floor: [], wall: [], block: [], lid: [] };
  /** Level tops of drawn steps. They stop nothing: the student's soles rest on them while the walker follows the ramp. */
  readonly treads: number[] = [];

  /** The drawn top of one step, with its corners in order. */
  tread(corners: readonly P3[]) {
    for (let i = 2; i < corners.length; i++) this.treads.push(...corners[0], ...corners[i - 1], ...corners[i]);
  }

  /** A flat convex outline with its corners in order. */
  face(stop: Stop, corners: readonly P3[]) {
    const out = this.points[stop];
    for (let i = 2; i < corners.length; i++) out.push(...corners[0], ...corners[i - 1], ...corners[i]);
  }

  box(stop: Stop, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0];
    const [c, d] = y0 < y1 ? [y0, y1] : [y1, y0];
    const [e, f] = z0 < z1 ? [z0, z1] : [z1, z0];
    this.face(stop, [[a, c, e], [b, c, e], [b, d, e], [a, d, e]]);
    this.face(stop, [[a, c, f], [b, c, f], [b, d, f], [a, d, f]]);
    this.face(stop, [[a, c, e], [a, c, f], [a, d, f], [a, d, e]]);
    this.face(stop, [[b, c, e], [b, c, f], [b, d, f], [b, d, e]]);
    this.face(stop, [[a, d, e], [b, d, e], [b, d, f], [a, d, f]]);
    this.face(stop, [[a, c, e], [b, c, e], [b, c, f], [a, c, f]]);
  }

  /** An upright sheet along a line, such as a rail. It rises from the line by `high`. */
  fence(stop: Stop, line: readonly P3[], high: number) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, az] = line[i - 1];
      const [bx, by, bz] = line[i];
      this.face(stop, [[ax, ay, az], [bx, by, bz], [bx, by + high, bz], [ax, ay + high, az]]);
    }
  }
}

function tree(...sets: number[][]) {
  const total = sets.reduce((n, set) => n + set.length, 0);
  if (!total) return undefined;
  const position = new Float32Array(total);
  let at = 0;
  for (const set of sets) {
    position.set(set, at);
    at += set.length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  return new MeshBVH(geometry, { maxLeafSize: 6 } as object);
}

/** Collision for one building, with any number of floors above each other. */
export class Collider {
  private readonly floor?: MeshBVH;
  private readonly body?: MeshBVH;
  private readonly view?: MeshBVH;
  private readonly steps?: MeshBVH;
  private readonly ray = new Ray();
  private readonly spine = new Line3();
  private readonly reach = new Box3();
  private readonly onFace = new Vector3();
  private readonly onSpine = new Vector3();
  private readonly spot = new Vector3();
  private readonly nearest = { point: new Vector3(), distance: 0, faceIndex: 0 };

  constructor({ points, treads }: Shapes) {
    this.steps = tree(treads);
    this.floor = tree(points.floor);
    this.body = tree(points.wall, points.block);
    this.view = tree(points.floor, points.wall, points.lid);
  }

  private cast(bvh: MeshBVH | undefined, x: number, y: number, z: number, way: Vector3, far: number) {
    this.ray.origin.set(x, y, z);
    this.ray.direction.copy(way);
    return bvh?.raycastFirst(this.ray, 2, 0, far)?.distance;
  }

  /** The floor at or below `y + rise`, no further than `drop` below `y`. */
  floorAt(x: number, y: number, z: number, rise = 0.55, drop = 12) {
    const far = this.cast(this.floor, x, y + rise, z, down, rise + drop);
    return far === undefined ? undefined : y + rise - far;
  }

  /** The drawn step under a sole, or null where there is no stair. `y` is the floor the walker is on, which picks the level. */
  treadAt(x: number, y: number, z: number) {
    if (!this.steps) return null;
    // The ramp here first: a sole can be a few steps ahead of the walker.
    const ramp = this.floorAt(x, y, z, 0.6, 1.2);
    if (ramp === undefined) return null;
    const far = this.cast(this.steps, x, ramp + 0.3, z, down, 0.6);
    return far === undefined ? null : ramp + 0.3 - far;
  }

  /** Free height above `y`, up to `most`. */
  headroom(x: number, y: number, z: number, most = 8) {
    return this.cast(this.view, x, y, z, up, most) ?? most;
  }

  /** Move an upright body sideways out of the walls. True if it touched one. */
  push(p: { x: number; z: number }, y0: number, y1: number, radius: number) {
    if (!this.body) return false;
    const { spine, reach, onFace, onSpine } = this;
    spine.start.set(p.x, y0 + radius, p.z);
    spine.end.set(p.x, Math.max(y0 + radius, y1 - radius), p.z);
    reach.makeEmpty().expandByPoint(spine.start).expandByPoint(spine.end).expandByScalar(radius);
    let touched = false;
    this.body.shapecast({
      intersectsBounds: (box: Box3) => box.intersectsBox(reach),
      intersectsTriangle: (face: Triangle & { closestPointToSegment(s: Line3, a: Vector3, b: Vector3): number }) => {
        if (face.closestPointToSegment(spine, onFace, onSpine) >= radius) return false;
        let dx = onSpine.x - onFace.x;
        let dz = onSpine.z - onFace.z;
        const flat = Math.hypot(dx, dz);
        // Straight above or below: this is a floor or a ceiling, not a wall.
        if (flat < 1e-5) {
          face.getNormal(onFace);
          if (Math.abs(onFace.y) > 0.7) return false;
          ({ x: dx, z: dz } = onFace);
        }
        const dy = onSpine.y - onFace.y;
        const want = Math.sqrt(Math.max(0, radius * radius - dy * dy));
        const shift = (want - flat) / (Math.hypot(dx, dz) || 1);
        if (shift <= 1e-7) return false;
        p.x += dx * shift;
        p.z += dz * shift;
        spine.start.x = spine.end.x = p.x;
        spine.start.z = spine.end.z = p.z;
        touched = true;
        return false;
      },
    });
    return touched;
  }

  /** How far a ball gets from one point toward another, from 0 to 1. */
  sweep(from: Vector3, to: Vector3, radius: number) {
    if (!this.view) return 1;
    const length = from.distanceTo(to);
    if (length < 1e-6) return 1;
    let gone = 0;
    // Each step is as long as the free space around the ball, so nothing is missed.
    for (let i = 0; i < 64; i++) {
      this.spot.lerpVectors(from, to, gone / length);
      const hit = this.view.closestPointToPoint(this.spot, this.nearest, 0, length - gone + radius);
      if (!hit) return 1;
      const free = hit.distance - radius;
      if (free < 0.004) break;
      gone += free;
      if (gone >= length) return 1;
    }
    return gone / length;
  }
}
