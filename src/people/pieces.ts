// Reads the pieces that scripts/people/build.mjs carves: heads, hair, clothes, shoes and bags. No three.js here.

/** Things a person can wear, one bit each. Pieces without a bit are always there. */
export const wearables = [
  "short", "neat", "buzz", "curls", "afro", "long", "bob", "bun", "tail", "beanie", "cap", "pack", "tote", "hood", "collar", "tee", "sweater", "hoodie", "jacket", "jeans", "slim", "shorts", "phone",
  "glasses", "beard", "braids", "wavy",
] as const;
export type Wearable = (typeof wearables)[number];
export const wearing = (...items: Wearable[]) => items.reduce((bits, item) => bits | (1 << wearables.indexOf(item)), 0);
/** The number a piece's corners carry for the thing it belongs to. */
export const worn = (item: Wearable) => wearables.indexOf(item) + 1;

export type Level = {
  position: Float32Array;
  normal: Float32Array;
  /** Open sky seen by the point in the rest pose, 0 to 1. */
  shade: Uint8Array;
  /** Three bones a point. In the `fan` piece the third is the zone instead. */
  bones: Uint8Array;
  weights: Uint8Array;
  index: Uint16Array;
  /** Hair only: place across a lock, place along it from the root, and a number of its own. Along is 0 where the hair is one closed shape. */
  locks: Uint8Array | null;
};
/** The first level is for people within arm's reach. `you` has only that one. */
export type Piece = { zone: number; levels: (Level | null)[] };

export function readPieces(bytes: Uint8Array) {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const size = new DataView(buffer).getUint32(0, true);
  const heading = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))) as {
    zones: string[];
    pieces: { name: string; zone: number; levels: ([number, number, number, number] | null)[] }[];
  };
  const start = 4 + size;
  const pieces = new Map<string, Piece>();
  for (const { name, zone, levels } of heading.pieces) {
    pieces.set(name, {
      zone,
      levels: levels.map((level) => {
        if (!level) return null;
        const [at, n, count, hairy] = level;
        const cut = (from: number, length: number) => buffer.slice(start + from, start + from + length);
        const places = new Uint16Array(cut(at, n * 6)), index = new Uint16Array(cut(at + n * 6, count * 2)), small = new Uint8Array(cut(at + n * 6 + count * 2, n * 8));
        const position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
        const shade = new Uint8Array(n), bones = new Uint8Array(n * 4), weights = new Uint8Array(n * 4);
        for (let i = 0; i < n; i++) {
          for (let k = 0; k < 3; k++) position[i * 3 + k] = (places[i * 3 + k] / 65535) * 2 - (k === 1 ? 0.05 : 1);
          let x = (small[i * 8] / 255) * 2 - 1, y = (small[i * 8 + 1] / 255) * 2 - 1;
          const z = 1 - Math.abs(x) - Math.abs(y);
          if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
          const l = Math.hypot(x, y, z) || 1;
          normal.set([x / l, y / l, z / l], i * 3);
          shade[i] = small[i * 8 + 2];
          for (let k = 0; k < 3; k++) bones[i * 4 + k] = small[i * 8 + 3 + k];
          weights[i * 4 + 1] = small[i * 8 + 6];
          weights[i * 4 + 2] = small[i * 8 + 7];
          weights[i * 4] = 255 - weights[i * 4 + 1] - weights[i * 4 + 2];
        }
        return { position, normal, shade, bones, weights, index, locks: hairy ? new Uint8Array(cut(at + n * 14 + count * 2, n * 3)) : null };
      }),
    });
  }
  return { zones: heading.zones, pieces };
}
