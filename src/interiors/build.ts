import { BufferAttribute, BufferGeometry, Matrix4, ShapeUtils, Sphere, Vector2, Vector3 } from "three";
import { Shapes, type P3, type Stop } from "./collider.ts";
import type { Space } from "./interior.ts";
import { MOST_SKINS, skinRow, type Skin } from "./skins.ts";

export type Flat = readonly [u: number, v: number];
/** A rectangle on a wall: along it from and to, height from and to. */
export type Hole = readonly [from: number, to: number, low: number, high: number];

/** A flat piece of wall, floor or ceiling with its own part of the light picture. */
export interface Chart {
  origin: P3;
  u: P3;
  v: P3;
  /** Size in texels, without the border. */
  wide: number;
  high: number;
  /** Texels per metre. */
  density: number;
  /** Where the inner corner lies in the picture. Set by `pack`. */
  x: number;
  y: number;
  /** First corner and corner count in the section's lit surface. */
  first: number;
  count: number;
  section: Section;
}

/** A light. The baker treats it as a rectangle that shines along `normal`. */
export interface Lamp {
  middle: P3;
  u: P3;
  v: P3;
  /** Brightness times area, in square metres of sunlit white card. */
  power: number;
  color: readonly [number, number, number];
}

interface Soup {
  position: number[];
  normal: number[];
  skin: number[];
  uv: number[];
}
const soup = (): Soup => ({ position: [], normal: [], skin: [], uv: [] });

/** A picture drawn on a canvas: a sign, a mat, a wall painting. */
export interface Art {
  wide: number;
  high: number;
  draw(ctx: CanvasRenderingContext2D, wide: number, high: number): void;
  x: number;
  y: number;
}

/** Part of a building that is drawn or hidden as a whole. */
export class Section {
  readonly lit = soup();
  readonly loose = soup();
  readonly glass = soup();
  readonly art = soup();
  readonly name: string;
  /** The space that polished floors reflect: a box and the point it is seen from. */
  readonly room: Space;
  readonly eye: P3;
  constructor(name: string, room: Space, eye?: P3) {
    this.name = name;
    this.room = room;
    this.eye = eye ?? [(room[0] + room[1]) / 2, room[2] + 1.4, (room[4] + room[5]) / 2];
  }
}

const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (o: P3, u: P3, s: number, v: P3, t: number): P3 => [
  o[0] + u[0] * s + v[0] * t,
  o[1] + u[1] * s + v[1] * t,
  o[2] + u[2] * s + v[2] * t,
];
export const rect = (a0: number, a1: number, b0: number, b1: number): Flat[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];

const isRect = (ring: readonly Vector2[]) =>
  ring.length === 4 && ring.every((c, i) => Math.abs(c.x - ring[(i + 1) % 4].x) < 1e-9 !== Math.abs(c.y - ring[(i + 1) % 4].y) < 1e-9);

