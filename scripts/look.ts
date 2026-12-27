// Draw halls on the processor, with no browser and no graphics chip.
//   npm run look -- hale
//   npm run look -- hale norlin
//   npm run look -- quad
//   npm run look -- hale --far
//   npm run look -- hale --photo <file> --view "x,y,z,yaw,pitch,hfov[,roll]"
// y may be left empty for 1.7 m above the ground. The view row is what photo_camera.py prints.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { gunzipSync } from "node:zlib";
import grids from "../data/processed/boulder/main-campus/scan/ground.json" with { type: "json" };
import { drawHall } from "../src/kit/hall.ts";
import type { Finish } from "../src/kit/finish.ts";
import { Sink } from "../src/kit/mesh.ts";
import type { HallSite } from "../src/kit/site.ts";
import { png } from "./ground/pixels.ts";

type Rgb = [number, number, number];
type View = { x: number; y: number | null; z: number; yaw: number; pitch: number; hfov: number; roll: number };

const outDir = "checks.local/look";
const unknown: Rgb = [255, 0, 255];
const sky: Rgb = [176, 198, 222];
const lawn: Rgb = [118, 134, 96];
const sun = [-0.45, 0.7, 0.56];

// Named finishes, from the colours in src/kit/finishes.ts and src/surfaces. A hall's own blocks use their mix.
const named: Record<string, Rgb> = {
  sandstone: [199, 164, 135], sandstoneRose: [194, 158, 143], sandstoneThin: [170, 141, 120],
  limestone: [216, 206, 184], buff: [216, 191, 156], concrete: [187, 161, 138], boards: [187, 161, 138],
  panels: [154, 101, 88], brick: [161, 103, 85], redAshlar: [192, 129, 103], buffAshlar: [194, 177, 155],
  buffRock: [194, 177, 155], tile: [163, 96, 64], tileMixed: [179, 114, 75], clay: [179, 101, 62],
  clayDark: [66, 45, 39], slate: [105, 106, 108], shingle: [143, 132, 124], gravel: [162, 157, 149],
  metal: [36, 33, 31], black: [23, 24, 26], steel: [155, 156, 154], copper: [107, 67, 52],
  verdigris: [111, 148, 132], wood: [133, 74, 47], boarding: [149, 99, 72], whitePaint: [221, 219, 214],
  glass: [67, 86, 108], glassOffice: [67, 86, 108], dark: [29, 27, 25],
};

const srgb = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
};

export function colorOf(finish: Finish): Rgb {
  if (typeof finish !== "string") {
    const total = finish.mix.reduce((sum, row) => sum + row.share, 0) || 1;
    return [0, 1, 2].map((k) => srgb(finish.mix.reduce((sum, row) => sum + row.color[k] * row.share, 0) / total)) as Rgb;
  }
  return named[finish] ?? unknown;
}

export function measuredGround() {
  const grid = grids.grids.find((row) => row.file === "ground.bin.gz")!;
  const raw = gunzipSync(readFileSync("data/processed/boulder/main-campus/scan/ground.bin.gz"));
  const cm = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2).slice();
  for (let r = 0, i = 0; r < grid.rows; r++)
    for (let c = 0; c < grid.columns; c++, i++) cm[i] += c ? cm[i - 1] : r ? cm[i - grid.columns] : 0;
  return (x: number, z: number) => {
    const u = Math.min(grid.columns - 1.001, Math.max(0, (x - grid.x0) / grid.step));
    const v = Math.min(grid.rows - 1.001, Math.max(0, (z - grid.z0) / grid.step));
    const i = Math.floor(u), j = Math.floor(v), k = j * grid.columns + i;
    const north = cm[k] + (cm[k + 1] - cm[k]) * (u - i);
    const south = cm[k + grid.columns] + (cm[k + grid.columns + 1] - cm[k + grid.columns]) * (u - i);
    return (north + (south - north) * (v - j)) / 100;
  };
}

const isHall = (value: unknown): value is HallSite => typeof value === "object" && !!value && "plan" in value;

async function loadHalls(names: string[]) {
  const halls: HallSite[] = [];
  for (const name of names) {
    const list = new URL(`../src/halls/lists/${name}.ts`, import.meta.url);
    const file = new URL(`../src/halls/${name}.ts`, import.meta.url);
    const path = existsSync(list) ? list : existsSync(file) ? file : null;
    if (!path) throw new Error(`No hall or list "${name}" in src/halls`);
    const found = Object.values(await import(path.href)).flatMap((value) => (Array.isArray(value) ? value : [value])).filter(isHall);
    if (!found.length) throw new Error(`"${name}" exports no hall`);
    halls.push(...found);
  }
  return halls;
}

