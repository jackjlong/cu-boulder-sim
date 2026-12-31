import { ShapeUtils, Vector2 } from "three";
import fits from "../data/processed/boulder/districts/hillRoofs.json" with { type: "json" };
import { chapterHouses } from "./chapterHouses.ts";
import { ringOf, sites, surfaces } from "./districts.ts";
import { boulderRoads } from "./ground/boulderRoads.ts";
import { groundShrubs, groundTrees } from "./ground/trees.ts";
import { wallSite } from "./ground/walls.ts";
import { inside } from "./kit/plan.ts";
import { palette } from "./palette.ts";
import { nearSet, ringSet } from "./rings.ts";
import type { Elevation } from "./site.ts";
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";

type Point = [number, number, number];
/** `roof` is measured from the ground at the walls, for the older outlines of scripts/scan/hillHeights.py. */
type House = { id: number; ring: number[][]; height: number; levels: number; roof?: number[] };
export type HillFinish = "paint" | "boards" | "brick" | "sash" | "pair";
type Face = (color: number, a: Point, b: Point, c: Point, d?: Point, finish?: HillFinish) => void;
type Plane = (p: Vector2) => number;

// University Avenue, west to east. Approximate roof profiles from the
// county aerial and laser heights. Openings and unseen finishes are inferred.
type Profile = { height: number; rise: number; floors: number; wall: number; wing?: [number, number] };
const university = new Map<number, Profile>([
  [-2000945290, { height: 7.55, rise: 1.55, floors: 2, wall: 0xa3998b }], // 1002
  [-2000945370, { height: 7.75, rise: 0, floors: 3, wall: 0xc9ad94, wing: [3.65, 1] }], // 1012
  [-2000945420, { height: 9.7, rise: 2.8, floors: 2, wall: 0x968c80, wing: [9.45, 3] }], // 1036
  [-2000945150, { height: 10.25, rise: 3.24, floors: 2, wall: 0xe1ded5, wing: [6.45, 2] }], // 1038
  [-2000945440, { height: 9.8, rise: 2.75, floors: 2, wall: 0xd2bca0 }], // 1044
]);

// Wall colors of the chapters without a model of their own, from photographs. Their windows and doors are inferred.
const chapters = new Map<number, { wall: number; brick: boolean }>([
  [-19763555, { wall: palette.brick, brick: true }],
  [215702026, { wall: 0xd1b694, brick: true }],
  [329232018, { wall: 0xede6d4, brick: false }],
]);

/** Gathers the things whose line comes within 110 m of a point, once for each square of that size. */
function nearby<T extends { line: number[][] }, S>(things: T[], gather: (near: T[]) => S) {
  const squares = new Map<number, T[]>(), at = (v: number) => Math.floor(v / 110), gathered = new Map<number, S>();
  for (const thing of things) {
    const [xs, zs] = [0, 1].map((k) => thing.line.map((p) => p[k]));
    for (let i = at(Math.min(...xs)) - 1; i <= at(Math.max(...xs)) + 1; i++)
      for (let j = at(Math.min(...zs)) - 1; j <= at(Math.max(...zs)) + 1; j++) {
        const key = i * 4096 + j, square = squares.get(key);
        if (square) square.push(thing);
        else squares.set(key, [thing]);
      }
  }
  return (x: number, z: number) => {
    const key = at(x) * 4096 + at(z);
    if (!gathered.has(key)) gathered.set(key, gather(squares.get(key) ?? []));
    return gathered.get(key)!;
  };
}

// East of 12th Street the wider districts go on. They give alleys and drives a width of 5 m.
const streets = nearby([
  ...boulderRoads.map(({ line, class: kind }) => ({ line, alley: kind === "Alley" })),
  ...surfaces.streets.filter(({ kind, line: [[x, z]] }) => kind === "road" && x < 1200 && Math.abs(z) < 1200)
    .map(({ line, width }) => ({ line, alley: width <= 5 })),
].flatMap(({ line, alley }) => line.slice(1).map(([x, z], i) => {
  const [a, b] = line[i], dx = x - a, dz = z - b;
  return { line: line.slice(i, i + 2), a, b, dx, dz, span: dx * dx + dz * dz, alley };
})), (near) => near);

