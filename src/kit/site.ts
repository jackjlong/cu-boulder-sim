import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, Sphere, Vector3, type Camera, type Material } from "three";
import type { Elevation, Site as GameSite } from "../site.ts";
import type { Finish } from "./finish.ts";
import { drawHall, type HallPlan, type Ring } from "./hall.ts";
import { Sink } from "./mesh.ts";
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
/** Metres from the hall's walls where the change to the far version starts and ends. Without `mixes` it happens at once, halfway. */
export const handover = { from: 95, to: 125, build: 170, drop: 420, mixes: true };

export type HallStats = { triangles: number; draws: number; bytes: number; milliseconds: number };
type Version = { group: Group; seen: Mesh[]; shade: Mesh; looks: Trio[]; stats: HallStats };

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
  const seen: Mesh[] = [], looks: Trio[] = [];
  let start = 0, casting = 0;
  for (const batch of batches) {
    list.set(batch.index.list.subarray(0, batch.index.length), start);
    const look = finishes!(batch.finish), mesh = new Mesh(slice(start, batch.index.length), look.plain);
    mesh.name = `${label}-${typeof batch.finish === "string" ? batch.finish : "blocks"}`;
    mesh.receiveShadow = true;
    // A small order keeps the game from merging these with the other version. See mergeStatic.
    mesh.renderOrder = 0.001;
    mesh.userData.fade = 0;
    seen.push(mesh);
    looks.push(look);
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
  return { group, seen, shade, looks, stats: { triangles: total / 3, draws: seen.length, bytes, milliseconds } };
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
  /** Whether it draws its far version itself. If not, farField.ts draws it together with those of other halls. */
  apart = true;
  /** Where its parts were placed. */
  private spot?: Matrix4;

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
    const { sink, problems, notes } = drawHall(this.plan, new Sink(far), this.ground);
    if (!far) this.problems.splice(0, Infinity, ...problems, ...notes);
    return meshes(sink, performance.now() - start, this.name + (far ? "-far" : ""));
  }

  /** Build the near version now instead of on approach. */
  ready() {
    if (!this.near) {
      this.add((this.near = this.make(false)).group);
      this.spot = undefined;
    }
    return this.near;
  }

  /** Metres from the hall's walls to the eye. Halls are built in place, but a copy may be moved. */
  away(eye: Vector3) {
    return this.box.distanceToPoint(moved.setFromMatrixPosition(this.matrixWorld).negate().add(eye));
  }

  /** Its parts never move by themselves. So they are placed when they are new or when the hall is moved, not in every picture. */
  updateMatrixWorld() {
    this.updateMatrix();
    spot.copy(this.matrix);
    if (this.parent) spot.premultiply(this.parent.matrixWorld);
    if (this.spot?.equals(spot)) return;
    super.updateMatrixWorld(true);
    this.spot = spot.clone();
  }

  update(camera: Camera) {
    const away = this.away(here.setFromMatrixPosition(camera.matrixWorld));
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
    else if (!handover.mixes) fade = Math.round(fade);
    this.show(this.near, fade < 1, fade, "leaving");
    this.show(this.far, fade > 0, fade, "arriving", this.apart);
    // Only one version throws the shadow.
    if (this.near) this.near.shade.visible = fade < 1;
    this.far.shade.visible = fade >= 1;
  }

  private show(version: Version | undefined, on: boolean, fade: number, way: "leaving" | "arriving", apart = true) {
    if (!version) return;
    version.group.visible = on;
    if (!on) return;
    const mixed = fade > 0 && fade < 1;
    version.seen.forEach((mesh, i) => {
      mesh.visible = apart;
      mesh.material = version.looks[i][mixed ? way : "plain"];
      mesh.userData.fade = fade;
    });
  }
}
const here = new Vector3(), moved = new Vector3(), spot = new Matrix4();

const ringOf = (ring: readonly Pt[]): Ring => ring.map(([x, z]) => ({ x, z }));

/** Everything of a hall that does not need a renderer: outlines that stop the walker, and the surfaces of its steps. */
export function hallOutlines(plan: HallPlan, ground: Elevation) {
  const rings: Ring[] = [], low: Ring[] = [];
  const steps: { ring: readonly Pt[]; height: Elevation; tread?: Elevation; box: [number, number, number, number] }[] = [];
  const sink = new Sink(true);
  drawHall({ ...plan, masses: [] }, sink, ground, {
    wall: (ring) => rings.push(ringOf(ring)),
    low: (ring) => low.push(ringOf(ring)),
    step: (ring, height, tread) => {
      const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
      steps.push({ ring, height, tread, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] });
    },
  });
  return { rings, low, steps };
}

/** A hall as the plan its file exports, with small masses' heights worked out. */
export const hallPlan = (plan: HallPlan): HallPlan => ({ ...plan, masses: plan.masses.map((mass) => settle(mass, plan.floor)) });

export type HallSite = GameSite & { plan: HallPlan };

/** A hall as a Site for src/sites.ts. `rest` takes any other field of a Site, above all `footprints` and `clear`. */
export function hallSite(source: HallPlan, rest: Omit<GameSite, "name" | "build"> = {}): HallSite {
  const plan = hallPlan(source);
  // Outlines are plans and never depend on the ground.
  const still = hallOutlines(plan, () => plan.floor - 1);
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
      // Most feet are nowhere near this hall. Skip the entire set of steps
      // before testing individual treads, keeping the surface order intact.
      const west = Math.min(...steps.map(({ box }) => box[0]));
      const east = Math.max(...steps.map(({ box }) => box[1]));
      const north = Math.min(...steps.map(({ box }) => box[2]));
      const south = Math.max(...steps.map(({ box }) => box[3]));
      return (x, z) => {
        let y = under(x, z);
        if (x < west || x > east || z < north || z > south) return y;
        for (const { ring, height, box } of steps) {
          if (x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3] && inside(ring, x, z))
            y = Math.max(y, height(x, z));
        }
        return y;
      };
    },
    // The soles rest on the steps as drawn, where these are the highest thing to stand on.
    treads: (base) => {
      const others = rest.treads?.(base), stairs = still.steps.some(({ tread }) => tread) ? hallOutlines(plan, base).steps : [];
      return (x, z) => {
        const other = others?.(x, z) ?? null;
        if (other !== null) return other;
        let top = -Infinity, y: number | null = null;
        for (const { ring, height, tread, box: [w, e, n, s] } of stairs) {
          if (x < w || x > e || z < n || z > s || !inside(ring, x, z) || height(x, z) <= top) continue;
          top = height(x, z);
          y = tread?.(x, z) ?? null;
        }
        return y;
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