/** Triangles of a rectangle with rectangular holes, or nothing for other shapes. */
function strips(outline: readonly Vector2[], holes: readonly (readonly Vector2[])[]) {
  if (!isRect(outline) || !holes.every(isRect)) return undefined;
  const span = (ring: readonly Vector2[]) => [Math.min(...ring.map((c) => c.x)), Math.max(...ring.map((c) => c.x)), Math.min(...ring.map((c) => c.y)), Math.max(...ring.map((c) => c.y))];
  const [x0, x1, y0, y1] = span(outline);
  const gaps = holes.map(span);
  const edges = [...new Set([x0, x1, ...gaps.flatMap(([a, b]) => [a, b])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  const faces: Vector2[][] = [];
  for (let i = 1; i < edges.length; i++) {
    const [a, b] = [edges[i - 1], edges[i]];
    let y = y0;
    const put = (top: number) => {
      if (top - y < 1e-6 || b - a < 1e-6) return;
      const c = [new Vector2(a, y), new Vector2(b, y), new Vector2(b, top), new Vector2(a, top)];
      faces.push([c[0], c[1], c[2]], [c[0], c[2], c[3]]);
    };
    for (const [, , low, high] of gaps.filter((g) => g[0] < b - 1e-9 && g[1] > a + 1e-9).sort((p, q) => p[2] - q[2])) {
      put(Math.min(low, y1));
      y = Math.max(y, high);
    }
    put(y1);
  }
  return faces;
}

/** Texels per metre of the light picture. */
const DENSITY = 7;
const BORDER = 2;
export const LIGHT_WIDTH = 1024;
export const ART_SIZE = 2048;

const p = new Vector3();
const n = new Vector3();

/** Collects the surfaces, lamps and collision of one building. See docs/DEVELOPMENT.md. */
export class Builder {
  readonly shapes = new Shapes();
  readonly sections: Section[] = [];
  readonly charts: Chart[] = [];
  readonly lamps: Lamp[] = [];
  readonly arts: Art[] = [];
  readonly skins: Skin[] = [];
  private section!: Section;
  private readonly rows = new Map<Skin, number>();

  /** Start a part of the building. Everything that follows belongs to it. */
  enter(name: string, room: Space, eye?: P3) {
    this.section = new Section(name, room, eye);
    this.sections.push(this.section);
    return this.section;
  }
  /** Go back to a part that was started before. */
  resume(section: Section) {
    this.section = section;
  }

  private row(skin: Skin) {
    let row = this.rows.get(skin);
    if (row === undefined) {
      row = this.skins.push(skin) - 1;
      if (row >= MOST_SKINS) throw new Error("Too many skins");
      this.rows.set(skin, row);
    }
    return row;
  }

  /** A flat surface with an outline and holes, measured along `u` and `v` from `origin`. It faces along u x v. */
  panel(skin: Skin, origin: P3, u: P3, v: P3, outline: readonly Flat[], holes: readonly (readonly Flat[])[] = [], { density = DENSITY, stop }: { density?: number; stop?: Stop } = {}) {
    const flat = (ring: readonly Flat[]) => ring.map(([a, b]) => new Vector2(a, b));
    const contour = flat(outline);
    const inner = holes.map(flat);
    if (ShapeUtils.isClockWise(contour)) contour.reverse();
    for (const ring of inner) if (!ShapeUtils.isClockWise(ring)) ring.reverse();
    const corners = [contour, ...inner].flat();
    const low = new Vector2(Infinity, Infinity);
    const high = new Vector2(-Infinity, -Infinity);
    for (const c of contour) {
      low.min(c);
      high.max(c);
    }
    const out = this.section.lit;
    const normal = cross(u, v);
    const id = this.row(skin);
    const chart: Chart = {
      origin: along(origin, u, low.x, v, low.y),
      u,
      v,
      density,
      wide: Math.max(2, Math.ceil((high.x - low.x) * density)),
      high: Math.max(2, Math.ceil((high.y - low.y) * density)),
      x: 0,
      y: 0,
      first: out.position.length / 3,
      count: 0,
      section: this.section,
    };
    const faces = strips(contour, inner) ?? ShapeUtils.triangulateShape(contour, inner).map((face) => face.map((i) => corners[i]));
    for (const face of faces) {
      const points = face.map((c) => along(origin, u, c.x, v, c.y));
      for (let k = 0; k < 3; k++) {
        const c = face[k];
        out.position.push(...points[k]);
        out.normal.push(...normal);
        out.skin.push(id);
        // In texels from the inner corner. `pack` turns them into picture coordinates.
        out.uv.push(((c.x - low.x) / (high.x - low.x)) * chart.wide, ((c.y - low.y) / (high.y - low.y)) * chart.high);
      }
      if (stop) this.shapes.face(stop, points);
    }
    chart.count = out.position.length / 3 - chart.first;
    this.charts.push(chart);
  }

  floor(skin: Skin, x0: number, x1: number, z0: number, z1: number, y: number, holes: readonly (readonly Flat[])[] = [], density?: number) {
    this.panel(skin, [0, y, 0], [1, 0, 0], [0, 0, -1], rect(x0, x1, -z1, -z0), holes.map((ring) => ring.map(([x, z]) => [x, -z] as const)), { stop: "floor", density });
  }
  ceiling(skin: Skin, x0: number, x1: number, z0: number, z1: number, y: number, holes: readonly (readonly Flat[])[] = [], density = 4) {
    this.panel(skin, [0, y, 0], [1, 0, 0], [0, 0, 1], rect(x0, x1, z0, z1), holes, { stop: "lid", density });
  }
  /** An upright wall at a fixed x or z. `face` is 1 when its front looks toward higher coordinates. */
  wall(skin: Skin, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, low: number, high: number, holes: readonly Hole[] = [], { stop = "wall", density }: { stop?: Stop | null; density?: number } = {}) {
    // Seen from the front, u runs to the right.
    const side = axis === "z" ? face : -face;
    const origin: P3 = axis === "z" ? [0, 0, at] : [at, 0, 0];
    const u: P3 = axis === "z" ? [side, 0, 0] : [0, 0, side];
    const flip = ([a, b, c, d]: Hole) => (side > 0 ? rect(a, b, c, d) : rect(-b, -a, c, d));
    this.panel(skin, origin, u, [0, 1, 0], flip([from, to, low, high]), holes.map(flip), { stop: stop ?? undefined, density });
  }
  /** The four inner faces of a hole through a wall. Leave out the sill for a doorway. */
  reveal(skin: Skin, axis: "x" | "z", at0: number, at1: number, [from, to, low, high]: Hole, sill = true) {
    const [a, b] = at0 < at1 ? [at0, at1] : [at1, at0];
    const other = axis === "x" ? "z" : "x";
    this.wall(skin, other, from, 1, a, b, low, high);
    this.wall(skin, other, to, -1, a, b, low, high);
    const [x0, x1, z0, z1] = axis === "x" ? [a, b, from, to] : [from, to, a, b];
    this.ceiling(skin, x0, x1, z0, z1, high);
    if (!sill) return;
    this.panel(skin, [0, low, 0], [1, 0, 0], [0, 0, -1], rect(x0, x1, -z1, -z0), [], { stop: "wall" });
    // Nobody jumps into a window. The way out of its niche could lead through the glass.
    for (const at of [at0, at1]) this.shapes.fence("block", axis === "x" ? [[at, low, from], [at, low, to]] : [[from, low, at], [to, low, at]], high - low);
  }

  /** Add a loose shape: furniture, rails, lamps. The room's light grid lights it. */
  add(skin: Skin, shape: BufferGeometry, place?: Matrix4, into: "loose" | "glass" = "loose") {
    const out = this.section[into];
    const flat = shape.index ? shape.toNonIndexed() : shape;
    const id = this.row(skin);
    const { position, normal } = flat.attributes;
    const mirrored = place ? place.determinant() < 0 : false;
    for (let i = 0; i < position.count; i++) {
      const k = mirrored ? i - (i % 3) + [0, 2, 1][i % 3] : i;
      p.fromBufferAttribute(position, k);
      n.fromBufferAttribute(normal, k);
      if (place) {
        p.applyMatrix4(place);
        n.transformDirection(place);
      }
      out.position.push(p.x, p.y, p.z);
      out.normal.push(n.x, n.y, n.z);
      out.skin.push(id);
      out.uv.push(0, 0);
    }
  }
  /** A flat loose polygon with its corners counter-clockwise from the front. */
  face(skin: Skin, corners: readonly P3[], into: "loose" | "glass" | "art" = "loose", uv?: readonly Flat[]) {
    const out = this.section[into];
    const id = this.row(skin);
    const a = new Vector3(...corners[0]);
    n.set(...corners[1]).sub(a).cross(p.set(...corners[2]).sub(a)).normalize();
    for (let i = 2; i < corners.length; i++)
      for (const k of [0, i - 1, i]) {
        out.position.push(...corners[k]);
        out.normal.push(n.x, n.y, n.z);
        out.skin.push(id);
        out.uv.push(...(uv?.[k] ?? [0, 0]));
      }
  }
  /** A loose box. `skip` lists faces that nobody sees: w e d u n s for west, east, down, up, north, south. */
  box(skin: Skin, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, { skip = "", stop, into = "loose" }: { skip?: string; stop?: Stop; into?: "loose" | "glass" } = {}) {
    const put = (key: string, corners: P3[]) => !skip.includes(key) && this.face(skin, corners, into);
    put("w", [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    put("e", [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    put("d", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    put("u", [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    put("n", [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    put("s", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    // Furniture is as tall as in `Piece.block`. Who jumped onto a low bench would land in it, and could leave through the wall behind.
    if (stop) this.shapes.box(stop, x0, x1, y0, stop === "block" ? Math.max(y1, y0 + 1.6) : y1, z0, z1);
  }
  /** A lamp: a glowing rectangle that faces along u x v. */
  lamp(skin: Skin, middle: P3, u: P3, v: P3, power: number, color: readonly [number, number, number] = [1, 0.95, 0.87], drawn = true) {
    const c = (s: number, t: number) => along(middle, u, s, v, t);
    if (drawn) this.face(skin, [c(-0.5, -0.5), c(0.5, -0.5), c(0.5, 0.5), c(-0.5, 0.5)]);
    this.lamps.push({ middle, u, v, power, color });
  }
  /** A picture on a wall or floor. `u` and `v` give its full width and height. `sharp` is pixels per metre. */
  picture(skin: Skin, middle: P3, u: P3, v: P3, sharp: number, draw: Art["draw"]) {
    const size = (a: P3) => Math.max(4, Math.round(Math.hypot(...a) * sharp));
    const art: Art = { wide: size(u), high: size(v), draw, x: 0, y: 0 };
    this.arts.push(art);
    const c = (s: number, t: number) => along(middle, u, s, v, t);
    const id = this.arts.length - 1;
    // The art's number travels in the whole part of the coordinate until `pack` runs.
    this.face(skin, [c(-0.5, -0.5), c(0.5, -0.5), c(0.5, 0.5), c(-0.5, 0.5)], "art", [[id, 0], [id + 0.5, 0], [id + 0.5, 1], [id, 1]]);
  }

  /** Find a place in the light picture for every chart. The same rooms always give the same picture. */
  pack() {
    const place = (items: { x: number; y: number; w: number; h: number }[], width: number, gap: number) => {
      let x = 0;
      let y = 0;
      let tall = 0;
      for (const item of [...items].sort((a, b) => b.h - a.h || b.w - a.w)) {
        if (x + item.w + gap > width) {
          x = 0;
          y += tall;
          tall = 0;
        }
        item.x = x + gap / 2;
        item.y = y + gap / 2;
        x += item.w + gap;
        tall = Math.max(tall, item.h + gap);
      }
      return y + tall;
    };
    const boxes = this.charts.map((chart) => ({ x: 0, y: 0, w: chart.wide, h: chart.high, chart }));
    const height = Math.ceil(place(boxes, LIGHT_WIDTH, BORDER * 2) / 64) * 64;
    for (const { x, y, chart } of boxes) {
      chart.x = x;
      chart.y = y;
      const { uv } = chart.section.lit;
      for (let i = chart.first; i < chart.first + chart.count; i++) {
        uv[i * 2] = (x + uv[i * 2]) / LIGHT_WIDTH;
        uv[i * 2 + 1] = (y + uv[i * 2 + 1]) / height;
      }
    }
    const drawn = this.arts.map((art) => ({ x: 0, y: 0, w: art.wide, h: art.high, art }));
    if (place(drawn, ART_SIZE, 4) > ART_SIZE) throw new Error("The signs do not fit their picture");
    for (const { x, y, art } of drawn) [art.x, art.y] = [x, y];
    for (const { art: out } of this.sections)
      for (let i = 0; i < out.uv.length; i += 2) {
        const art = this.arts[Math.floor(out.uv[i])];
        const s = (out.uv[i] % 1) * 2;
        out.uv[i] = (art.x + s * art.wide) / ART_SIZE;
        out.uv[i + 1] = (art.y + (1 - out.uv[i + 1]) * art.high) / ART_SIZE;
      }
    return height;
  }
}

/** Turn collected corners into a drawable shape and let go of the lists. */
export function geometryOf({ position, normal, skin, uv }: Soup, withUv: boolean) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("skin", new BufferAttribute(new Float32Array(skin), 1));
  if (withUv) geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.boundingSphere = new Sphere();
  geometry.computeBoundingSphere();
  return geometry;
}

/** A short name for everything the baked light depends on. The baker writes it beside its pictures. */
export function bakeKey({ sections, lamps, skins }: Builder) {
  let hash = 2166136261;
  const add = (n: number) => (hash = Math.imul(hash ^ Math.round(n * 1000), 16777619));
  for (const { lit, loose } of sections) for (const soup of [lit, loose]) for (const list of [soup.position, soup.uv, soup.skin]) for (const n of list) add(n);
  for (const { middle, u, v, power, color } of lamps) for (const n of [...middle, ...u, ...v, power, ...color]) add(n);
  // The light is that of the day, also for a window that goes dark at night.
  for (const skin of skins) for (const row of skinRow({ ...skin, sky: false })) for (const n of row) add(n);
  return (hash >>> 0).toString(16);
}