const plans = nearby([...[...sites, ...coreBuildings].map(({ ring }) => ringOf(ring as number[][])), ...wallSite.low!]
  .map((ring) => ({ ring, line: ring.map(({ x, z }) => [x, z]) })), (near) => ringSet(near.map(({ ring }) => ring)));
const plants = nearSet([...groundTrees(), ...groundShrubs()]);
/** Whether a step in front of a wall is taken by a building, a garden wall or a plant. */
function crowded([{ x, y }]: Vector2[]) {
  const built = plans(x, y);
  return (u: number, v: number) => built(u, v, 0.4) || plants.near(u, v, 0.7);
}

// Look for a public street in front of a long enough wall. Small detached
// garages favour an alley. The short end of a deep corner lot usually faces out.
// A chapter house faces the place where its visitors arrive.
function frontage(id: number, outline: Vector2[], garage: boolean, north: boolean, taken: ReturnType<typeof crowded>) {
  let best = Infinity, front = 0;
  const stop = chapterHouses.find((house) => house.id === id);
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length], length = a.distanceTo(b);
    if (length < 2) continue;
    const x = (a.x + b.x) / 2, z = (a.y + b.y) / 2;
    const nx = (b.y - a.y) / length, nz = (a.x - b.x) / length;
    if (north ? nz > -0.95 : taken(x + nx * 1.2, z + nz * 1.2)) continue;
    const depth = Math.max(...outline.map(p => (x - p.x) * nx + (z - p.y) * nz));
    const prefer = Math.min(8, length) + Math.min(20, depth);
    for (const road of stop ? [{ a: stop.x, b: stop.z, dx: 0, dz: 0, span: 1, alley: false }] : streets(x, z)) {
      if (road.alley && !garage) continue;
      const u = road.a - x, v = road.b - z;
      const t = Math.min(1, Math.max(0, -(u * road.dx + v * road.dz) / road.span));
      const dx = u + road.dx * t, dz = v + road.dz * t;
      const along = dx * nx + dz * nz;
      if (along < 0 || along > 110) continue;
      const score = along + 2 * Math.abs(dx * nz - dz * nx) - prefer - (road.alley ? 7 : 0);
      if (score < best) { best = score; front = i; }
    }
  }
  return front;
}

// Clip each surveyed triangle and wall segment to the part under this
// roof plane. Even an L or U plan keeps its open corners, right up to the ridge.
function under(points: Vector2[], plane: Plane, roof: Plane[], closed: boolean) {
  for (const other of roof) {
    if (other === plane || !points.length) continue;
    const out: Vector2[] = [];
    let a = closed ? points[points.length - 1] : points[0], da = other(a) - plane(a);
    for (const b of points) {
      const db = other(b) - plane(b);
      if (da * db < 0) out.push(a.clone().lerp(b, da / (da - db)));
      if (db >= 0) out.push(b);
      a = b;
      da = db;
    }
    points = out;
  }
  return points;
}

// The scan locates the actual ridge, including peaks offset from the centre
// of the plan. Only hips have a finite half-length and two sloping ends.
const measured: Record<string, number[]> = fits;
function planes([top, pitch, bearing, x, z, half]: number[]): Plane[] {
  if (!pitch) return [() => top];
  const angle = bearing * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const across = (p: Vector2) => (p.y - z) * c - (p.x - x) * s;
  const along = (p: Vector2) => (p.x - x) * c + (p.y - z) * s;
  const roof: Plane[] = [p => top - pitch * across(p), p => top + pitch * across(p)];
  if (half !== undefined) roof.push(p => top - pitch * (along(p) - half), p => top + pitch * (along(p) + half));
  return roof;
}

