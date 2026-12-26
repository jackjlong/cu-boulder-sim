import { float, floor, fract, mix, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { DoubleSide } from "three/webgpu";
import { SHARP, bumpShadow, cellHash, near, slope, tilted, wallFrame, type Around, type F, type V2 } from "./frame.ts";
import { SurfaceMaterial, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;
const reliefUrl = new URL("./tex/roof-n.jpg", import.meta.url).href;

const COVER = 0.23;
const COURSE = 0.36;
const SIZE = vec2(8 * COVER, 5 * COURSE);

/** Clay barrel tile. Every tile takes its own colour from the measured blend of red, orange, buff and burnt brown.
 * Use `around` for domes: covers then narrow toward the top as laid tiles do. */
export function tile({ around, burnt = 0.13, ...look }: Look & { around?: Around; burnt?: number } = {}) {
  // Roof planes are single sheets. Both sides must draw into the shadow map or eaves throw no shade.
  return new SurfaceMaterial("tile", { name: "barrel-tile", shadowSide: DoubleSide, ...look }, shared("tile", [around, burnt], () => tileNodes(burnt, around)));
}

function tileNodes(burnt: number, around?: Around) {
  const relief = surfaceMap(reliefUrl, { anisotropy: 12 });
  const grain = surfaceMap(grainUrl);
  const f = wallFrame(around);
  const read = (offset: V2) => texture(relief, f.uv.add(offset).div(SIZE)).grad(f.dx.div(SIZE).mul(SHARP), f.dy.div(SIZE).mul(SHARP));
  const r = read(vec2(0) as V2).toVar();

  // Covers and pans are separate tiles, half a pitch apart.
  const across = f.uv.x.div(COVER);
  const pan = fract(across).sub(0.5).abs().greaterThan(0.33);
  const cell = vec2(floor(pan.select(across.add(0.5), across)), floor(f.uv.y.div(COURSE))) as V2;
  const salt = pan.select(float(0.5), float(0));
  const a = cellHash(cell.add(vec2(salt, 0)) as V2, 1);
  const b = cellHash(cell.add(vec2(0, salt)) as V2, 2);
  const red = vec3(0.42, 0.108, 0.072);
  const orange = vec3(0.60, 0.190, 0.122);
  const buff = vec3(0.54, 0.29, 0.21);
  const brown = vec3(0.17, 0.095, 0.088);
  const each = mix(mix(red, orange, b), buff, smoothstep(0.965, 0.985, a)).mul(b.mul(0.35).add(0.82));
  const own = mix(each, brown, smoothstep(burnt, burnt - 0.01, a));
  // The average of the blend above, for distances where one tile is under a pixel or two.
  const average = mix(mix(red, orange, 0.5), buff, 0.03).mul(1 - burnt).add(brown.mul(burnt));
  const seen = near(f, 0.55);
  const patches = texture(grain, f.uv.div(vec2(14, 9))).b.sub(0.5).mul(0.7).add(1);
  const speck = texture(grain, f.uv.div(0.45)).b;

  // Dirt gathers in the pans.
  const dirt = mix(0.26, 1.06, smoothstep(0.02, 0.55, r.b));
  // Each course ends in open tile mouths that stay dark.
  const up = fract(f.uv.y.div(COURSE)).mul(COURSE);
  const mouth = f.pixel.max(0.05);
  // The nose of a cover stands lower on the slope than the pan beside it, so the line runs in scallops.
  const lip = smoothstep(mouth, 0, up.sub(r.b.mul(-0.05).add(0.035)).abs()).mul(float(0.05).div(mouth));
  const colorNode = mix(average, own, seen).mul(patches).mul(dirt).mul(lip.mul(0.8).oneMinus()).mul(mix(1.18, 0.78, up.div(COURSE))).mul(mix(1, speck.mul(2), near(f, 0.006).mul(0.7))).mul(tint());
  const bumpShadeNode = bumpShadow(f, (o) => read(o).b as F, r.b as F, 0.1, 0.16, 0.7, 0.2);
  return { colorNode, roughnessNode: float(0.74), normalNode: tilted(f, slope(r, 1.15)), bumpShadeNode };
}

