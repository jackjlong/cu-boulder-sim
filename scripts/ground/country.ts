// Bakes the land round campus, from the plains to the Flatirons and Green Mountain, into src/ground/country.json and
// src/ground/tex/country.png.
//   node --experimental-strip-types scripts/ground/country.ts <folder>
// The folder holds raw downloads made by scripts/ground/country.py: bare-earth heights of the USGS 3D Elevation
// Program and the public-domain NAIP aerial, which only serves to tell rock, trees and grass apart.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { decode, encode } from "../../src/ground/tin.ts";
import { landEnds, measured, surveyed } from "../../src/ground/land.ts";
import { hillBox } from "../../src/hill/box.ts";
import { png } from "./pixels.ts";

const began = performance.now();
const folder = process.argv[2];
/** Metres per degree, east and south. The downloads keep square degrees, so their pixels are narrower than tall. */
const [LX, LZ] = [85383.013, 111034.772];
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

// ---- Heights -------------------------------------------------------------------
interface Tile { x0: number; z0: number; w: number; h: number; dx: number; dz: number; data: Float32Array }
function tile(name: string, x0: number, z0: number, w: number, h: number, step: number): Tile {
  const raw = readFileSync(`${folder}/dem/${name}.f32`);
  return { x0, z0, w, h, dx: (step * LX) / LZ, dz: step, data: new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + w * h * 4)) };
}
const W = 1360, H = 1160;
const near = [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => tile(`near_${r}_${c}`, -8800 + (c * W * 4 * LX) / LZ, -9240 + r * H * 4, W, H, 4)));
/** The near tiles as one sheet, so no seam shows between them. */
const west: Tile = { ...near[0], w: W * 2, h: H * 4, data: new Float32Array(W * 2 * H * 4) };
near.forEach((t, i) => { for (let r = 0; r < H; r++) west.data.set(t.data.subarray(r * W, r * W + W), ((i >> 1) * H + r) * W * 2 + (i & 1) * W); });
const SQ = LZ / LX;
/** The finest source that covers a place wins. */
const sources: Tile[] = [
  west,
  tile("east", -800, -9300, 1000, 930, 20),
  tile("south", -9000, 9000, Math.floor(1000 * SQ), 700, 12),
  tile("north", -9000, -20000, Math.floor((8600 / 12) * SQ), 920, 12),
  tile("eastwide", -800, -20000, Math.floor(350 * SQ) + 1, 1000, 40),
  ...[0, 1, 2].flatMap((r) => [0, 1].map((c) => tile(`far_${r}_${c}`, -45000 + c * 20000, -30000 + r * 20000, Math.floor(500 * SQ) + 2, 500, 40))),
];
const covers = (t: Tile, x: number, z: number) => x >= t.x0 + t.dx && z >= t.z0 + t.dz && x < t.x0 + (t.w - 1) * t.dx && z < t.z0 + (t.h - 1) * t.dz;
const readers = sources.map((t) => {
  return (x: number, z: number) => {
    const u = (x - t.x0) / t.dx - 0.5, v = (z - t.z0) / t.dz - 0.5;
    const i = Math.floor(u), j = Math.floor(v);
    const row = (k: number) => t.data[k * t.w + i] * (1 - u + i) + t.data[k * t.w + i + 1] * (u - i);
    return row(j) * (1 - v + j) + row(j + 1) * (v - j) - 1646.9;
  };
});
/** Bare ground anywhere, lowered for the curve of the earth as seen from campus, with a tenth of it undone by the air. */
function survey(x: number, z: number) {
  const px = Math.min(13100, x), pz = Math.max(-19950, Math.min(19900, z));
  const k = sources.findIndex((t) => covers(t, px, pz));
  // A corner far in the south that no download covers and nobody sees.
  if (k < 0) return pz > 17300 ? survey(x, 17300) : 0;
  return readers[k](px, pz) - ((x - 300) ** 2 + (z - 300) ** 2) * 0.87 / 2 / 6371000;
}
const { x0: cx0, z0: cz0, x1: cx1, z1: cz1 } = landEnds;
/** The land bends to meet campus at its edge and dips under it inside. */
function round(x: number, z: number) {
  const a = Math.min(cx1, Math.max(cx0, x)), b = Math.min(cz1, Math.max(cz0, z));
  const away = Math.hypot(x - a, z - b);
  if (away > 500) return survey(x, z);
  if (away) return survey(x, z) + (surveyed(a, b) - survey(a, b)) * (1 - ease(away / 500));
  const inside = Math.min(x - cx0, cx1 - x, z - cz0, cz1 - z);
  return surveyed(x, z) - Math.min(30, inside * 0.25);
}
/** How far inside the Hill, which reaches out past campus, or less than nothing for how far outside. */
function inHill(x: number, z: number) {
  const [dx, dz] = [Math.max(hillBox.x0 - x, x - hillBox.x1), Math.max(hillBox.z0 - z, z - hillBox.z1)];
  return dx > 0 || dz > 0 ? -Math.hypot(Math.max(0, dx), Math.max(0, dz)) : Math.min(-dx, -dz);
}
/** Then it bends to meet the Hill as well. */
function land(x: number, z: number) {
  const hill = inHill(x, z);
  if (hill <= -300 || x >= cx0) return round(x, z);
  const a = Math.min(cx0, Math.max(hillBox.x0, x)), b = Math.min(hillBox.z1, Math.max(hillBox.z0, z));
  // Just inside the edge, because the edge itself belongs to campus.
  const own = measured(Math.max(hillBox.x0 + 0.01, a), Math.min(hillBox.z1 - 0.01, Math.max(hillBox.z0 + 0.01, b)));
  if (hill > 0) return own - Math.min(30, hill * 0.25);
  return round(x, z) + (own - round(a, b)) * (1 - ease(-hill / 300)) * ease((cx0 - x) / 1);
}
/** The far net dips under the fine one, which ends on straight lines. */
const under = (x: number, z: number) => land(x, z) - (x > SEAM - 8192 && Math.abs(z) < 9216 ? Math.min(80, 0.4 * Math.min(x - SEAM + 8192, 9216 - Math.abs(z))) : 0);
const SEAM = -576;
const shapes = {
  west: { x0: SEAM - 8192, z0: -9216, cell: 4, tile: 128, columns: 16, rows: 36, least: 3, unit: 0.1 },
  east: { x0: SEAM, z0: -20480, cell: 32, tile: 64, columns: 7, rows: 20, least: 3, unit: 0.1 },
  far: { x0: SEAM - 32768, z0: -20480, cell: 32, tile: 128, columns: 8, rows: 10, least: 3, unit: 0.1 },
};

