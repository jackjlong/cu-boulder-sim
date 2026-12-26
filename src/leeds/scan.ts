import type { Elevation } from "../site.ts";

/** Reads the half-metre ground round Leeds. The file is described in data/processed/boulder/main-campus/scan. */
export async function decodeScan(url: string): Promise<Elevation> {
  const [x0, z0, step, columns, rows] = [530, 200, 0.5, 401, 481];
  let raw = await (await fetch(url)).arrayBuffer();
  const head = new Uint8Array(raw, 0, 2);
  // Some servers unpack the file on the way.
  if (head[0] === 0x1f && head[1] === 0x8b) raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const cm = new Int16Array(raw);
  if (cm.length !== columns * rows) throw new Error("The scan ground has the wrong size");
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < columns; c++, i++) cm[i] += c ? cm[i - 1] : r ? cm[i - columns] : 0;
  return (x, z) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x - x0) / step));
    const v = Math.min(rows - 1.001, Math.max(0, (z - z0) / step));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const k = j * columns + i;
    const a = cm[k] + (cm[k + 1] - cm[k]) * (u - i);
    const b = cm[k + columns] + (cm[k + columns + 1] - cm[k + columns]) * (u - i);
    return (a + (b - a) * (v - j)) / 100;
  };
}
