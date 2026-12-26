import {
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Material,
  type MeshLambertMaterialParameters,
  type MeshStandardMaterialParameters,
} from "three";
import type { MeshLambertNodeMaterial, Node } from "three/webgpu";
import {
  Fn,
  abs,
  clamp,
  color,
  context,
  diffuseColor,
  dot,
  float,
  floor,
  length,
  materialReference,
  min,
  mix,
  normalViewGeometry,
  normalWorld,
  positionView,
  positionWorld,
  pow,
  reflect,
  smoothstep,
  vec3,
  vec4,
} from "three/tsl";
import { lumps, paintedSky, sightline, spotHash } from "./atmosphere.ts";
import { palette } from "./palette.ts";

/**
 * One factory for each kind of surface. A builder asks for `sandstone()` or
 * `glass()` and may pass its own color, texture or roughness. To change how a
 * kind looks across campus, change it here.
 *
 * The materials are ordinary three materials with shader nodes attached, so
 * `clone()`, `instanceof MeshStandardMaterial` and live edits keep working. Nodes
 * are shared by every material of a kind: a node made for each material would
 * make the renderer write and compile a new shader for each one.
 */
type ColorNode = MeshLambertNodeMaterial["colorNode"];
type Nodes = {
  colorNode?: ColorNode;
  emissiveNode?: Node | null;
  normalNode?: Node | null;
  roughnessNode?: Node | null;
  positionNode?: Node | null;
  /** Where to draw. Shadows ignore it unless `maskShadowNode` says otherwise. */
  maskNode?: Node | null;
  maskShadowNode?: Node | null;
};

/** Add shader nodes to an ordinary material. The renderer picks them up. */
export const withNodes = <M extends Material>(material: M, nodes: Nodes) => Object.assign(material, nodes);

export type Kind = "sandstone" | "limestone" | "tile" | "concrete" | "glass" | "metal" | "ground" | "bark";

export class SurfaceMaterial extends MeshStandardMaterial implements Nodes {
  kind: Kind;
  colorNode: ColorNode = null;
  emissiveNode: Node | null = null;
  normalNode: Node | null = null;
  roughnessNode: Node | null = null;
  maskNode: Node | null = null;
  maskShadowNode: Node | null = null;
  constructor(kind: Kind = "sandstone", parameters: MeshStandardMaterialParameters = {}) {
    super(parameters);
    this.kind = kind;
  }
  copy(source: this) {
    super.copy(source);
    for (const key of ["kind", "colorNode", "emissiveNode", "normalNode", "roughnessNode", "maskNode", "maskShadowNode"] as const)
      if (source[key] !== undefined) (this as Record<string, unknown>)[key] = source[key];
    return this;
  }
}

type Look = MeshStandardMaterialParameters;

// Stone and tile

const materialTint = materialReference("color", "color") as unknown as Node<"vec3">;
const picture = () => materialReference("map", "texture") as unknown as Node<"vec4">;

/**
 * Stone and tile keep their coursing at any distance, easing gently far away
 * while keeping sandstone buff apart from red terracotta roofs.
 */
const finishColor = Fn(() => {
  const printed = picture().toVar();
  const sharp = printed.rgb;
  // The smallest mip is the average color of the whole finish.
  const flat = context(picture(), { getTextureLevel: () => float(12) }).rgb as unknown as Node<"vec3">;
  const closeUp = float(1).sub(smoothstep(60, 320, length(positionView))).toVar();
  const far = float(1).sub(closeUp);
  const value = dot(flat, vec3(0.213, 0.715, 0.072));
  const red = clamp(flat.r.sub(flat.g).div(value.max(0.05)), 0, 2);
  const lifted = flat.mul(mix(1, 1.07, far.mul(smoothstep(0.4, 0.9, red).oneMinus())));
  const warmed = mix(lifted, lifted.mul(vec3(1.06, 0.94, 0.92)), far.mul(smoothstep(0.85, 1.45, red)).mul(0.35));
  const brush = lumps(positionWorld.mul(vec3(0.21, 0.34, 0.21)))
    .mul(0.6)
    .add(lumps(positionWorld.mul(vec3(0.8, 1.7, 0.8))).mul(0.4))
    .sub(0.5);
  const color = mix(warmed, sharp, mix(0.6, 1, closeUp))
    .mul(vec3(0.16, 0.17, 0.15).mul(brush).add(1))
    .mul(materialTint);
  // Carved lettering keeps its clear background.
  return vec4(color, printed.a);
})();

