import type { Material } from "three";
import { concrete, glass, limestone, metal, sandstone, tile } from "../surfaces.ts";
import { finish } from "../masonry.ts";

/** Every finish Leeds is made of. */
export type Finishes = Record<string, Material>;

/** The finishes of the running game. `src/surfaces` has better ones, which `lab.ts` here uses already. */
export function gameFinishes(): Finishes {
  const clay = tile({ color: 0xa4553d });
  return {
    front: sandstone({ color: 0xb48474 }),
    stone: sandstone({ color: 0xb58e72 }),
    panels: sandstone({ color: 0x8c5647 }),
    lime: limestone({ color: 0xd8ceb8 }),
    blush: limestone({ color: 0xccab9b }),
    concrete: concrete({ color: 0xbba18a }),
    cast: concrete({ color: 0xc2b6a4 }),
    buff: concrete({ color: 0xcdbc9f }),
    paving: concrete({ color: 0xbdb5a8 }),
    mulch: finish(0x4a3428, 1),
    tile: clay,
    dome: clay,
    glass: glass(),
    ...plainFinishes((color, roughness, metalness) => metal({ color, roughness, metalness })),
  };
}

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
  straw: finish(0xa88c5e, 0.95),
  husk: finish(0xc6ab7a, 0.95),
  amber: finish(0x9d774a, 0.95),
  thatch: finish(0x7f6b49, 1),
  hollow: finish(0x574a33, 1),
  cedar: finish(0xb49468, 0.9),
  notice: finish(0x9a3a2c, 0.6),
  sign: finish(0xe9e7e0, 0.7),
});