const stemOf = (hall: HallSite) => hall.plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Everything drawn, steps and towers included, not just the walls.
export function extent(sinks: Sink[]) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { position } of sinks)
    for (let i = 0; i < position.length; i++) {
      low[i % 3] = Math.min(low[i % 3], position.list[i]);
      high[i % 3] = Math.max(high[i % 3], position.list[i]);
    }
  return { west: low[0], east: high[0], north: low[2], south: high[2], top: high[1] };
}

// Four sides from a little above, so the ground line and the roof both show, then one corner from high up.
export function sheetViews(sinks: Sink[], ground: (x: number, z: number) => number, W = 640, H = 360): { name: string; view: View }[] {
  const { west, east, north, south, top } = extent(sinks), hfov = 40, margin = 0.95;
  const base = Math.min(...[west, east].flatMap((x) => [north, south].map((z) => ground(x, z))));
  const middle = [(west + east) / 2, (base + top) / 2, (north + south) / 2];
  const corners = [west, east].flatMap((x) => [base, top].flatMap((y) => [north, south].map((z) => [x, y, z])));
  const across = Math.tan((hfov * Math.PI) / 360) * margin, up = (across * H) / W;
  return ([["south", 0, -8], ["north", 180, -8], ["west", -90, -8], ["east", 90, -8], ["above", 45, -40]] as const).map(([name, turn, tilt]) => {
    const view: View = { x: 0, y: 0, z: 0, yaw: (turn * Math.PI) / 180, pitch: (tilt * Math.PI) / 180, hfov, roll: 0 };
    const { r, u, f } = basis(view);
    const back = Math.max(...corners.map((p) => {
      const along = (v: number[]) => v.reduce((sum, n, k) => sum + n * (p[k] - middle[k]), 0);
      return Math.max(Math.abs(along(r)) / across, Math.abs(along(u)) / up) - along(f);
    }));
    [view.x, view.y, view.z] = middle.map((n, k) => n - f[k] * back);
    return { name, view };
  });
}

function basis(view: View) {
  const { yaw, pitch, roll } = view;
  const f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const r0 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]];
  const c = Math.cos(roll), s = Math.sin(roll);
  return {
    f,
    r: r0.map((v, k) => v * c + u0[k] * s),
    u: u0.map((v, k) => v * c - r0[k] * s),
  };
}

type Cam = { x: number; y: number; z: number; r: number[]; u: number[]; f: number[]; F: number; W: number; H: number };

function see(cam: Cam, x: number, y: number, z: number) {
  const d = [x - cam.x, y - cam.y, z - cam.z];
  return [d[0] * cam.r[0] + d[1] * cam.r[1] + d[2] * cam.r[2], d[0] * cam.u[0] + d[1] * cam.u[1] + d[2] * cam.u[2], d[0] * cam.f[0] + d[1] * cam.f[1] + d[2] * cam.f[2]];
}

function fill(rgb: Uint8Array, depth: Float32Array, cam: Cam, pts: number[][], col: Rgb) {
  const NEAR = 0.2;
  let ring: number[][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (a[2] >= NEAR) ring.push(a);
    if (a[2] >= NEAR !== b[2] >= NEAR) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      ring.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
    }
  }
  if (ring.length < 3) return;
  const q = ring.map(([x, y, z]) => [cam.W / 2 + (cam.F * x) / z, cam.H / 2 - (cam.F * y) / z, 1 / z]);
  for (let i = 1; i < q.length - 1; i++) {
    const [a, b, d] = [q[0], q[i], q[i + 1]];
    const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]) - 0.5));
    const x1 = Math.min(cam.W - 1, Math.floor(Math.max(a[0], b[0], d[0]) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - 0.5));
    const y1 = Math.min(cam.H - 1, Math.floor(Math.max(a[1], b[1], d[1]) - 0.5));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w1 = ((px - a[0]) * (d[1] - a[1]) - (py - a[1]) * (d[0] - a[0])) / area;
        const w2 = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area;
        const w0 = 1 - w1 - w2;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * a[2] + w1 * b[2] + w2 * d[2], k = y * cam.W + x;
        if (z > depth[k]) {
          depth[k] = z;
          rgb[k * 3] = col[0];
          rgb[k * 3 + 1] = col[1];
          rgb[k * 3 + 2] = col[2];
        }
      }
  }
}