/** Give a material that already has a repeating texture the stone and tile treatment. */
export function paintFinish(material: MeshStandardMaterial & Nodes) {
  if (material.colorNode) return;
  material.colorNode = finishColor;
  material.needsUpdate = true;
}

const solid = (kind: Kind, base: Look) => (parameters: Look = {}) => {
  const material = new SurfaceMaterial(kind, { ...base, ...parameters });
  if (material.map) paintFinish(material);
  return material;
};

export const sandstone = solid("sandstone", { roughness: 0.93 });
export const limestone = solid("limestone", { color: palette.limestone, roughness: 0.78 });
export const tile = solid("tile", { roughness: 0.91 });
export const concrete = solid("concrete", { color: palette.concrete, roughness: 0.86 });
export const metal = solid("metal", { color: palette.ink, roughness: 0.48, metalness: 0.36 });

// Glass

/** A simple mirror of the painted sky. Neighboring panes tilt a little
 * differently, and a dim interior keeps them reading as openings. */
const paneMirror = Fn(() => {
  const ray = sightline.normalize();
  const pane = spotHash(floor(positionWorld.sub(normalWorld.mul(0.2)).mul(vec3(0.58, 0.37, 0.58)))).toVar();
  const bounce = reflect(ray, normalWorld).toVar();
  bounce.y.assign(abs(bounce.y).mul(0.8).add(0.06).add(pane.mul(0.16)));
  const edgeOn = pow(float(1).sub(min(1, abs(dot(ray, normalWorld)))), 3);
  const share = min(0.86, pane.mul(0.2).add(edgeOn.mul(0.6)).add(0.14));
  return mix(color(palette.glass).mul(0.42), paintedSky(bounce.normalize()).mul(0.74), share);
})();
/** Where a painted sash shows glass instead of its frame. */
const paneShare = Fn(() => smoothstep(0.16, 0.3, dot(picture().rgb, vec3(0.333))))();
const framed = { color: picture().rgb.mul(materialTint).mul(paneShare.oneMinus()), glow: paneMirror.mul(paneShare) };
const dark = vec3(0);

/** Window glass for any builder. Clones keep the finish. */
export function glassMaterial(parameters: Look = {}) {
  const material = new SurfaceMaterial("glass", { color: palette.glass, roughness: 0.2, ...parameters });
  // The mirror gives its own light. Only the sun's highlight is added to it.
  material.colorNode = material.map ? framed.color : dark;
  material.emissiveNode = material.map ? framed.glow : paneMirror;
  return material;
}
export const glass = glassMaterial;
export const isGlass = (material: Material) => material instanceof SurfaceMaterial && material.kind === "glass";

// Ground, bark and leaves. Their builders add the masks, wind and fading.

export const ground = (parameters: Look, colorNode: ColorNode) => {
  const material = new SurfaceMaterial("ground", { roughness: 0.96, ...parameters });
  material.colorNode = colorNode;
  return material;
};

export const bark = (parameters: Look) => new SurfaceMaterial("bark", { roughness: 0.96, ...parameters });

/** Thin leaves and blades, lit the same from both sides. `glow` is the share
 * of sunlight that comes through, which keeps shaded undersides readable. */
export function leaves(parameters: MeshLambertMaterialParameters, colorNode: ColorNode, glow: number) {
  return withNodes(new MeshLambertMaterial(parameters), {
    colorNode,
    normalNode: normalViewGeometry,
    emissiveNode: diffuseColor.rgb.mul(glow),
  });
}

/** Vertex colors that a shader reads itself still belong to the palette. */
export const isPainted = (material: Material) => material.userData.painted === true;