// Keep the City outlines independent of the inferred finishes and openings.
export function hillHome(site: House, ground: Elevation, face: Face) {
  const { id, ring } = site, plan = university.get(id);
  const outline = ring.map(([x, z]) => new Vector2(x, z));
  if (ShapeUtils.isClockWise(outline)) outline.reverse();
  const grades = ring.map(([x, z]) => ground(x, z)), low = Math.min(...grades), high = Math.max(...grades);
  const grade = Math.max((low + high) / 2, high - 0.85);
  if (!plan?.wing) return block(site, outline, ground, face, grade, low, plan);

  // Split at the two re-entrant corners of 1038, the deck of 1012 or
  // the roof break at 1036. Both pieces share one wall and one grade.
  const split = (i: number, z: number) => {
    const a = outline[i], b = outline[i + 1];
    outline.splice(i + 1, 0, a.clone().lerp(b, (z - a.y) / (b.y - a.y)));
  };
  let start = 2, end = 5;
  if (id === -2000945370) {
    split(0, outline[3].y);
    start = 1; end = 4;
  } else if (id === -2000945420) {
    split(9, -170);
    split(3, -170);
    start = 4; end = 11;
  }
  const back = outline.slice(start, end + 1);
  outline.splice(start + 1, end - start - 1);
  const [height, floors] = plan.wing;
  block(site, outline, ground, face, grade, low, plan, start);
  block(site, back, ground, face, grade, low, { ...plan, height, floors, rise: 0 }, back.length - 1);
}

