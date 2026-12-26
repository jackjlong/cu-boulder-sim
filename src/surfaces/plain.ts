import { float, materialColor, mix, texture, vec2 } from "three/tsl";
import { boxFrame, near, slope, tilted } from "./frame.ts";
import { SurfaceMaterial, shared, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;

/** Palette colors were chosen by eye on a screen. Real paint and plaster reflect a little less. */
export const REAL = 0.85;

/** Paint, plaster, roofing felt and other coated surfaces. The material keeps its own `color`, with light wear and grain. */
export function plain(look: Look = {}) {
  return new SurfaceMaterial("plain", { roughness: 0.85, ...look }, plainNodes());
}

export const plainNodes = () =>
  shared("plain", 0, () => {
    const grain = surfaceMap(grainUrl);
    const f = boxFrame();
    const fine = texture(grain, f.uv.div(0.5)).toVar();
    const close = near(f, 0.006);
    const wear = texture(grain, f.uv.div(vec2(1.3, 9))).b.sub(0.5).mul(0.22).add(texture(grain, f.uv.div(vec2(5.3, 4.1))).b.sub(0.5).mul(0.3));
    return {
      colorNode: materialColor.mul(REAL).mul(wear.add(1)).mul(mix(float(1), fine.b.mul(2), close.mul(0.2))),
      normalNode: tilted(f, slope(fine, close.mul(0.12))),
    };
  });
