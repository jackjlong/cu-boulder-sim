import type { Material } from "three";
import { campusMix, concrete, glass, koelbelMix, limestone, metal, mulch, sandstone, stonePanels, tile, walk } from "../surfaces/index.ts";
import { finish } from "../masonry.ts";
import { axis } from "./openings.ts";

/** Every finish Leeds is made of. */
export type Finishes = Record<string, Material>;

/** The finishes of the running game, as in `lab.ts` here. */
export const gameFinishes = (): Finishes => ({
  ...plainFinishes((color, roughness, metalness) => metal({ color, roughness, metalness })),
  // The colors that the look branch has settled on.
  front: sandstone({ mix: { ...koelbelMix, rose: [0.555, 0.275, 0.218], gold: [0.57, 0.355, 0.235], grey: [0.5, 0.395, 0.37], joint: [0.1, 0.066, 0.054] } }),
  stone: sandstone({ mix: { ...campusMix, rose: [0.47, 0.235, 0.16], gold: [0.63, 0.425, 0.225] } }),
  panels: stonePanels(),
  lime: limestone(),
  blush: limestone({ color: 0xccab9b }),
  concrete: concrete(),
  cast: concrete({ boards: false }),
  paving: walk({ joints: 1.8 }),
  mulch: mulch(),
  tile: tile({ color: 0xf7e9cd }),
  dome: tile({ color: 0xf7e9cd, around: { x: axis, y: 13.85, z: 355.84, radius: 3.6 } }),
  glass: glass({ room: { wide: 3.1, high: 4.05, deep: 5.5, floor: -8.05 } }),
});

/** Finishes with one plain color. */
export const plainFinishes = (make: (color: number, roughness: number, metalness: number) => Material): Finishes => ({
  frame: make(0x24211f, 0.45, 0.35),
  iron: make(0x1b1c1e, 0.42, 0.3),
  steel: make(0xc6c8c8, 0.42, 0.4),
  pipe: make(0x9c5c3c, 0.45, 0.5),
  copper: make(0x4b342a, 0.5, 0.45),
  fascia: make(0x85594b, 0.75, 0.05),
  joint: finish(0x8b8172, 1),
  flashing: make(0x8d5a48, 0.5, 0.35),
  louvre: make(0x3a2c26, 0.6, 0.2),
  soffit: finish(0x8a7a6a, 0.9),
  mouth: finish(0x2a1712, 1),
  stucco: finish(0xc79a80, 0.95),
  membrane: finish(0xd4d0c6, 0.92),
  ballast: finish(0xa89d90, 1),
  gravel: finish(0x6b6763, 1),
  plant: finish(0xb9bcbb, 0.6),
  timber: finish(0x64503f, 0.85),
  walnut: finish(0x59493c, 0.88),
  umber: finish(0x6c5a4a, 0.88),
  ash: finish(0x8e8174, 0.9),
  board: finish(0x84786c, 0.9),
  plank: finish(0x7a6d61, 0.9),
  charcoal: finish(0x3f403f, 0.6),
  lamp: finish(0xf0e6cf, 0.5),
  leaf: finish(0x55683a, 0.9),
  shade: finish(0x3c4a2b, 1),
  straw: finish(0xb08c55, 0.95),
  husk: finish(0xcaa86e, 0.95),
  amber: finish(0xa87842, 0.95),
  thatch: finish(0x86693f, 1),
  notice: finish(0x9a3a2c, 0.6),
  sign: finish(0xe9e7e0, 0.7),
});