// ---- What can be seen from campus ---------------------------------------------------
/** 0 to 1 for each cell: 1 seen by someone walking, 0.3 only from high up, 0 never. */
function seen(shape: (typeof shapes)["west"], height: Float32Array) {
  const wide = shape.tile * shape.columns + 1, deep = shape.tile * shape.rows + 1;
  const out = new Float32Array(wide * deep);
  const spots: [number, number, number, number][] = [];
  for (const x of [-400, 0, 350, 700, 1000]) for (const z of [-300, 100, 500, 900]) spots.push([x, z, 14, 1]);
  spots.push([300, 300, 260, 0.3], [797, -1294, 176, 0.3]);
  for (const [ex, ez, lift, worth] of spots) {
    const eye = measured(ex, ez) + lift;
    const reach = Math.hypot(Math.max(Math.abs(shape.x0 - ex), Math.abs(shape.x0 + (wide - 1) * shape.cell - ex)), Math.max(Math.abs(shape.z0 - ez), Math.abs(shape.z0 + (deep - 1) * shape.cell - ez)));
    const rays = Math.ceil((Math.PI * 2 * reach) / (shape.cell * 2.5));
    for (let k = 0; k < rays; k++) {
      const dx = Math.cos((k / rays) * Math.PI * 2), dz = Math.sin((k / rays) * Math.PI * 2);
      let top = -9;
      for (let d = 300; d < reach; d += shape.cell * 1.4) {
        const c = Math.round((ex + dx * d - shape.x0) / shape.cell), r = Math.round((ez + dz * d - shape.z0) / shape.cell);
        if (c < 0 || r < 0 || c >= wide || r >= deep) continue;
        const y = height[r * wide + c];
        // Trees stand 14 m over the ground, so what lies just behind a ridge still counts.
        const slope = (y - eye) / d;
        if (slope + 16 / d > top) out[r * wide + c] = Math.max(out[r * wide + c], worth);
        if (slope > top) top = slope;
      }
    }
  }
  // Rays miss single cells far out.
  const grown = out.slice();
  for (let r = 1; r < deep - 1; r++) for (let c = 1; c < wide - 1; c++) { const i = r * wide + c; grown[i] = Math.max(out[i], out[i - 1], out[i + 1], out[i - wide], out[i + wide], out[i - wide - 1], out[i + wide + 1], out[i - wide + 1], out[i + wide - 1]); }
  return grown;
}

