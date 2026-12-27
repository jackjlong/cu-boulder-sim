import {
  Color,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type BufferAttribute,
  type Material,
  type Object3D,
} from "three";
import { palette } from "./palette.ts";
import { SurfaceMaterial, isPainted, standingStill, withNodes, type Nodes } from "./surfaces/material.ts";
import { REAL, plainNodes } from "./surfaces/plain.ts";

export * from "./palette.ts";
export { glass as glassMaterial } from "./surfaces/glass.ts";

/** The multiplier that turns a finish painted as `from` into `to`. */
export function tint(to: number, from: number = palette.sandstone) {
  const target = new Color(to),
    base = new Color(from);
  return target.setRGB(target.r / base.r, target.g / base.g, target.b / base.b);
}

/**
 * Center a painted finish on a palette color and set how much its pieces
 * vary. Photographs give the pattern. The palette gives the color.
 */
export function settle(ctx: CanvasRenderingContext2D, hex: number, contrast: number) {
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const { data } = image;
  // One channel at a time. Alpha is left alone.
  for (let c = 0; c < 3; c++) {
    let mean = 0;
    for (let i = c; i < data.length; i += 4) mean += data[i];
    mean /= data.length / 4;
    const target = (hex >> (16 - 8 * c)) & 255;
    for (let i = c; i < data.length; i += 4) data[i] = target + (data[i] - mean) * contrast;
  }
  ctx.putImageData(image, 0, 0);
}

type Lab = [number, number, number];
function toLab({ r, g, b }: Color): Lab {
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [
    0.2105 * l + 0.7936 * m - 0.0041 * s,
    1.978 * l - 2.4286 * m + 0.4506 * s,
    0.0259 * l + 0.7828 * m - 0.8087 * s,
  ];
}
function fromLab([L, a, b]: Lab, target: Color) {
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3;
  const m = (L - 0.1056 * a - 0.0639 * b) ** 3;
  const s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  const clip = (v: number) => Math.max(0, Math.min(1, v));
  return target.setRGB(
    clip(4.0767 * l - 3.3077 * m + 0.231 * s),
    clip(-1.2684 * l + 2.6098 * m - 0.3413 * s),
    clip(-0.0042 * l - 0.7034 * m + 1.7076 * s),
  );
}
const families = [
  palette.sandstone,
  palette.brick,
  palette.limestone,
  palette.concrete,
  palette.tile,
  palette.bark,
  palette.path,
  palette.asphalt,
  palette.grass,
  palette.dryGrass,
  palette.leaf,
  palette.pine,
  palette.gold,
  palette.ink,
  palette.glass,
].map((hex) => toLab(new Color(hex)));
const limestoneFamily = families[2];
const darkest = toLab(new Color(palette.ink))[0];

/** Pull a builder's own tint toward the nearest palette family in place.
 * Lightness mostly survives, while limestone trim gets a slight lift for
 * legibility across longer sightlines. */
export function harmonize(color: Color) {
  const own = toLab(color);
  let near = families[0],
    best = Infinity;
  for (const family of families) {
    const d = (own[0] - family[0]) ** 2 + 5 * ((own[1] - family[1]) ** 2 + (own[2] - family[2]) ** 2);
    if (d < best) {
      best = d;
      near = family;
    }
  }
  let L = own[0];
  // Ease anything darker than ink up to it instead of clipping.
  if (L < darkest + 0.03) L = darkest + 0.03 * Math.exp((L - darkest - 0.03) / 0.12);
  // Keep limestone trim readable against sunlit sandstone at distance.
  else if (near === limestoneFamily && L > 0.72 && L < 0.91) L += (0.91 - L) * 0.16;
  return fromLab([L, own[1] + (near[1] - own[1]) * 0.18, own[2] + (near[2] - own[2]) * 0.18], color);
}

function harmonizeAttribute(attribute: BufferAttribute) {
  const color = new Color();
  const seen = new Map<number, [number, number, number]>();
  const last = new Color();
  let next: [number, number, number] | undefined;
  for (let i = 0; i < attribute.count; i++) {
    color.fromBufferAttribute(attribute, i);
    // Corners of a face share one color, and getHex is slow.
    if (!next || !color.equals(last)) {
      last.copy(color);
      const key = color.getHex();
      next = seen.get(key);
      if (!next) {
        harmonize(color);
        seen.set(key, (next = [color.r, color.g, color.b]));
      }
    }
    attribute.setXYZ(i, next[0], next[1], next[2]);
  }
  attribute.needsUpdate = true;
}

/**
 * Bring everything a builder produced into the shared look. Shared surfaces
 * already carry measured colors. What a builder mixed itself moves toward the
 * palette, reflects as much light as real paint does, and gets a little wear.
 * One-off textures are signs, whose printed colors stay as drawn.
 */
export function applyLook(...roots: Object3D[]) {
  const materials = new Set<Material>();
  const attributes = new Set<object>();
  for (const root of roots)
    root.traverse((object) => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
      const material = object.material as MeshStandardMaterial & Nodes;
      const lit = object.material instanceof MeshStandardMaterial;
      if (!lit && !isPainted(material)) return;
      if (object instanceof InstancedMesh && !material.positionNode && !object.userData.moves) withNodes(material, standingStill());
      const surface = material instanceof SurfaceMaterial;
      // The colors of the other shared surfaces are tints, not paint.
      const own = !surface || material.kind === "plain";
      if (own && !materials.has(material)) {
        materials.add(material);
        if (!material.userData.settled) {
          material.userData.settled = true;
          if (material.map) material.color.multiplyScalar(REAL);
          else {
            harmonize(material.color);
            if (!surface && !material.colorNode) withNodes(material, plainNodes());
          }
        }
      }
      // Tints over a texture or over a shared surface are multipliers, not colors.
      if (material.map || !own) return;
      const instanced = object instanceof InstancedMesh ? object.instanceColor : null;
      const painted = material.vertexColors || isPainted(material) ? object.geometry.getAttribute("color") : null;
      for (const attribute of [instanced, painted]) {
        if (!attribute || attributes.has(attribute)) continue;
        attributes.add(attribute);
        harmonizeAttribute(attribute as BufferAttribute);
      }
    });
}
