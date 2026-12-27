import { concrete, glass, koelbelMix, limestone, metal, mulch, redBlend, sandstone, tile, walk } from "../surfaces/index.ts";
import { plainFinishes, type Finishes } from "./materials.ts";
import { axis } from "./openings.ts";

/** Every finish of Leeds, made from the shared surfaces. */
export const realFinishes = (): Finishes => ({
  ...plainFinishes((color, roughness, metalness) => metal({ color, roughness, metalness })),
  front: sandstone({ mix: koelbelMix }),
  stone: sandstone(),
  // Limestone tinted red. koelbel.ts draws the joints where the photographs show them.
  panels: limestone({ color: 0xa76b54 }),
  lime: limestone(),
  blush: limestone({ color: 0xccab9b }),
  concrete: concrete(),
  cast: concrete({ boards: false }),
  buff: concrete({ boards: false, color: 0xe6d3b6 }),
  paving: walk({ joints: 1.8, color: 0xe2e2e2 }),
  mulch: mulch(),
  tile: tile({ blend: redBlend }),
  dome: tile({ blend: redBlend, around: { x: axis, y: 13.85, z: 355.84, radius: 3.6 } }),
  glass: glass({ room: { wide: 3.1, high: 4.05, deep: 5.5, floor: -8.05 } }),
});