function strains(shape: { tile: number }, wide: number, deep: number, final: Float32Array, slack: Float32Array) {
  const strain = new Float32Array(wide * deep);
  for (let reach = shape.tile / 2; reach >= 1; reach /= 2)
    for (let z = 0; z < deep; z += reach)
      for (let x = 0; x < wide; x += reach) {
        const i = x / reach, j = z / reach, k = z * wide + x;
        let guess: number;
        if (i & 1 && j & 1) {
          const down = reach < shape.tile / 2 && ((i >> 1) & 1) === ((j >> 1) & 1);
          const [p, q] = down ? [k - reach * wide - reach, k + reach * wide + reach] : [k - reach * wide + reach, k + reach * wide - reach];
          guess = (final[p] + final[q]) / 2;
        } else if (i & 1) guess = (final[k - reach] + final[k + reach]) / 2;
        else if (j & 1) guess = (final[k - reach * wide] + final[k + reach * wide]) / 2;
        else continue;
        strain[k] = Math.abs(final[k] - guess) / slack[k];
      }
  return strain;
}

function net(shape: (typeof shapes)["west"], at = land) {
  const { cell } = shape;
  const wide = shape.tile * shape.columns + 1, deep = shape.tile * shape.rows + 1;
  const height = new Float32Array(wide * deep);
  const side = (z: number) => land(SEAM, z);
  for (let r = 0, k = 0; r < deep; r++)
    for (let c = 0; c < wide; c++, k++) {
      const x = shape.x0 + c * cell, z = shape.z0 + r * cell;
      if (x === SEAM && (at === land || Math.abs(z) > 9216)) {
        // Both nets share this side: straight lines between corners 32 m apart.
        const n = Math.floor(z / 32) * 32, t = (z - n) / 32;
        height[k] = side(n) * (1 - t) + side(n + 32) * t;
      } else height[k] = at(x, z);
    }
  const sight = seen(shape, height);
  const hillEdge = (x: number, z: number) => x < cx0 && Math.abs(inHill(x, z)) < 60;
  const slack = new Float32Array(wide * deep);
  for (let r = 0, k = 0; r < deep; r++)
    for (let c = 0; c < wide; c++, k++) {
      const x = shape.x0 + c * cell, z = shape.z0 + r * cell;
      const away = Math.hypot(x - 100, z - 300);
      const fine = Math.max(0.5, (away - 450) * 0.0009);
      slack[k] = sight[k] === 1 ? fine : sight[k] ? fine * 4 : 45;
      if (x > cx0 - 60 && x < cx1 + 60 && z > cz0 - 60 && z < cz1 + 60) slack[k] = 1.5;
      if (hillEdge(x, z)) slack[k] = Math.min(slack[k], 1);
      if (inHill(x, z) > 90) slack[k] = 1e6;
      if (at !== land && x > SEAM - 8192 + 300 && Math.abs(z) < 9216 - 300) slack[k] = 1e6;
      if (x > cx0 + 90 && x < cx1 - 90 && z > cz0 + 90 && z < cz1 - 90) slack[k] = 1e6;
    }
  const strain = strains(shape, wide, deep, height, slack);
  for (let r = 0; r < deep; r++) if ((r * cell) % 32 === 0) strain[r * wide + (shape.x0 < SEAM ? wide - 1 : 0)] = 2;
  // The land must meet campus along its edge.
  for (let r = 0; r < deep; r++)
    for (let c = 0; c < wide; c++) {
      const x = shape.x0 + c * cell, z = shape.z0 + r * cell;
      if (((x === cx0 || x === cx1) && z >= cz0 && z <= cz1) || (x <= cx0 && inHill(x, z) === 0) || ((z === cz0 || z === cz1) && x >= cx0 && x <= cx1)) if ((x % 32 === 0 && z % 32 === 0)) strain[r * wide + c] = 2;
    }
  const { cell: _, ...plain } = shape;
  const baked = encode({ ...plain, x0: 0, z0: 0 }, height, strain);
  const tin = decode(baked);
  const read = tin.read(tin.heights);
  const off: number[] = [];
  for (let r = 0; r < deep; r += 3) for (let c = 0; c < wide; c += 3) if (sight[r * wide + c] === 1) off.push(Math.abs(read(c, r) - height[r * wide + c]));
  off.sort((a, b) => a - b);
  console.log(`${tin.index.length / 3} triangles, ${Math.round((baked.cuts.length + baked.steps.length) / 1024)} KB, where seen: median error ${off[off.length >> 1]?.toFixed(2)} m, 99% ${off[Math.floor(off.length * 0.99)]?.toFixed(2)} m`);
  return { baked: { ...baked, x0: shape.x0, z0: shape.z0, cell }, height, sight, wide, deep };
}
const hills = net(shapes.west);
const flats = net(shapes.east);
const far = net(shapes.far, under);
console.log("nets", Math.round(performance.now() - began), "ms");

