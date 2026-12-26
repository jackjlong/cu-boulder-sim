// Reference reader for ground.bin.gz. The game can copy `decodeGround` as it is.
// Run it to check a round trip: node --experimental-strip-types scripts/scan/ground.ts
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

export interface GroundGrid {
  x0: number;
  z0: number;
  step: number;
  columns: number;
  rows: number;
}

/** `raw` is the file after gunzip. Returns the scene height at any point, bilinear between cells. */
export function decodeGround(raw: ArrayBuffer, grid: GroundGrid) {
  const { x0, z0, step, columns, rows } = grid;
  const cm = new Int16Array(raw.slice(0));
  if (cm.length !== columns * rows) throw new Error("Ground grid has the wrong size");
  for (let r = 0, i = 0; r < rows; r++)
    for (let c = 0; c < columns; c++, i++) cm[i] += c ? cm[i - 1] : r ? cm[i - columns] : 0;
  return (x: number, z: number) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x - x0) / step)),
      v = Math.min(rows - 1.001, Math.max(0, (z - z0) / step));
    const i = Math.floor(u),
      j = Math.floor(v),
      k = j * columns + i;
    const north = cm[k] + (cm[k + 1] - cm[k]) * (u - i),
      south = cm[k + columns] + (cm[k + columns + 1] - cm[k + columns]) * (u - i);
    return (north + (south - north) * (v - j)) / 100;
  };
}

if (process.argv[1]?.endsWith("ground.ts")) {
  const folder = new URL("../../data/processed/boulder/main-campus/scan/", import.meta.url);
  const { grids } = JSON.parse(readFileSync(new URL("ground.json", folder), "utf8"));
  for (const grid of grids) {
    const raw = gunzipSync(readFileSync(new URL(grid.file, folder)));
    const height = decodeGround(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, grid);
    console.log(grid.file, "Leeds south steps", height(631.9, 392).toFixed(2), "lawn", height(560, 300).toFixed(2), "quad", height(-100.75, -1.12).toFixed(2));
  }
}
