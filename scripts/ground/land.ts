// Shared by the ground scripts: the measured grids, the mapped lines and simple shapes on a grid of whole metres.
import { districtParts } from "../../src/ground/boulderRoads.ts";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const folder = new URL("../../data/processed/boulder/", import.meta.url);
export const text = (name: string) => readFileSync(new URL(name, folder), "utf8");
export const json = (name: string) => JSON.parse(text(name));

export interface Scan {
  x0: number;
  z0: number;
  step: number;
  columns: number;
  rows: number;
  /** Metres, row by row from the north-west corner. */
  heights: Float32Array;
  /** 1 where the scan saw no ground, mostly under buildings. */
  filled: Uint8Array;
}

export function readScan(file = "ground.bin.gz"): Scan {
  const scan = "main-campus/scan/";
  const grid = json(scan + "ground.json").grids.find((g: { file: string }) => g.file === file);
  const { x0, z0, step, columns, rows } = grid;
  const open = (name: string) => {
    const raw = gunzipSync(readFileSync(new URL(scan + name, folder)));
    return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  };
  const steps = new Int16Array(open(file));
  const bits = new Uint8Array(open(grid.filled));
  const heights = new Float32Array(columns * rows),
    filled = new Uint8Array(columns * rows);
  for (let r = 0, i = 0; r < rows; r++) {
    let y = r ? Math.round(heights[i - columns] * 100) : 0;
    for (let c = 0; c < columns; c++, i++) {
      y += steps[i];
      heights[i] = y / 100;
      filled[i] = (bits[i >> 3] >> (7 - (i & 7))) & 1;
    }
  }
  return { x0, z0, step, columns, rows, heights, filled };
}

/** Bilinear height of a scan grid, held at its edges. */
export const sample = ({ x0, z0, step, columns, rows, heights }: Scan) => (x: number, z: number) => {
  const u = Math.min(columns - 1.001, Math.max(0, (x - x0) / step)),
    v = Math.min(rows - 1.001, Math.max(0, (z - z0) / step));
  const i = Math.floor(u),
    k = Math.floor(v) * columns + i;
  const a = heights[k] + (heights[k + 1] - heights[k]) * (u - i),
    b = heights[k + columns] + (heights[k + columns + 1] - heights[k + columns]) * (u - i);
  return a + (b - a) * (v - Math.floor(v));
};

export type Line = number[][];
export interface Way {
  id: number;
  line: Line;
  width: number;
  /** street, path or crossing. */
  kind: string;
  surface: string;
  bridge: boolean;
  tunnel: boolean;
  name: string;
}
/** Every mapped street and walk, once. The campus edge wins over the survey, and the survey over the districts. */
export function ways(): Way[] {
  const list: Way[] = [];
  const have = new Set<number>();
  const perimeter = json("main-campus/core/perimeter.json");
  const survey = json("main-campus/grounds/roads.geojson").features;
  const facts = new Map<number, any>(survey.map((f: any) => [Number(f.properties.osm_id.slice(4)), f.properties]));
  for (const { id, kind, width, line } of [...perimeter.roads, ...perimeter.walks]) {
    have.add(id);
    const p = facts.get(id) ?? {};
    list.push({ id, line, width, kind: kind === "crossing" ? "crossing" : kind === "walk" ? "path" : "street", surface: p.surface ?? "", bridge: !!p.bridge, tunnel: !!p.tunnel, name: p.name ?? "" });
  }
  const second = new Set<number>();
  for (const { geometry, properties: p } of survey) {
    const id = Number(p.osm_id.slice(4));
    if (have.has(id)) continue;
    second.add(id);
    const kind = p.footway === "crossing" ? "crossing" : p.class === "path" || p.class === "cycle" ? "path" : "street";
    list.push({ id, line: geometry.coordinates.map(([x, z]: number[]) => [x, z]), width: p.width_m, kind, surface: p.surface, bridge: !!p.bridge, tunnel: !!p.tunnel, name: p.name ?? "" });
  }
  for (const { id, kind, width, line } of json("districts/surfaces.json").streets) {
    if (have.has(id) || second.has(id)) continue;
    list.push({ id, line, width, kind: kind === "road" ? "street" : kind, surface: "", bridge: false, tunnel: false, name: "" });
  }
  return list.flatMap(districtParts);
}

export function toSegment(x: number, z: number, a: number[], b: number[]) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return { t, away: Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) };
}

/** Calls `visit` for each whole-metre point within `reach` of a line, with its distance and how far along it lies. */
export function nearLine(line: Line, reach: number, visit: (x: number, z: number, away: number, along: number) => void) {
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let z = Math.ceil(Math.min(a[1], b[1]) - reach); z <= Math.max(a[1], b[1]) + reach; z++)
      for (let x = Math.ceil(Math.min(a[0], b[0]) - reach); x <= Math.max(a[0], b[0]) + reach; x++) {
        const { t, away } = toSegment(x, z, a, b);
        if (away <= reach) visit(x, z, away, run + t * long);
      }
    run += long;
  }
  return run;
}
export const lengthOf = (line: Line) => line.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

export function inRing(ring: Line, x: number, z: number) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}