function block(site: House, outline: Vector2[], ground: Elevation, face: Face, grade: number, low: number,
  plan?: Profile, join?: number) {
  const { id, levels, roof: scan } = site, height = plan?.height ?? site.height;
  const area = ShapeUtils.area(outline);
  const garage = !plan && levels === 1 && area < 66;
  // On smaller lots a steep roof can hold the third storey.
  const estimated = plan?.floors ?? (levels === 3 && height < 11.2 && area < 260 ? 2 : levels);
  // The City numbers its buildings by tens. The older outlines count in ones.
  const seed = Math.imul(id < 0 ? Math.floor(-id / 10) : id, 0x9e3779b1) >>> 0;
  const coat = chapters.get(id);
  // The hotels, flats and shops among the older outlines are too big for boards. Their brick is a guess.
  const tone = scan && (area > 900 || levels > 4) ? [0, 1, 7][seed % 3] : seed % 9;
  const wall = plan?.wall ?? coat?.wall ?? [palette.brick, 0x9b5943, 0xede6d4, 0xb69778, 0xd1b694, 0x8d9e96, 0x9daab2, 0xb5785b, 0xd6cbb9][tone];
  const brick = plan ? id === -2000945370 : coat?.brick ?? (tone < 2 || tone === 7);
  const finish = brick ? "brick" : "boards";
  const trim = plan ? 0xece5d8 : seed % 9 === 2 ? 0x495953 : [palette.limestone, 0xeee6d8, 0xe3d9c2][(seed >>> 9) % 3];
  const cap = plan ? 0x696461 : [0x514642, 0x625d57, 0x484748, 0x735344][(seed >>> 15) % 4];
  const door = [palette.pine, 0x753732, 0x584236, 0x344956][(seed >>> 4) % 4];
  const taken = crowded(outline), front = frontage(id, outline, garage, !!plan, taken);
  const origin = outline[front], across = outline[(front + 1) % outline.length].clone().sub(origin).normalize();
  let rear = -1, far = 0;
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    const depth = across.cross(a.clone().sub(origin));
    if (!garage && depth > far && across.dot(a.clone().sub(b)) > 2.4) { rear = i; far = depth; }
  }
  const foundation = grade + (garage ? 0.2 : 0.44);
  const peak = grade + height;
  const axis = new Vector2();
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    if (a.distanceToSquared(b) > axis.lengthSq()) axis.subVectors(b, a);
  }
  axis.normalize();
  const sides = [axis, new Vector2(-axis.y, axis.x)].map(n => {
    const values = outline.map(p => p.dot(n));
    const min = Math.min(...values), max = Math.max(...values);
    return { n, min, max, span: max - min };
  }).sort((a, b) => a.span - b.span);
  const width = sides[0].span;
  const center = new Vector2();
  for (const { min, max, n } of sides) center.addScaledVector(n, (min + max) / 2);
  const fit = plan ? undefined : scan && scan.length > 1 ? [grade + scan[0], ...scan.slice(1)] : measured[id];
  const hip = fit ? fit.length === 6 : !!plan || (((seed >>> 7) % 3 === 0 || area > 340) && inside(site.ring as [number, number][], center.x, center.y));
  const guess = plan ? plan.rise : levels > 3 || area > 650 ? 0 :
    Math.max(0, Math.min(width * (garage ? 0.25 : 0.32), height - estimated * 2.68 - 0.22, 4.2));
  const roof: Plane[] = fit ? planes(fit) : guess ? sides.slice(0, hip ? 2 : 1).flatMap(({ n, min, max }) => [
    (p: Vector2) => peak - guess + (p.dot(n) - min) * 2 * guess / width,
    (p: Vector2) => peak - guess + (max - p.dot(n)) * 2 * guess / width,
  ]) : [() => peak];
  const eave = fit ? Math.min(...outline.flatMap(p => roof.map(plane => plane(p)))) : peak - guess;
  const floors = fit ? Math.max(1, Math.round((eave - grade) / 3.1)) : estimated;
  const story = (eave - grade) / floors;
  const triangles = ShapeUtils.triangulateShape(outline, []);
  for (const plane of roof) {
    const top = (p: Vector2): Point => [p.x, plane(p), p.y];
    for (const tri of triangles) {
      const part = under(tri.map(i => outline[i]), plane, roof, true);
      for (let k = 2; k < part.length; k++) {
        if (Math.abs(ShapeUtils.area([part[0], part[k], part[k - 1]])) < 1e-7) continue;
        face(cap, top(part[0]), top(part[k]), top(part[k - 1]), undefined, "paint");
      }
    }
  }

  // The survey trims buildings back 10 cm at the kerb. Shorten the
  // overhang at tight corners and along alleys. The walls stay on the ring.
  const street = boulderRoads[0].survey.depthAt;
  const overhang = roof.length > 1 && !garage && outline.length <= 20;
  const rim = outline.map((a, i) => {
    if (!overhang) return a;
    const prev = a.clone().sub(outline[(i + outline.length - 1) % outline.length]);
    const next = outline[(i + 1) % outline.length].clone().sub(a);
    const reach = Math.min(0.43, prev.length() * 0.3, next.length() * 0.3, -street(a.x, a.y) * 0.72);
    const out = prev.normalize().add(next.normalize()).normalize();
    return new Vector2(a.x + out.y * reach, a.y - out.x * reach);
  });
  for (const [i, a] of outline.entries()) {
    const j = (i + 1) % outline.length, b = outline[j], length = a.distanceTo(b);
    const at = (p: Vector2, y: number): Point => [p.x, y, p.y];
    face(0x978b7e, at(a, low - 3), at(b, low - 3), at(b, foundation), at(a, foundation), "paint");
    for (const plane of roof) {
      const [l, r] = under([a, b], plane, roof, false);
      if (!r || l.distanceTo(r) < 0.00001) continue;
      const h = plane(l), k = plane(r);
      face(wall, at(l, foundation), at(r, foundation), at(r, k - 0.18), at(l, h - 0.18), finish);
      const outer = (p: Vector2) => rim[i].clone().lerp(rim[j], a.distanceTo(p) / length);
      const u = outer(l), v = outer(r);
      if (overhang) {
        face(cap, at(l, h), at(r, k), at(v, k), at(u, h), "paint");
        face(trim, at(l, h - 0.18), at(r, k - 0.18), at(v, k - 0.18), at(u, h - 0.18), "paint");
      }
      face(trim, at(u, h - 0.18), at(v, k - 0.18), at(v, k), at(u, h), "paint");
    }

    if (length < 2 || i === join) continue;
    const dx = (b.x - a.x) / length, dz = (b.y - a.y) / length;
    const point = (u: number, y: number, d: number): Point => [a.x + u * dx + d * dz, y, a.y + u * dz - d * dx];
    const panel = (ink: number, u: number, w: number, y: number, h: number, d: number, kind: HillFinish = "paint") =>
      face(ink, point(u - w / 2, y, d), point(u + w / 2, y, d), point(u + w / 2, y + h, d), point(u - w / 2, y + h, d), kind);
    const here = (u: number) => ground(a.x + u * dx, a.y + u * dz);
    const entry = front === i, back = rear === i && (!plan?.wing || join === outline.length - 1);
    if ((entry || back) && finish === "boards") {
      for (const u of [0.08, length - 0.08]) {
        const top = Math.min(...roof.map(plane => plane(a.clone().lerp(b, u / length))));
        panel(trim, u, 0.16, foundation, top - foundation - 0.23, 0.021);
      }
    }
    const gallery = dx < -0.98 && id === -2000945370 && length > 15 ? 1 : id === -2000945420 && back ? 2 : Infinity;
    if (gallery < floors) {
      // Stacked galleries behind 1012 and the railed upper landing of 1036.
      const d = gallery === 1 ? 1.35 : 1.1;
      for (let level = gallery; level < floors; level++) {
        const y = grade + story * level;
        face(0x746b62, point(0, y, 0), point(length, y, 0), point(length, y, d), point(0, y, d), "paint");
        panel(trim, length / 2, length, y - 0.17, 0.17, d);
        for (let j = 0; j <= 8; j++) panel(0x504945, length * j / 8, 0.067, y, 1.07, d);
        for (let k = 1; k <= 5; k++) {
          const rail = y + k * 0.205;
          panel(0x504945, length / 2, length, rail, 0.043, d + 0.02);
          for (const u of [0, length]) face(0x504945, point(u, rail, 0), point(u, rail, d),
            point(u, rail + 0.043, d), point(u, rail + 0.043, 0), "paint");
        }
      }
    }
    const bays = garage ? 1 : Math.max(1, Math.round(length / (3.08 + (seed >>> 20) % 4 * 0.28)));
    const spacing = length / bays;
    // A door that would open onto a wall or a tree moves along its side to the nearest free place, or stays away.
    const first = entry ? Math.floor((bays - ((seed >>> 3) % 2)) / 2) : 0;
    const doorway = entry || back ? [...Array(bays).keys()].sort((a, b) => Math.abs(a - first) - Math.abs(b - first)).find((bay) =>
      garage || [0.5, 1.5].every((d) => { const [x, , z] = point(spacing * (bay + 0.5), 0, d); return !taken(x, z); })) : undefined;
    for (let bay = 0; bay < bays; bay++) {
      const u = spacing * (bay + 0.5);
      const opening = bay === doorway;
      if (opening) {
        const y = here(u);
        const w = garage ? Math.min(length - 0.6, length > 5.8 ? 4.8 : 2.65) : 1.06;
        const lintel = Math.min(...[u - w / 2, u + w / 2].flatMap(t =>
          roof.map(plane => plane(a.clone().lerp(b, t / length)))));
        const h = Math.min(2.24, lintel - y - 0.35);
        if (h < 1.55) continue;
        panel(trim, u, w + 0.26, y - 0.45, h + 0.57, 0.035);
        panel(garage ? 0xb6af9e : door, u, w, y - 0.45, h + 0.45, 0.056);
        if (garage) {
          for (let k = 1; k <= 4; k++) panel(0x78746d, u, w, y + k * h / 5, 0.038, 0.07);
        } else {
          panel(palette.glass, u, 0.72, y + h - 0.92, 0.74, 0.077, "pair");
          panel(palette.bark, u + 0.39, 0.09, y + 0.93, 0.16, 0.084);
          const half = Math.min(spacing / 2 - 0.12, back ? 0.96 : 1.36);
          const base = y + h + 0.1, depth = back ? 0.78 : 1.28;
          const [x, , z] = point(u, 0, 0);
          if (base + 0.48 < eave - 0.18 && street(x, z) < -Math.hypot(half, depth)) {
            // A wall-mounted hood leaves the collision outline and path clear.
            const corner = (s: number, d: number, up: number) => point(u + s * half, base + up, d);
            const l = corner(-1, depth, 0.14), r = corner(1, depth, 0.14);
            const left = corner(-1, 0, 0.46), right = corner(1, 0, 0.46);
            face(cap, left, right, r, l, "paint");
            face(trim, corner(-1, depth, 0), corner(1, depth, 0), r, l, "paint");
            face(trim, corner(-1, depth, 0), corner(1, depth, 0), corner(1, 0, 0), corner(-1, 0, 0), "paint");
            for (const s of [-1, 1])
              face(trim, corner(s, depth, 0), corner(s, 0, 0), s < 0 ? left : right, s < 0 ? l : r, "paint");
          } else panel(trim, u, Math.min(1.72, spacing - 0.1), base, 0.12, 0.082);
        }
      }
      if (garage && (entry || length < 5.5 || i % 2)) continue;
      for (let level = opening ? 1 : 0; level < floors; level++) {
        if (level >= gallery && bay % 3 === 0) {
          const y = grade + story * level;
          panel(trim, u, 1.18, y, 2.24, 0.03);
          panel(door, u, 1.02, y, 2.16, 0.052);
          panel(palette.glass, u, 0.83, y + 0.56, 1.48, 0.07, "sash");
          continue;
        }
        const y = grade + story * level + (garage ? 1.27 : 0.9);
        const h = garage ? 0.64 : Math.min(1.63, story - 1.38);
        if (h < 0.55 || y < here(u) + 0.15 || y + h + 0.23 > eave) continue;
        const pair = !garage && spacing > 2.78 && (entry ? seed % 3 !== 1 || level === 0 : (seed + bay + i) % 5 === 0);
        const w = pair ? 1.86 : 1.08 + (seed % 3) * 0.08;
        const light = Math.imul(seed + bay + i * 37 + level * 91, 0x9e3779b1) >>> 30;
        const glass = [palette.glass, 0x334659, 0x71808a, 0x3b4d5e][light];
        panel(glass, u, w, y, h, 0.049, pair ? "pair" : "sash");
        if (entry || back) {
          panel(trim, u, w + 0.17, y - 0.09, h + 0.18, 0.03);
          panel(trim, u, w + 0.32, y - 0.12, 0.11, 0.086);
          if (!plan && spacing > w + 1.1 && seed % 3 === 1)
            for (const side of [-1, 1]) panel(door, u + side * (w / 2 + 0.28), 0.32, y, h, 0.05);
        }
      }
    }
    // Small attic light where the ridge clears the top storey on a gable end.
    const mid = a.clone().lerp(b, 0.5);
    const clearance = Math.min(...roof.map(plane => plane(mid))) - eave;
    if (!hip && clearance > 1.55 && Math.abs(roof[0](a) - roof[0](b)) > 1.5) {
      const pair = length > 5 && clearance > 2.34;
      const w = pair ? 1.68 : 0.78, h = pair ? 1.18 : 0.7;
      panel(trim, length / 2, w + 0.17, eave + 0.1, h + 0.18, 0.03);
      panel(palette.glass, length / 2, w, eave + 0.19, h, 0.052, pair ? "pair" : "sash");
    }
  }
}
