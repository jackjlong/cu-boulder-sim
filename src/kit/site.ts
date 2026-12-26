import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, Object3D, Sphere, Vector3, type Camera, type Material } from "three";
import type { Elevation, Site as GameSite, Treads } from "../site.ts";
import type { Finish } from "./finish.ts";
import { drawHall, type HallPlan, type Ring } from "./hall.ts";
import { Sink, type Vec } from "./mesh.ts";
import { settle } from "./parts.ts";
import { inside, type Pt } from "./plan.ts";

// Turns a hall plan into a Site of the game: meshes near and far, collision and steps for the walker.

export type Trio = { plain: Material; leaving: Material; arriving: Material };
let finishes: ((finish: Finish) => Trio) | undefined;
/** finishes.ts calls this. Kept apart so that tests can read a hall without loading pictures. */
export const supplyFinishes = (make: (finish: Finish) => Trio) => {
  finishes = make;
};

/** Shadow cameras draw this layer as well, and the eye does not. The same number as in src/surfaces/trees/forest.ts. */
const SHADE_LAYER = 4;
/** Metres from the hall's walls where the change to the far version starts and ends. */
export const handover = { from: 95, to: 125, build: 170, drop: 420 };

export type HallStats = { triangles: number; draws: number; bytes: number; milliseconds: number };
type Version = { group: Group; seen: Mesh[]; shade: Mesh; finishes: Finish[]; stats: HallStats };

const shadowOnly = new MeshBasicMaterial({ side: DoubleSide });
shadowOnly.name = "kit-shade";

function meshes(sink: Sink, milliseconds: number, label: string): Version {
  const group = new Group();
  group.name = label;
  const vertices = sink.position.length / 3;
  const position = new BufferAttribute(sink.position.done(), 3), normal = new BufferAttribute(sink.normal.done(), 3), color = new BufferAttribute(sink.color.done(), 4, true);
  const batches = [...sink.batches.values()].sort((a, b) => Number(b.casts) - Number(a.casts));
  const total = batches.reduce((sum, { index }) => sum + index.length, 0);
  const list = vertices > 65535 ? new Uint32Array(total) : new Uint16Array(total);
  const index = new BufferAttribute(list, 1);
  const box = new Box3().setFromBufferAttribute(position), ball = box.getBoundingSphere(new Sphere());
  const slice = (start: number, count: number) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", color);
    geometry.setIndex(index);
    geometry.setDrawRange(start, count);
    geometry.boundingBox = box;
    geometry.boundingSphere = ball;
    return geometry;
  };
  // Quiet and loud batches of one finish sit in separate runs, so join them where they touch.
  const seen: Mesh[] = [], own: Finish[] = [];
  let start = 0, casting = 0;
  for (const batch of batches) {
    list.set(batch.index.list.subarray(0, batch.index.length), start);
    const mesh = new Mesh(slice(start, batch.index.length), finishes!(batch.finish).plain);
    mesh.name = `${label}-${typeof batch.finish === "string" ? batch.finish : "blocks"}`;
    mesh.receiveShadow = true;
    // A small order keeps the game from merging these with the other version. See mergeStatic.
    mesh.renderOrder = 0.001;
    mesh.userData.fade = 0;
    seen.push(mesh);
    own.push(batch.finish);
    group.add(mesh);
    start += batch.index.length;
    if (batch.casts) casting = start;
  }
  const shade = new Mesh(slice(0, casting), shadowOnly);
  shade.name = label + "-shade";
  shade.layers.set(SHADE_LAYER);
  shade.castShadow = true;
  shade.renderOrder = 0.001;
  group.add(shade);
  const bytes = vertices * 28 + list.byteLength;
  return { group, seen, shade, finishes: own, stats: { triangles: total / 3, draws: seen.length, bytes, milliseconds } };
}

let builtAt = -1;

/** Both versions of a hall. The renderer calls `update` by itself, because it treats this as one of three's LOD objects. */
export class HallModel extends Object3D {
  readonly isLOD = true;
  autoUpdate = true;
  readonly plan: HallPlan;
  readonly problems: string[] = [];
  private ground: Elevation;
  private box: Box3;
  far: Version;
  near?: Version;
  /** Lab only: 0 holds the near version, 1 the far one. */
  hold?: number;

  constructor(plan: HallPlan, ground: Elevation) {
    super();
    if (!finishes) throw new Error("Call installFinishes() from src/kit/finishes.ts before building halls");
    this.name = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    this.plan = plan;
    this.ground = ground;
    this.far = this.make(true);
    this.add(this.far.group);
    this.box = new Box3().setFromObject(this.far.group);
  }

  private make(far: boolean) {
    const start = performance.now();
    const { sink, problems } = drawHall(this.plan, new Sink(far), this.ground);
    if (!far) this.problems.splice(0, Infinity, ...problems);
    return meshes(sink, performance.now() - start, this.name + (far ? "-far" : ""));
  }

  /** Build the near version now instead of on approach. */
  ready() {
    if (!this.near) this.add((this.near = this.make(false)).group);
    return this.near;
  }

  update(camera: Camera) {
    const eye = here.setFromMatrixPosition(camera.matrixWorld);
    // Halls are built in place, but a copy may be moved.
    eye.sub(moved.setFromMatrixPosition(this.matrixWorld));
    const away = this.box.distanceToPoint(eye);
    const { from, to, build, drop } = handover;
    if (!this.near && away < build) {
      // One hall in a frame, unless it is already needed.
      const now = performance.now();
      if (away < from || now - builtAt > 60) {
        this.ready();
        builtAt = performance.now();
      }
    } else if (this.near && away > drop && this.hold === undefined) {
      this.near.group.removeFromParent();
      this.near.seen[0]?.geometry.dispose();
      for (const mesh of [...this.near.seen, this.near.shade]) mesh.geometry.dispose();
      this.near = undefined;
    }
    let fade = this.hold ?? Math.min(1, Math.max(0, (away - from) / (to - from)));
    if (!this.near) fade = 1;
    this.show(this.near, fade < 1, fade, "leaving");
    this.show(this.far, fade > 0, fade, "arriving");
    // Only one version throws the shadow.
    if (this.near) this.near.shade.visible = fade < 1;
    this.far.shade.visible = fade >= 1;
  }

