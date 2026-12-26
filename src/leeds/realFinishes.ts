import { campusMix, concrete, glass, koelbelMix, limestone, metal, mulch, sandstone, stonePanels, tile, walk } from "../surfaces/index.ts";
import { plainFinishes, type Finishes } from "./materials.ts";
import { axis } from "./openings.ts";

/**
 * The finishes made from `src/surfaces`. The lab uses them now. Once the game draws with `src/surfaces`, `index.ts` should
 * take these in place of `gameFinishes`, and the colors spelled out here can go back to the defaults.
 */
export const realFinishes = (): Finishes => ({
  ...plainFinishes((color, roughness, metalness) => metal({ color, roughness, metalness })),
  // The colors that the look branch has settled on. It will bring them itself when the two meet.
  front: sandstone({ mix: { ...koelbelMix, rose: [0.555, 0.275, 0.218], gold: [0.57, 0.355, 0.235], grey: [0.5, 0.395, 0.37], joint: [0.1, 0.066, 0.054] } }),
  stone: sandstone({ mix: { ...campusMix, rose: [0.47, 0.235, 0.16], gold: [0.63, 0.425, 0.225] } }),
  panels: stonePanels(),
  lime: limestone(),
  blush: limestone({ color: 0xccab9b }),
  concrete: concrete(),
  cast: concrete({ boards: false }),
  buff: concrete({ boards: false, color: 0xe6d3b6 }),
  paving: walk({ joints: 1.8 }),
  mulch: mulch(),
  tile: tile({ color: 0xf7e9cd }),
  dome: tile({ color: 0xf7e9cd, around: { x: axis, y: 13.85, z: 355.84, radius: 3.6 } }),
  glass: glass({ room: { wide: 3.1, high: 4.05, deep: 5.5, floor: -8.05 } }),
});
