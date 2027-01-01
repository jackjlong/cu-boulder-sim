import { Box3, BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, Sphere, Vector3, type Camera, type Material } from "three";
import { measured } from "../ground/land.ts";
import type { Elevation, Site as GameSite } from "../site.ts";
import type { Finish } from "./finish.ts";
import { drawHall, places, type HallPlan, type Mass, type Ring } from "./hall.ts";
import { Sink } from "./mesh.ts";
import { spanOf } from "./openings.ts";
import { settle } from "./parts.ts";
import { inside, matches, sidesOf, type Pt, type Side } from "./plan.ts";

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
      for (const mesh of [...this.near.seen, this.near.shade]) {
        mesh.geometry.dispose();
        // The renderer keeps every mesh it has drawn, with its triangles, until it is told to forget it.
        mesh.dispose();
      }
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
type Cover = NonNullable<GameSite["covers"]>[number];

/** The porches cut into the lowest storey of a side, from left to right. One with a rail is a balcony. */
function porches({ faces = [] }: Mass, side: Side) {
  const rows = [...faces].reverse().find(({ on }) => matches(on, side))?.rows ?? [], lowest = Math.min(...rows.flatMap(({ sill }) => sill));
  return rows.flatMap(({ at, sill, put: { fill, rail, ...put } }) => {
    const foot = [sill].flat().find((y) => y < lowest + 0.5), wide = spanOf(put) / 2;
    if (fill?.kind !== "room" || rail !== undefined || foot === undefined) return [];
    return places(at, side).map((u) => ({ from: u - wide, to: u + wide, deep: fill.deep, head: foot + Math.min(put.h, fill.high ?? put.h) }));
  }).sort((p, q) => p.from - q.from);
}
const into = ({ a, b, length, nx, nz }: Side, u: number, deep: number): Pt => [a[0] + ((b[0] - a[0]) * u) / length - nx * deep, a[1] + ((b[1] - a[1]) * u) / length - nz * deep];

/** The outline of a mass with its porches left open. */
const footing = (mass: Mass): Ring =>
  ringOf(sidesOf(mass.outline).flatMap((side) => [side.a, ...porches(mass, side).flatMap(({ from, to, deep }) => [into(side, from, 0), into(side, from, deep), into(side, to, deep), into(side, to, 0)])]));

/** Where a line from north to south at `x` runs inside an outline. */
function across(ring: readonly Pt[], x: number) {
  const cuts = sidesOf(ring).flatMap(({ a, b }) => (a[0] > x !== b[0] > x ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [])).sort((p, q) => p - q);
  return cuts.flatMap((z, i) => (i % 2 ? [[cuts[i - 1], z] as const] : []));
}

/** Boxes under the porches and under all that hangs over open ground, where it is low enough to come between people and the camera behind them. */
function overhangs({ masses, floor }: HallPlan, stand: Elevation) {
  const boxes = masses.flatMap((mass): Cover[] => {
    const { outline, foot } = mass;
    if (foot === undefined) return sidesOf(outline).flatMap((side) => porches(mass, side).map(({ from, to, deep, head }): Cover => {
      const [[x, z], [u, w]] = [into(side, from, 0), into(side, to, deep)];
      return [Math.min(x, u), Math.max(x, u), Math.min(z, w), Math.max(z, w), floor + head];
    }));
    const below = masses.filter((m) => m.foot === undefined || m.foot < foot), xs = outline.map(([x]) => x), west = Math.min(...xs), east = Math.max(...xs);
    const slants = sidesOf(outline).some(({ nx, nz }) => Math.abs(nx * nz) > 0.01);
    const cuts = [...xs, ...below.flatMap((m) => m.outline.map(([x]) => x)), ...(slants ? Array.from({ length: Math.ceil(east - west) }, (_, i) => west + i) : [])]
      .filter((x) => x >= west && x <= east).sort((p, q) => p - q);
    return cuts.slice(1).flatMap((to, i) => {
      if (to - cuts[i] < 0.01) return [];
      let open = across(outline, (cuts[i] + to) / 2);
      for (const [a, b] of below.flatMap((m) => across(m.outline, (cuts[i] + to) / 2))) open = open.flatMap(([n, s]) => [[n, Math.min(s, a)] as const, [Math.max(n, b), s] as const]).filter(([n, s]) => s - n > 0.1);
      return open.map(([n, s]): Cover => [cuts[i], to, n, s, foot]);
    });
  });
  return boxes.filter(([w, e, n, s, y]) => Math.abs(y - stand((w + e) / 2, (n + s) / 2) - 3.2) < 1.3);
}

/** A hall as a Site for src/sites.ts. `rest` takes any other field of a Site, above all `footprints` and `clear`. */
export function hallSite(source: HallPlan, rest: Omit<GameSite, "name" | "build"> = {}): HallSite {
  const plan = hallPlan(source);
  // Outlines are plans, but where a stair ends and its walls with it depends on the ground.
  const ground = rest.grade?.(measured) ?? measured, still = hallOutlines(plan, ground);
  // A mapped outline can lie metres behind the wall as drawn, so whatever stands on the ground stops the walker too. Only the deck of a porch that steps lead onto stays open.
  const deck = ({ outline, roof }: Mass) => {
    const middle: Pt = [0, 1].map((i) => outline.reduce((sum, p) => sum + p[i], 0) / outline.length) as [number, number];
    return roof.kind === "flat" && still.steps.some(({ ring, height }) =>
      [...ring.filter((p) => inside(outline, ...p)), ...(inside(ring, ...middle) ? [middle] : [])].some((p) => Math.abs(height(...p) - roof.y) < 0.3));
  };
  // One that starts below the ground stands on it as well.
  const stands = ({ foot, outline }: Mass) => foot === undefined || outline.every(([x, z]) => foot < ground(x, z));
  const walls = rest.ownWalls ? [] : plan.masses.filter((mass) => stands(mass) && !deck(mass)).map(footing);
  return {
    name: plan.name,
    plan,
    ...rest,
    rings: [...(rest.rings ?? []), ...still.rings],
    low: [...(rest.low ?? []), ...still.low, ...walls],
    high: [...(rest.high ?? []), ...walls],
    hoods: rest.covers ? undefined : overhangs(plan, (x, z) => still.steps.reduce((y, { ring, height }) => (inside(ring, x, z) ? Math.max(y, height(x, z)) : y), ground(x, z))),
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