// ---- Rock, trees and grass -----------------------------------------------------------
const S = 6;
const sheet = { x0: -6000, z0: -3000, w: 904, h: 2000 };
const cover = new Float32Array(sheet.w * sheet.h);
const kinds = new Uint8Array(sheet.w * sheet.h * 3);
{
  // Four bytes a pixel of 3 m: red, green, blue, near infrared.
  const [PW, PH] = [1300, 1000];
  const parts = [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => existsSync(`${folder}/hill/p_${r}_${c}.raw`) ? readFileSync(`${folder}/hill/p_${r}_${c}.raw`) : new Uint8Array(PW * PH * 4)));
  const at = (c: number, r: number, band: number) => { const t = parts[Math.floor(r / PH) * 2 + Math.floor(c / PW)]; return t[band * PW * PH + (r % PH) * PW + (c % PW)]; };
  const dx = (3 * LX) / LZ;
  const heightAt = (x: number, z: number) => hills.height[Math.round((z - shapes.west.z0) / 4) * hills.wide + Math.round((x - shapes.west.x0) / 4)];
  for (let r = 0; r < sheet.h; r++)
    for (let c = 0; c < sheet.w; c++) {
      let [rock, tree, grass] = [0, 0, 0];
      const [x, z] = [sheet.x0 + (c + 0.5) * S, sheet.z0 + (r + 0.5) * S];
      const y = heightAt(x, z);
      const [ex, ez] = [(heightAt(x + 6, z) - heightAt(x - 6, z)) / 12, (heightAt(x, z + 6) - heightAt(x, z - 6)) / 12];
      const steep = Math.hypot(ex, ez);
      // Below the hills pale ground is roofs and streets. On them it is rock where it is steep and dry grass where not.
      const inTown = y < 75;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 3; i++) {
          const u = Math.min(PW * 2 - 1, Math.floor((c * S + i * 2 + 1) / dx)), v = Math.min(PH * 4 - 1, r * 2 + j);
          const [R, B, N] = [at(u, v, 0), at(u, v, 2), at(u, v, 3)];
          const green = (N - R) / (N + R + 1), bright = (R + N) / 2;
          if (steep > 0.8 && green < 0.16 && bright > 60) rock++;
          else if (bright < 92 && green > -0.02) tree++;
          else if (green < 0.1 && B > R * 0.62 && (inTown || steep > 0.42)) rock++;
          else grass++;
        }
      const i = r * sheet.w + c;
      cover[i] = tree / 6;
      kinds[i * 3] = Math.round((tree / 6) * 255);
      kinds[i * 3 + 1] = Math.round((rock / 6) * 255);
      kinds[i * 3 + 2] = Math.round((grass / 6) * 255);
    }
}
writeFileSync(new URL("../../src/ground/tex/country.png", import.meta.url), png(kinds, sheet.w, sheet.h));

// ---- Trees that show one by one ---------------------------------------------------------
/** One bit for each square, row by row: does a pine stand there? */
const STEP = 9;
const grid = { x0: sheet.x0, z0: sheet.z0, step: STEP, w: Math.floor((sheet.w * S) / STEP), h: Math.floor((sheet.h * S) / STEP) };
const runs: number[] = [];
let last = 0, n = 0, count = 0;
const put = () => { for (let v = n; ; v = Math.floor(v / 128)) { if (v < 128) return void runs.push(v); runs.push((v % 128) + 128); } };
for (let r = 0; r < grid.h; r++)
  for (let c = 0; c < grid.w; c++) {
    const x = grid.x0 + (c + 0.5) * STEP, z = grid.z0 + (r + 0.5) * STEP;
    const k = Math.min(sheet.h - 1, Math.floor((z - sheet.z0) / S)) * sheet.w + Math.min(sheet.w - 1, Math.floor((x - sheet.x0) / S));
    const s = Math.round((z - shapes.west.z0) / 4) * hills.wide + Math.round((x - shapes.west.x0) / 4);
    const y = hills.height[s];
    const away = Math.hypot(x - 300, z - 300);
    // Farther out every second one is left out, and past 7 km the paint alone does.
    const thin = away < 3600 || (r + c) % 2 === 0;
    const on = x < -900 && y > 60 && away < 7000 && thin && hills.sight[s] === 1 && cover[k] > 0.55 && kinds[k * 3 + 1] < 45 ? 1 : 0;
    if (on !== last) put(), (last = on), (n = 0);
    n++;
    count += on;
  }
put();
const file = new URL("../../src/ground/country.json", import.meta.url);
const text = JSON.stringify({ west: hills.baked, east: flats.baked, far: far.baked, sheet: { ...sheet, step: S }, pines: { ...grid, runs: Buffer.from(runs).toString("base64") } }) + "\n";
writeFileSync(file, text);
console.log(count, "pines;", Math.round(text.length / 1024), "KB", Math.round(performance.now() - began), "ms");
