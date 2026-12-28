import { Fn, dot, materialReference, mix, normalView, positionLocal, positionPrevious } from "three/tsl";
import { Color, MeshStandardMaterial, PhysicalLightingModel, type Material, type Vector3, type MeshStandardMaterialParameters, type Node, type NodeBuilder } from "three/webgpu";
import type { F, V3 } from "./frame.ts";

// Every surface is an ordinary three material with shader nodes attached, Clones,
// `instanceof MeshStandardMaterial` and live edits to `color` all work. Nodes are built once for each kind and set of
// options, so a hundred limestone materials share one shader.

export type Kind = "sandstone" | "limestone" | "tile" | "concrete" | "glass" | "metal" | "ground" | "bark" | "leaves" | "plain";
export type Look = MeshStandardMaterialParameters;

type Any = Node | null;
export type Nodes = {
  colorNode?: Any;
  emissiveNode?: Any;
  normalNode?: Any;
  roughnessNode?: Any;
  metalnessNode?: Any;
  aoNode?: Any;
  alphaTestNode?: Any;
  positionNode?: Any;
  maskNode?: Any;
  maskShadowNode?: Any;
  /** Where to look up the sun shadow, in world space. */
  receivedShadowPositionNode?: Any;
  /** 0 to 1: how much sun the surface's own bumps let through. */
  bumpShadeNode?: F | null;
  /** Colour of sunlight that passes through, for leaves and grass. */
  throughNode?: V3 | null;
  /** 0 to 1: how much of the glare of sun and sky is seen. Leaves and blades hide most of it from each other. */
  glareNode?: F | null;
  /** Sky light and reflections in place of the campus's own. */
  envNode?: Any;
};
const names = ["colorNode", "emissiveNode", "normalNode", "roughnessNode", "metalnessNode", "aoNode", "alphaTestNode", "positionNode", "maskNode", "maskShadowNode", "receivedShadowPositionNode", "bumpShadeNode", "throughNode", "glareNode", "envNode"] as const;

type Direct = Parameters<PhysicalLightingModel["direct"]>[0] & { lightDirection: V3; lightColor: V3; reflectedLight: { directDiffuse: V3; directSpecular: V3 } };

class SurfaceLighting extends PhysicalLightingModel {
  shade: F | null;
  through: V3 | null;
  glare: F | null;
  constructor(shade: F | null, through: V3 | null, glare: F | null) {
    super();
    this.glare = glare;
    this.shade = shade;
    this.through = through;
  }
  direct(input: Direct, builder: NodeBuilder) {
    const lightColor = (this.shade ? input.lightColor.mul(this.shade) : input.lightColor) as V3;
    if (this.through) {
      const behind = dot(normalView, input.lightDirection).negate().clamp(0, 1);
      input.reflectedLight.directDiffuse.addAssign(lightColor.mul(this.through).mul(behind).div(Math.PI));
    }
    const { directSpecular } = input.reflectedLight;
    const before = this.glare && directSpecular.toVar();
    super.direct({ ...input, lightColor } as never, builder);
    if (before) directSpecular.assign(mix(before, directSpecular, this.glare!));
  }
  indirectSpecular(builder: NodeBuilder) {
    const { indirectSpecular } = (builder.context as unknown as { reflectedLight: { indirectSpecular: V3 } }).reflectedLight;
    const before = this.glare && indirectSpecular.toVar();
    super.indirectSpecular(builder);
    // Open sky comes from all sides, so more of it finds a way in. Without it shaded grass turns to bottle green.
    if (before) indirectSpecular.assign(mix(before, indirectSpecular, this.glare!.mul(0.4).add(0.6)));
  }
}
// The renderer copies this onto its own node material and calls it there.
function setupLightingModel(this: Nodes) {
  return new SurfaceLighting(this.bumpShadeNode ?? null, this.throughNode ?? null, this.glareNode ?? null);
}

export class SurfaceMaterial extends MeshStandardMaterial {
  kind: Kind;
  setupLightingModel = setupLightingModel;
  constructor(kind: Kind = "sandstone", parameters: Look = {}, nodes: Nodes = {}) {
    super(parameters);
    this.kind = kind;
    Object.assign(this, nodes);
  }
  copy(source: this) {
    super.copy(source);
    this.kind = source.kind;
    const from = source as Nodes;
    for (const name of names) if (from[name] !== undefined) (this as Record<string, unknown>)[name] = from[name];
    return this;
  }
}

const built = new Map<string, Nodes>();
/** Nodes for a kind of surface, built the first time these options are asked for. */
export function shared(kind: string, options: unknown, build: () => Nodes): Nodes {
  const key = kind + JSON.stringify(options);
  let nodes = built.get(key);
  if (!nodes) built.set(key, (nodes = build()));
  return nodes;
}

/**
 * Numbers a shader reads from the material it draws. Written into the shader, every set of them would need a shader of its own,
 * and those are most of the wait on a first visit. `carry` puts them on the material and the other two read them.
 */
export function carry<M extends Material>(material: M, name: string, numbers: Record<string, number | Vector3>) {
  material.userData[name] = numbers;
  return material;
}
export const carried1 = (name: string) => materialReference("userData." + name, "float") as unknown as F;
export const carried3 = (name: string) => materialReference("userData." + name, "vec3") as unknown as V3;

/** The material's own `color`, which works as a tint. `base` is the color that leaves the surface as measured. */
export function tint(base: number | string = 0xffffff) {
  const c = new Color(base);
  const own = materialReference("color", "color") as unknown as V3;
  return own.div(new Color(Math.max(c.r, 0.01), Math.max(c.g, 0.01), Math.max(c.b, 0.01)) as never) as unknown as V3;
}

/** Add shader nodes to an ordinary material. The renderer picks them up. */
export const withNodes = <M extends Material>(material: M, nodes: Nodes) => Object.assign(material, nodes);

/**
 * For instances that stand still. Culling moves them to other slots, and three then compares each one with whatever
 * stood in its slot last frame, so the smoothing pass drops them for a frame. Their last place is their present one.
 */
export const standingStill = () => shared("still", 0, () => ({
  positionNode: Fn(() => {
    positionPrevious.assign(positionLocal);
    return positionLocal;
  })(),
}));

/** Vertex colors that a shader reads itself still belong to the palette. */
export const isPainted = (material: Material) => material.userData.painted === true;

/** Leaves of trees, but not grass blades. The renderer builds from its own copy of a material, so ask by name and not by class. */
export const isLeafy = (material: Material | null) => (material as { kind?: Kind } | null)?.kind === "leaves" && material!.alphaTest > 0;

export const isGlass = (material: Material) => material instanceof SurfaceMaterial && material.kind === "glass";
