import { materialMetalness, materialRoughness, texture, vec2 } from "three/tsl";
import { boxFrame, near, slope, tilted } from "./frame.ts";
import { SurfaceMaterial, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;

/** Painted or bronze metal: window bars, gutters, rails, lamp posts and benches. `color`, `roughness` and `metalness` count.
 * The shader reads them from the material, so every metal shares one. */
export function metal({ roughness = 0.42, metalness = 0.35, ...look }: Look = {}) {
  return new SurfaceMaterial("metal", { name: "metal", color: 0x24211f, roughness, metalness, ...look }, shared("metal", 0, () => {
    const grain = surfaceMap(grainUrl);
    const f = boxFrame();
    const worn = texture(grain, f.uv.div(vec2(1.7, 2.3))).b;
    return {
      colorNode: tint().mul(worn.add(0.5)),
      roughnessNode: materialRoughness.add(worn.sub(0.5).mul(0.35)),
      metalnessNode: materialMetalness,
      normalNode: tilted(f, slope(texture(grain, f.uv.div(0.25)), near(f, 0.003).mul(0.12))),
    };
  }));
}
