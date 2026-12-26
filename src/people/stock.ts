import { readPieces } from "./pieces.ts";
import url from "./data/pieces.bin?url&inline";

// The carved pieces, read once, and the names of what people can wear.

const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
export const { zones, pieces } = readPieces(bytes);
export const zone = (name: string) => zones.indexOf(name);

/** Things a person can wear, one bit each. Pieces without a bit are always there. */
export const wearables = [
  "short", "neat", "buzz", "curls", "afro", "long", "bob", "bun", "tail", "beanie", "cap", "pack", "tote", "hood", "collar", "tee", "sweater", "hoodie", "jacket", "jeans", "slim", "shorts", "phone",
  "glasses", "beard", "braids", "wavy",
] as const;
export type Wearable = (typeof wearables)[number];
export const wearing = (...items: Wearable[]) => items.reduce((bits, item) => bits | (1 << wearables.indexOf(item)), 0);
/** The number a piece's corners carry for the thing it belongs to. */
export const worn = (item: Wearable) => wearables.indexOf(item) + 1;
