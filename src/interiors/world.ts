import { MathUtils, Mesh, Vector3, type Camera, type Object3D, type Scene } from "three";
import { bool, positionWorld } from "three/tsl";
import type { Node } from "three/webgpu";
import { createExtras } from "../people/extras.ts";
import type { CampusWorld } from "../campus.ts";
import type { Indoors } from "../motion.ts";
import { Collider } from "./collider.ts";
import { hollow } from "./hollow.ts";
import type { Interior, Plan, Rooms } from "./interior.ts";
import { adapt } from "./light.ts";
import { lightRooms } from "./surface.ts";

type Point = { x: number; z: number };

/** How long one frame may spend on building rooms, in milliseconds. */
const SLICE = 5;

const inPlan = (plan: readonly Plan[], x: number, z: number) =>
  plan.some(([west, east, north, south]) => x > west && x < east && z > north && z < south);

function inRing(ring: Point[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j];
    const b = ring[i];
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) inside = !inside;
  }
  return inside;
}

function createPlace(interior: Interior, campus: Pick<CampusWorld, "scene" | "rings" | "cameraRings">) {
  const { plan, near = 70, far = 160 } = interior;
  const west = Math.min(...plan.map((p) => p[0]));
  const east = Math.max(...plan.map((p) => p[1]));
  const north = Math.min(...plan.map((p) => p[2]));
  const south = Math.max(...plan.map((p) => p[3]));
  // The outlines that the walker passes through: those around the middle of a room or a door.
  const owned = new Set<Point[]>();
  for (const ring of new Set([...campus.rings, ...campus.cameraRings]))
    if (plan.some(([w, e, n, s]) => inRing(ring, (w + e) / 2, (n + s) / 2))) owned.add(ring);

  let work: Generator<void, void> | undefined;
  let rooms: Rooms | undefined;
  let collider: Collider | undefined;
  let open: ((on: boolean) => void) | undefined;
  let shown = false;

  function* build(): Generator<void, void> {
    const built = yield* interior.build({ createExtras });
    yield;
    const walls = new Collider(built.shapes);
    yield;
    const switches: ((on: boolean) => void)[] = [];
    for (const name of interior.shell) {
      const shell = campus.scene.getObjectByName(name);
      if (shell) switches.push(yield* hollow(shell, interior.hollow));
    }
    built.group.visible = false;
    campus.scene.add(built.group);
    rooms = built;
    collider = walls;
    open = (on) => switches.forEach((flip) => flip(on));
  }

  return {
    interior,
    owned,
    get collider() {
      return collider;
    },
    get rooms() {
      return rooms;
    },
    get shown() {
      return shown;
    },
    distance: (x: number, z: number) => Math.hypot(Math.max(west - x, 0, x - east), Math.max(north - z, 0, z - south)),
    within: (x: number, z: number) =>
      !!collider && x > west && x < east && z > north && z < south && inPlan(plan, x, z),
    /** Build a little more. With no limit, finish now. */
    prepare(limit = Infinity) {
      if (collider) return;
      work ??= build();
      const start = performance.now();
      while (!work.next().done && performance.now() - start < limit);
    },
    show(on: boolean) {
      if (!rooms || on === shown) return;
      shown = rooms.group.visible = on;
      open!(on);
    },
    near,
    far,
  };
}
export type Place = ReturnType<typeof createPlace>;

/** Stop drawing the ground inside the outer walls, where floors lie below it. */
function dig(ground: Object3D | undefined, plans: readonly Plan[]) {
  if (!(ground instanceof Mesh) || !plans.length) return;
  const { x, z } = positionWorld;
  let shown = bool(true) as unknown as Node<"bool">;
  for (const [w, e, n, s] of plans)
    shown = shown.and(x.greaterThan(w).and(x.lessThan(e)).and(z.greaterThan(n)).and(z.lessThan(s)).not());
  const material = ground.material as { maskNode?: Node<"bool"> | null };
  material.maskNode = material.maskNode ? material.maskNode.and(shown) : shown;
}

/** Every building that can be entered: which one the walker is in, what stops them, and when it is drawn. */
export function createIndoors(
  campus: Pick<CampusWorld, "scene" | "rings" | "cameraRings">,
  interiors: readonly Interior[],
) {
  const places = interiors.map((interior) => createPlace(interior, campus));
  if (places.length) lightRooms(campus.scene as Scene);
  for (const name of ["core-ground", "leeds-ground"])
    dig(campus.scene.getObjectByName(name), interiors.flatMap(({ dug }) => dug ?? []));
  const owned = new Set(places.flatMap((place) => [...place.owned]));
  const placeAt = (x: number, z: number) => places.find((place) => place.within(x, z));
  let seconds = 0;
  let bright = 0;
  let locked = false;
  const seen = new Vector3();

  const indoors = {
    places,
    /** True while the doors are shut, for example for someone on a scooter. */
    get locked() {
      return locked;
    },
    set locked(on: boolean) {
      locked = on;
    },
    within: (x: number, z: number) => !locked && !!placeAt(x, z),
    owns: (ring: Point[]) => owned.has(ring),
    floorAt: (x: number, y: number, z: number) => placeAt(x, z)?.collider!.floorAt(x, y, z),
    /** The drawn step under a sole on the walker's own level, or null away from stairs. */
    treadAt: (x: number, y: number, z: number) => placeAt(x, z)?.collider!.treadAt(x, y, z),
    push: (p: Point, low: number, high: number, radius: number) =>
      placeAt(p.x, p.z)?.collider!.push(p, low, high, radius) ?? false,
    /** The building at a point, once its rooms are built. */
    placeAt,
    /** Build the rooms at a point now, for a jump from the map. */
    enter(x: number, z: number) {
      for (const place of places) if (inPlan(place.interior.plan, x, z)) place.prepare();
      return placeAt(x, z);
    },
    update(feet: { x: number; y: number; z: number }, dt: number) {
      seconds += dt;
      for (const place of places) {
        const away = place.distance(feet.x, feet.z);
        if (away < place.near) place.prepare(SLICE);
        if (away < place.far) place.rooms?.animate?.(seconds, dt, feet, locked);
      }
    },
    /** Choose what to draw for this camera, and let the eye adjust to the light. */
    see(camera: Camera, dt: number) {
      seen.copy(camera.position);
      let closest: Place | undefined;
      let least = Infinity;
      for (const place of places) {
        const away = place.distance(seen.x, seen.z);
        place.show(away < place.far);
        if (!place.shown) continue;
        place.rooms!.show?.(seen.x, seen.y, seen.z);
        if (away < least) [closest, least] = [place, away];
      }
      closest?.rooms!.light?.();
      const inside = placeAt(seen.x, seen.z);
      const covered = inside ? inside.collider!.headroom(seen.x, seen.y, seen.z, 30) < 30 : false;
      bright = dt ? MathUtils.damp(bright, covered ? 1 : 0, covered ? 1.5 : 2.2, dt) : covered ? 1 : 0;
      adapt(bright);
    },
  };
  return indoors satisfies Indoors & Record<string, unknown>;
}
export type IndoorWorld = ReturnType<typeof createIndoors>;