  private show(version: Version | undefined, on: boolean, fade: number, way: "leaving" | "arriving") {
    if (!version) return;
    version.group.visible = on;
    if (!on) return;
    const mixed = fade > 0 && fade < 1;
    version.seen.forEach((mesh, i) => {
      mesh.material = finishes!(version.finishes[i])[mixed ? way : "plain"];
      mesh.userData.fade = fade;
    });
  }
}
const here = new Vector3(), moved = new Vector3();

const ringOf = (ring: readonly Pt[]): Ring => ring.map(([x, z]) => ({ x, z }));

/** Everything of a hall that does not need a renderer: outlines that stop the walker, and the surfaces of its steps. */
export function hallOutlines(plan: HallPlan, ground: Elevation) {
  const rings: Ring[] = [], low: Ring[] = [];
  const steps: { ring: readonly Pt[]; height: Elevation; box: [number, number, number, number] }[] = [];
  const sink = new Sink(true);
  drawHall({ ...plan, masses: [] }, sink, ground, {
    wall: (ring) => rings.push(ringOf(ring)),
    low: (ring) => low.push(ringOf(ring)),
    step: (ring, height) => {
      const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
      steps.push({ ring, height, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] });
    },
  });
  return { rings, low, steps };
}

/** Takes the faces of a hall and keeps the level ones that look up. */
class Levels extends Sink {
  readonly flats: { ring: readonly Pt[]; y: number }[] = [];
  override face(_: Finish, points: readonly Vec[], front?: Vec) {
    const y = points[0][1];
    if ((front && front[1] <= 0) || points.some((p) => Math.abs(p[1] - y) > 1e-4)) return;
    this.flats.push({ ring: points.map(([x, , z]) => [x, z]), y });
  }
  override sheet() {}
  override skin() {}
}

/** The level steps as they are drawn. Kit steps are walked as a slope through their edges, so each lies just under it. */
function drawnSteps(plan: HallPlan, ground: Elevation) {
  const sink = new Levels();
  const flights: { height: Elevation; box: [number, number, number, number]; flats: Levels["flats"] }[] = [];
  drawHall({ ...plan, masses: [] }, sink, ground, {
    step: (ring, height) => {
      const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
      const box: [number, number, number, number] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const flats = sink.flats.filter((flat) => flat.ring.every(([x, z]) => x > box[0] - 0.1 && x < box[1] + 0.1 && z > box[2] - 0.1 && z < box[3] + 0.1));
      if (flats.length) flights.push({ height, box, flats });
    },
  });
  return (x: number, z: number) => {
    let found: number | null = null;
    for (const { height, box: [w, e, n, s], flats } of flights) {
      if (x < w || x > e || z < n || z > s) continue;
      const slope = height(x, z);
      // Rails stand higher and hidden undersides lie lower.
      for (const { ring, y } of flats) if (y < slope + 0.03 && y > slope - 0.4 && y > (found ?? -Infinity) && inside(ring, x, z)) found = y;
    }
    return found;
  };
}

/** A hall as the plan its file exports, with small masses' heights worked out. */
export const hallPlan = (plan: HallPlan): HallPlan => ({ ...plan, masses: plan.masses.map((mass) => settle(mass, plan.floor)) });

export type HallSite = GameSite & { plan: HallPlan };

/** A hall as a Site for src/sites.ts. `rest` takes any other field of a Site, above all `footprints` and `clear`. */
export function hallSite(source: HallPlan, rest: Omit<GameSite, "name" | "build"> = {}): HallSite {
  const plan = hallPlan(source);
  // Outlines are plans and never depend on the ground.
  const still = hallOutlines(plan, () => plan.floor - 1);
  const corners = plan.masses.flatMap(({ outline }) => outline);
  const xs = corners.map(([x]) => x), zs = corners.map(([, z]) => z);
  const near = [Math.min(...xs) - 25, Math.max(...xs) + 25, Math.min(...zs) - 25, Math.max(...zs) + 25];
  return {
    name: plan.name,
    plan,
    ...rest,
    rings: [...(rest.rings ?? []), ...still.rings],
    low: [...(rest.low ?? []), ...still.low],
    walk: (base) => {
      const under = rest.walk?.(base) ?? base;
      const { steps } = hallOutlines(plan, base);
      if (!steps.length) return under;
      return (x, z) => {
        let y = under(x, z);
        for (const { ring, height, box: [w, e, n, s] } of steps) if (x >= w && x <= e && z >= n && z <= s && inside(ring, x, z)) y = Math.max(y, height(x, z));
        return y;
      };
    },
    treads: (base) => {
      const own = rest.treads?.(base);
      // Worked out at the first footstep near the hall.
      let drawn: Treads | undefined;
      return (x, z) => {
        if (x < near[0] || x > near[1] || z < near[2] || z > near[3]) return null;
        return own?.(x, z) ?? (drawn ??= drawnSteps(plan, base))(x, z);
      };
    },
    build: (ground) => {
      const group = new Group();
      group.name = plan.name;
      group.add(new HallModel(plan, ground));
      return { group, cull: "whole" };
    },
  };
}
