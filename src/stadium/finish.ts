import { float, floor, fract, mix, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { Color, type Material, type Node } from "three/webgpu";
import { cellHash, near, slope, tilted, wallFrame, type V2 } from "../surfaces/frame.ts";
import { concrete, glass, limestone, metal, sandstone, stonePanels, tile, walk, asphalt, mulch, SurfaceMaterial } from "../surfaces/index.ts";
import { shared, tint } from "../surfaces/material.ts";
import { surfaceMap } from "../surfaces/textures.ts";
import { bank, turf } from "./turf.ts";

const grainUrl = new URL("../surfaces/tex/grain.jpg", import.meta.url).href;

/** Brown stadium brick in running bond, 203 by 67 mm with the joint. The colour is read from the street photographs. */
export function brick() {
  return new SurfaceMaterial("sandstone", { name: "stadium-brick" }, shared("stadium-brick", 0, () => {
    const f = wallFrame();
    const grain = surfaceMap(grainUrl);
    const size = vec2(0.203, 0.0677);
    const row = floor(f.uv.y.div(size.y));
    const cell = vec2(f.uv.x.div(size.x).add(fract(row.mul(0.5))), f.uv.y.div(size.y));
    const id = floor(cell) as V2;
    const edge = fract(cell).sub(0.5).abs().sub(0.5).negate().mul(size);
    const gap = edge.x.min(edge.y);
    const width = f.pixel.max(0.005);
    const seen = near(f, 0.05);
    const joint = smoothstep(width, width.mul(0.35), gap).mul(float(0.0075).div(width).min(1)).mul(seen).add(float(0.16).mul(seen.oneMinus()));
    const tone = mix(float(0.5), cellHash(id, 4), seen);
    const face = mix(vec3(0.115, 0.058, 0.043), vec3(0.24, 0.118, 0.08), tone);
    const drift = texture(grain, f.uv.div(vec2(9, 6))).b.sub(0.5).mul(0.35).add(1);
    const speck = texture(grain, f.uv.div(0.4)).b;
    const colorNode = mix(face, vec3(0.32, 0.27, 0.22), joint).mul(drift).mul(mix(float(1), speck.mul(2), near(f, 0.006).mul(0.5))).mul(tint());
    return { colorNode: colorNode as Node, roughnessNode: float(0.9), normalNode: tilted(f, slope(texture(grain, f.uv.div(0.4)), near(f, 0.006).mul(0.4))) };
  }));
}

const linear = (r: number, g: number, b: number) => new Color(r, g, b);

/** Every surface of the stadium by name. Made once and shared by near and far models. */
let made: Record<string, Material> | undefined;
export function finishes(): Record<string, Material> {
  if (made) return made;
  const paint = (color: number | Color, roughness = 0.5, metalness = 0.1) => metal({ color, roughness, metalness });
  const lit = (color: number, glow: number) => concrete({ boards: false, color, emissive: color, emissiveIntensity: glow });
  const level = -8.05;
  return (made = {
    sandstone: sandstone(),
    brick: brick(),
    cast: concrete(),
    precast: limestone({ color: 0xd9ccb0 }),
    trim: limestone(),
    panels: stonePanels({ wide: 1.3, high: 0.85, color: 0x9c7164 }),
    concrete: concrete({ boards: false, color: 0xc6ac8e }),
    step: concrete({ boards: false, color: 0xc9b194 }),
    // The rows under the benches are darker than the aisles, and rust brown below the gold ones.
    worn: concrete({ boards: false, color: 0xa89985 }),
    stained: concrete({ boards: false, color: 0xa9845e }),
    wallpaint: paint(0x17181a, 0.65, 0.05),
    floor: concrete({ boards: false, color: 0xa99a88 }),
    under: concrete({ boards: false, color: 0xb6a896 }),
    block: concrete({ boards: false, color: 0xd9d0be }),
    goldwall: concrete({ boards: false, color: 0xc6b290 }),
    // The concourses are lit by tubes. Nothing in the game casts that light, so these surfaces carry its glow themselves.
    hall: lit(0xd9d0be, 0.16),
    hallfloor: lit(0xa99a88, 0.13),
    hallgold: lit(0xc6b290, 0.14),
    halltop: lit(0xb6a896, 0.12),
    tube: metal({ color: 0xf4f2ea, roughness: 0.4, metalness: 0, emissive: 0xfff4e0, emissiveIntensity: 1.6 }),
    // Walls deep under the club, which hardly get any light.
    shade: concrete({ boards: false, color: 0x5d5750 }),
    paving: walk({ joints: 3 }),
    plaza: walk({ joints: 2.4 }),
    asphalt: asphalt(),
    mulch: mulch(),
    turf: turf(),
    bank: bank(),
    silver: paint(linear(0.5, 0.5, 0.5), 0.42, 0.55),
    gold: paint(linear(0.6, 0.43, 0.2), 0.5, 0.15),
    white: paint(linear(0.7, 0.7, 0.68), 0.45, 0.15),
    cream: paint(linear(0.66, 0.54, 0.35), 0.5, 0.15),
    // What the planks and the bare steps between them mix to from far away.
    farsilver: concrete({ boards: false, color: 0xaaa093 }),
    fargold: concrete({ boards: false, color: 0xb0926a }),
    farwhite: concrete({ boards: false, color: 0xc2b8aa }),
    farcream: concrete({ boards: false, color: 0xbba27c }),
    chair: paint(0x1c1e22, 0.6, 0.05),
    steel: paint(0x6d747c, 0.5, 0.4),
    frame: paint(0x3a3b3d, 0.45, 0.35),
    pale: paint(0xa8a59c, 0.5, 0.25),
    black: paint(0x141517, 0.45, 0.3),
    soffit: paint(0x54504a, 0.8, 0),
    gutter: paint(0x4d3b30, 0.5, 0.4),
    ribbon: paint(0xb3202a, 0.8, 0),
    orange: paint(0xd4691e, 0.7, 0),
    cladding: paint(linear(0.42, 0.42, 0.41), 0.42, 0.45),
    siding: paint(linear(0.5, 0.49, 0.47), 0.55, 0.2),
    deck: concrete({ boards: false, color: 0xcfc6b8 }),
    solar: paint(0x131a26, 0.25, 0.3),
    lamp: paint(0xf0efe8, 0.25, 0.1),
    glass: glass({ room: { wide: 3.4, high: 3.9, deep: 6, floor: level } }),
    clubglass: glass({ room: { wide: 4.6, high: 3.6, deep: 7, floor: 15.1 }, mirror: 0.16 }),
    dark: paint(0x0d0e10, 0.95, 0),
    tile: tile(),
  });
}