export function paint(sinks: Sink[], ground: (x: number, z: number) => number, view: View, W: number, H: number) {
  const y = view.y ?? ground(view.x, view.z) + 1.7;
  const { r, u, f } = basis(view);
  const cam: Cam = { x: view.x, y, z: view.z, r, u, f, F: W / 2 / Math.tan((view.hfov * Math.PI) / 360), W, H };
  const rgb = new Uint8Array(W * H * 3), depth = new Float32Array(W * H);
  for (let j = 0, i = 0; j < H; j++)
    for (let c = 0; c < W; c++, i++) rgb.set(f[1] + (u[1] * (H / 2 - j) + r[1] * (c - W / 2)) / cam.F < 0 ? lawn : sky, i * 3);

  const box = extent(sinks), step = 2, pad = 40;
  for (let x = Math.floor(box.west) - pad; x < box.east + pad; x += step)
    for (let z = Math.floor(box.north) - pad; z < box.south + pad; z += step) {
      const at = (px: number, pz: number) => see(cam, px, ground(px, pz), pz);
      const shade = ((x + z) / step) & 1 ? lawn : ([112, 128, 90] as Rgb);
      fill(rgb, depth, cam, [at(x, z), at(x + step, z), at(x + step, z + step), at(x, z + step)], shade);
    }

  for (const sink of sinks)
    for (const { finish, index } of sink.batches.values()) {
      const base = colorOf(finish), P = sink.position.list, N = sink.normal.list, C = sink.color.list;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, d] = [index.list[i], index.list[i + 1], index.list[i + 2]];
        const A = see(cam, P[a * 3], P[a * 3 + 1], P[a * 3 + 2]);
        const B = see(cam, P[b * 3], P[b * 3 + 1], P[b * 3 + 2]);
        const D = see(cam, P[d * 3], P[d * 3 + 1], P[d * 3 + 2]);
        const nx = (B[1] - A[1]) * (D[2] - A[2]) - (B[2] - A[2]) * (D[1] - A[1]);
        const ny = (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]);
        const nz = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]);
        if (nx * A[0] + ny * A[1] + nz * A[2] < 0) continue;
        const light = 0.58 + 0.5 * Math.max(0, N[a * 3] * sun[0] + N[a * 3 + 1] * sun[1] + N[a * 3 + 2] * sun[2]);
        const tone = C[a * 4] / 200;
        fill(rgb, depth, cam, [A, B, D], base.map((v) => Math.min(255, Math.round(v * light * tone))) as Rgb);
      }
    }
  return rgb;
}

const glyphs: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
};

function stamp(rgb: Uint8Array, W: number, x0: number, y0: number, text: string) {
  let x = x0;
  for (const ch of text.toUpperCase()) {
    const g = glyphs[ch];
    if (g)
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 5; c++)
          if (g[r][c] === "1")
            for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
              const i = ((y0 + r * 2 + dy) * W + x + c * 2 + dx) * 3;
              rgb[i] = 20;
              rgb[i + 1] = 20;
              rgb[i + 2] = 20;
            }
    x += 14;
  }
}

function sheet(parts: { name: string; rgb: Uint8Array }[], W: number, H: number) {
  const cols = 2, rows = 3, pad = 8, label = 20;
  const SW = cols * W + (cols + 1) * pad, SH = rows * (H + label) + (rows + 1) * pad;
  const rgb = new Uint8Array(SW * SH * 3).fill(236);
  parts.forEach((part, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x0 = pad + c * (W + pad), y0 = pad + r * (H + label + pad);
    stamp(rgb, SW, x0, y0, part.name);
    for (let y = 0; y < H; y++) rgb.set(part.rgb.subarray(y * W * 3, (y + 1) * W * 3), ((y0 + label + y) * SW + x0) * 3);
  });
  return { rgb, W: SW, H: SH };
}

function readBmp(path: string) {
  const buf = readFileSync(path);
  const offset = buf.readUInt32LE(10), W = buf.readInt32LE(18), H = Math.abs(buf.readInt32LE(22)), bpp = buf.readUInt16LE(28);
  if (bpp !== 24 && bpp !== 32) throw new Error(`Need a 24-bit picture, not ${bpp}-bit`);
  const stride = Math.ceil((W * bpp) / 32) * 4, rgb = new Uint8Array(W * H * 3), up = buf.readInt32LE(22) > 0;
  for (let y = 0; y < H; y++) {
    const row = offset + (up ? H - 1 - y : y) * stride;
    for (let x = 0; x < W; x++) {
      const i = row + x * (bpp / 8), k = (y * W + x) * 3;
      rgb[k] = buf[i + 2];
      rgb[k + 1] = buf[i + 1];
      rgb[k + 2] = buf[i];
    }
  }
  return { rgb, W, H };
}

function asBmp(path: string) {
  const bmp = join(tmpdir(), "look-" + basename(path).replace(/\.[^.]+$/, "") + ".bmp");
  execFileSync("sips", ["-s", "format", "bmp", path, "--out", bmp], { stdio: "ignore" });
  return readBmp(bmp);
}

