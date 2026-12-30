import { readPieces } from "./pieces.ts";
import url from "./data/pieces.bin?url&inline";

// The carved pieces, read once, and the names of what people can wear.

const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
export const { zones, pieces } = readPieces(bytes);
export const zone = (name: string) => zones.indexOf(name);

export { wearables, wearing, worn, type Wearable } from "./pieces.ts";