function scaleTo(src: Uint8Array, sw: number, sh: number, H: number) {
  const W = Math.max(1, Math.round((sw * H) / sh)), rgb = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const sx = Math.min(sw - 1, Math.floor((x * sw) / W)), sy = Math.min(sh - 1, Math.floor((y * sh) / H));
      rgb.set(src.subarray((sy * sw + sx) * 3, (sy * sw + sx) * 3 + 3), (y * W + x) * 3);
    }
  return { rgb, W, H };
}

function pair(left: { rgb: Uint8Array; W: number; H: number }, right: { rgb: Uint8Array; W: number; H: number }) {
  const H = Math.min(left.H, right.H, 720);
  const a = scaleTo(left.rgb, left.W, left.H, H), b = scaleTo(right.rgb, right.W, right.H, H);
  const gap = 8, W = a.W + gap + b.W, rgb = new Uint8Array(W * H * 3).fill(236);
  for (let y = 0; y < H; y++) {
    rgb.set(a.rgb.subarray(y * a.W * 3, (y + 1) * a.W * 3), y * W * 3);
    rgb.set(b.rgb.subarray(y * b.W * 3, (y + 1) * b.W * 3), (y * W + a.W + gap) * 3);
  }
  return { rgb, W, H };
}

function parseView(text: string): View {
  const parts = text.split(",");
  if (parts.length < 6 || parts.length > 7) throw new Error('View is "x,y,z,yaw,pitch,hfov[,roll]"');
  const n = (i: number) => Number(parts[i]);
  if ([0, 2, 3, 4, 5].some((i) => !Number.isFinite(n(i))) || (parts[1] !== "" && !Number.isFinite(n(1)))) throw new Error("View needs numbers");
  return { x: n(0), y: parts[1] === "" ? null : n(1), z: n(2), yaw: n(3), pitch: n(4), hfov: n(5), roll: parts[6] ? n(6) : 0 };
}

function build(halls: HallSite[], far: boolean, ground: (x: number, z: number) => number) {
  return halls.map((hall) => {
    const sink = new Sink(far);
    const { problems } = drawHall(hall.plan, sink, ground);
    for (const text of problems) console.log("PROBLEM", hall.plan.name + ":", text);
    return sink;
  });
}

async function main() {
  // Some hall files import three, which expects a browser global.
  (globalThis as { self?: typeof globalThis }).self ??= globalThis;
  const started = performance.now();
  const args = process.argv.slice(2);
  const far = args.includes("--far");
  const photoAt = args.indexOf("--photo"), viewAt = args.indexOf("--view");
  const photo = photoAt >= 0 ? args[photoAt + 1] : "";
  const viewText = viewAt >= 0 ? args[viewAt + 1] : "";
  const names = args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--photo" && args[i - 1] !== "--view");
  if (!names.length) throw new Error("Name a hall or a list, such as hale or quad");
  if (photo && !viewText) throw new Error("A photo needs --view");

  mkdirSync(outDir, { recursive: true });
  const measured = measuredGround();
  const named = await loadHalls(names);
  const listOnly = names.length === 1 && existsSync(new URL(`../src/halls/lists/${names[0]}.ts`, import.meta.url));
  const groups = !viewText && listOnly ? named.map((hall) => [hall]) : [named];
  let file = "";

  for (const halls of groups) {
    let ground = measured;
    for (const hall of halls) if (hall.grade) ground = hall.grade(ground);
    const sinks = build(halls, far, ground);
    const stem = (groups.length > 1 ? stemOf(halls[0]) : names.join("-")) + (far ? "-far" : "");

    if (viewText) {
      const view = parseView(viewText);
      const photoPic = photo ? asBmp(photo) : null;
      const W = photoPic?.W ?? 960, H = photoPic?.H ?? 640;
      const drawn = paint(sinks, ground, view, W, H);
      if (photoPic) {
        const both = pair(photoPic, { rgb: drawn, W, H });
        file = join(outDir, stem + "-photo.png");
        writeFileSync(file, png(both.rgb, both.W, both.H));
      } else {
        file = join(outDir, stem + "-view.png");
        writeFileSync(file, png(drawn, W, H));
      }
    } else {
      const W = 640, H = 360;
      const parts = sheetViews(sinks, ground, W, H).map(({ name, view }) => ({ name, rgb: paint(sinks, ground, view, W, H) }));
      const drawn = sheet(parts, W, H);
      file = join(outDir, stem + ".png");
      writeFileSync(file, png(drawn.rgb, drawn.W, drawn.H));
    }
    if (groups.length > 1) console.log(file);
  }

  console.log(`drew in ${((performance.now() - started) / 1000).toFixed(2)} s`);
  console.log("This drawing leaves out textures, light, shadows, and anything the hall file does not draw. The finished hall still needs one look in the game.");
  console.log(file);
}

if (process.argv[1]?.includes("look.ts")) await main();
