import { attribute, bool, cameraPosition, cameraViewMatrix, cross, dot, float, fract, interleavedGradientNoise, modelWorldMatrix, reference, screenCoordinate, mix, normalize, normalWorldGeometry, positionGeometry, positionWorld, smoothstep, tangentGeometry, tangentLocal, texture, uv, varying, vec3, vec4 } from "three/tsl";
import { DoubleSide, Vector3 } from "three/webgpu";
import { sunDirection, type F, type V3 } from "../frame.ts";
import { SurfaceMaterial, shared } from "../material.ts";
import { frameTick } from "../softShadow.ts";
import { groundGlow, sunColour, zenith } from "../sky.ts";
import { cutoutMap, surfaceMap } from "../textures.ts";
import { stance, type Species } from "./grow.ts";
import { lifted } from "./lift.ts";
import { windy } from "./wind.ts";

const ashBarkUrl = new URL("../tex/bark-ash.jpg", import.meta.url).href;
const pineBarkUrl = new URL("../tex/bark-pine.jpg", import.meta.url).href;
const leavesUrl = new URL("../tex/leaves.webp", import.meta.url).href;

/** Width of leaves.webp. */
export const LEAF_PIXELS = 2048;

type Tone = [number, number, number];
type Leaf = { summer: Tone; autumn: Tone; through: number; gloss: number };

// Linear reflectance of single leaves. Summer greens are those of a September leaf, duller and greyer than in June, and fitted to
// photographs of the Hill. Golds are fitted to the October 2015 photo. Only a maple of a red sort turns `RED`.
export const leaves: Record<Species, Leaf> = {
  ash: { summer: [0.098, 0.147, 0.045], autumn: [0.66, 0.40, 0.035], through: 1.0, gloss: 0.8 },
  maple: { summer: [0.086, 0.132, 0.044], autumn: [0.62, 0.33, 0.035], through: 0.8, gloss: 0.8 },
  locust: { summer: [0.135, 0.182, 0.052], autumn: [0.72, 0.50, 0.050], through: 1.1, gloss: 0.8 },
  elm: { summer: [0.088, 0.135, 0.044], autumn: [0.56, 0.39, 0.050], through: 0.9, gloss: 0.8 },
  oak: { summer: [0.080, 0.125, 0.042], autumn: [0.34, 0.15, 0.040], through: 0.7, gloss: 0.75 },
  linden: { summer: [0.092, 0.140, 0.046], autumn: [0.60, 0.41, 0.045], through: 0.9, gloss: 0.8 },
  lilac: { summer: [0.070, 0.112, 0.038], autumn: [0.24, 0.22, 0.05], through: 0.8, gloss: 0.7 },
  pine: { summer: [0.086, 0.136, 0.052], autumn: [0.22, 0.15, 0.05], through: 0.6, gloss: 0.85 },
  spruce: { summer: [0.088, 0.132, 0.132], autumn: [0.15, 0.2, 0.18], through: 0.25, gloss: 0.7 },
};

const RED = vec3(0.44, 0.05, 0.022);

const barks: Record<"pine" | "spruce" | "other", Tone> = { pine: [0.215, 0.135, 0.105], spruce: [0.19, 0.15, 0.125], other: [0.235, 0.205, 0.17] };

/** What the shaders read of a species. Written into the code, these numbers would give every species a shader of its own to build.
 * They hang on the species and not on the material, because the shadow pass draws with another material. */
function numbers(species: Species) {
  const { summer, autumn, through, gloss } = leaves[species];
  const from = { ...stance[species], summer: new Vector3(...summer), autumn: new Vector3(...autumn), through, gloss, bark: new Vector3(...barks[species === "pine" || species === "spruce" ? species : "other"]) };
  const one = (name: "through" | "gloss" | "height" | "radius" | "foot") => reference(name, "float", from) as unknown as F;
  const three = (name: "summer" | "autumn" | "bark") => reference(name, "vec3", from) as unknown as V3;
  return { summer: three("summer"), autumn: three("autumn"), through: one("through"), gloss: one("gloss"), bark: three("bark"), height: one("height"), radius: one("radius"), foot: one("foot") };
}
const known = new Map<Species, ReturnType<typeof numbers>>();
export function treeLook(species: Species) {
  let look = known.get(species);
  if (!look) known.set(species, (look = numbers(species)));
  return look;
}
export const barkTone = (species: Species) => treeLook(species).bark;

/** Bark at a brightness of 0 to 1, one half being its usual tone. Ponderosa plates are orange and their furrows grey. */
export const barkLight = (species: Species, value: F) => {
  const tone = barkTone(species).mul(value.mul(2));
  return (species === "pine" ? tone.mul(mix(vec3(0.72, 0.95, 1.12), vec3(1.16, 1.0, 0.86), smoothstep(0.2, 0.62, value))) : tone) as V3;
};

/** Color of a leaf. `own` is a random number for each spray, `open` its place in the crown, `season` as on the instance: how far
 * turned, warmth with 1 added for a tree that turns red, brightness. */
export function leafTone(species: Species, own: F, open: F, season: V3) {
  const look = treeLook(species);
  const red = season.y.greaterThan(0.5).select(float(1), float(0));
  const warm = season.y.sub(red);
  // Leaves in full sun and at the ends of branches turn first.
  const order = own.mul(0.65).add(open.oneMinus().mul(0.35));
  const turned = smoothstep(order.sub(0.16), order.add(0.16), season.x.mul(1.35).sub(0.17));
  const fresh = look.summer.mul(mix(vec3(1), vec3(1.35, 1.12, 0.85), own.mul(0.55).add(warm)));
  // No two trees turn quite the same colour. A warm one goes redder, a cool one yellower.
  const gold = mix(look.autumn, RED, red).mul(own.mul(0.35).add(0.8)).mul(mix(vec3(0.94, 1.12, 1.1), vec3(1.06, 0.88, 0.9), warm.mul(3).add(0.5).clamp(0, 1)));
  // Light deep in a crown has already passed through other leaves, which take out its blue.
  const filtered = mix(vec3(0.9, 1.04, 0.76), vec3(1), open);
  return mix(fresh, gold, turned).mul(filtered).mul(season.z) as V3;
}
/** Light that comes through a leaf is yellower than light off its face. It carries on mostly the way it was going, so a
 * crown glows most toward the sun, and least where other leaves have used the light up. */
export const leafGlow = (species: Species, colour: V3, open: F) => {
  const along = dot(normalize(positionWorld.sub(cameraPosition)), sunDirection).max(0).toVar();
  const square = along.mul(along);
  const ahead = square.mul(square).mul(square);
  return colour.mul(vec3(1.05, 1.25, 0.55)).mul(treeLook(species).through).mul(ahead.mul(0.9).add(0.9)).mul(mix(0.6, 1.1, open)) as V3;
};
/** How much of the sky a leaf sees past the others: little deep in a crown, yet never none. */
export const leafOpen = (open: F) => mix(0.5, 1, open.mul(open)) as F;
/** Light that reaches a leaf from inside its crown. A leaf lets through about as much as it throws back, so what comes from
 * behind it counts too: sky light that has found its way in, and the green light of sunlit leaves. Without it the shaded side
 * of a crown is black. It follows the sun, sky and ground of the hour, so by night only what the moon leaves is left. */
export const leafShade = (species: Species, colour: V3, open: F) => {
  const sky = vec3(0.93, 1, 1.03).mul(zenith).add(groundGlow as unknown as V3).mul(0.5 * WITHIN);
  const others = colour.mul(sunColour).mul(SUNLIT);
  // A leaf on the outside has the dark of the crown behind it, one inside has light all round.
  return colour.mul(vec3(1.08, 1.15, 0.75)).mul(treeLook(species).through).mul(sky.add(others)).mul(mix(1.3, 0.7, open)) as V3;
};
/** Share of the open sky that is left inside a crown, and share of what a leaf sees there that has the sun on it. */
const WITHIN = 0.45;
const SUNLIT = 0.25;
/** Metres of crown that take away about two thirds of the sunlight. */
const THIN = 0.9;
/** Light and dark within one spray. */
export const leafLight = (texel: F, own: F) => texel.mul(1.45).add(0.12).mul(own.mul(0.24).add(0.88)) as F;

/** A threshold that changes every frame settles into the true cover. */
export const ticking = (salt = 0) => fract(interleavedGradientNoise(screenCoordinate.xy.add(salt)).add(frameTick.mul(0.61803))) as F;
/** Where a leaf picture is cut. Close up its own edge is sharp, so the cut barely moves. From afar one pixel holds many
 * leaves, and the full range of cuts adds up to their true cover. `texels` is how many of the picture's a pixel spans.
 * `own` keeps sprays that lie behind each other from opening the same pixels. */
export const leafCut = (texels: F, own: F) => {
  const chance = fract(ticking().add(own.mul(7.31)));
  const afar = smoothstep(0.5, 2, texels);
  return mix(0.42, 0.48, afar).add(chance.sub(0.5).mul(mix(0.16, 0.7, afar))) as F;
};
/** Trees change models by swapping pixels. `share` above 0 keeps that share, below 0 it drops it. */
export const swapped = (share: F) => {
  const noise = ticking(37);
  return share.greaterThan(0).select(noise.lessThan(share), noise.greaterThanEqual(share.negate()));
};

/** The same change leaf by leaf, for crowns that stand against the sky. Swapped by pixels, the part of a crown that only one
 * model covers shows as a pale ghost of a tree. `tone` is the same for a leaf in every model, and is spread here so that
 * neighbors go at different times. */
export const leafTurn = (tone: F) => fract(tone.mul(7.31)) as F;
const leafSwapped = (share: F, tone: F) => {
  const turn = leafTurn(tone);
  return share.greaterThan(0).select(turn.lessThan(share), turn.greaterThanEqual(share.negate()));
};

const inView = (world: V3) => normalize(cameraViewMatrix.mul(vec4(world, 0)).xyz);

/** Leaves. Reads the per-tree attribute `season`: how far turned, warmth, brightness. */
export const foliageMaterial = (species: Species) =>
  new SurfaceMaterial("leaves", { name: "foliage-" + species, side: DoubleSide, alphaTest: 0.42 }, shared("leaves", species, () => foliageNodes(species)));

function foliageNodes(species: Species) {
  const map = cutoutMap(leavesUrl, 4);
  const leaf = attribute<"vec4">("leaf", "vec4");
  // How high the card hangs is told by how much it sways. The whole card moves by that, so no leaf is stretched.
  const crown = lifted(treeLook(species), leaf.z.sub(0.3).div(0.7) as F);
  const season = varying(crown.season);
  const texel = texture(map, uv()).bias(float(-0.9)).toVar();
  const open = leaf.x;
  const colour = leafTone(species, leaf.y as F, open as F, season.xyz as V3).mul(leafLight(texel.r as F, leaf.y as F)).toVar();

  const colorNode = vec4(colour, texel.a);
  const spot = uv().mul(LEAF_PIXELS);
  const alphaTestNode = leafCut(spot.dFdx().length().max(spot.dFdy().length()) as F, leaf.y as F);
  const roughnessNode = treeLook(species).gloss;
  const throughNode = leafGlow(species, colour as V3, open as F);
  const n = normalWorldGeometry;
  // Right and up in the leaf picture, turned with the tree as the normal is.
  const right = varying(vec4(modelWorldMatrix.mul(vec4(tangentLocal, 0)).xyz, tangentGeometry.w)).toVar();
  const across = normalize(right.xyz.sub(n.mul(dot(n, right.xyz)))).toVar();
  const upward = cross(n, across).mul(right.w);
  const normalNode = inView(n.add(across.mul(texel.g.sub(0.5).mul(1.5))).add(upward.mul(texel.b.sub(0.5).mul(1.5))) as V3);
  const aoNode = leafOpen(open as F);
  const emissiveNode = leafShade(species, colour as V3, open as F);
  const positionNode = windy(leaf.z as F, leaf.w.mul(leaf.z) as F, crown.lift);
  // A crown is not a wall. Light finds its way between the leaves and is used up over a metre or so. Each frame looks for
  // shade a different way toward the sun, and the smoothing pass adds them up to that slow fall.
  const deep = ticking(53).mul(0.93).oneMinus().log().negate().mul(THIN);
  const receivedShadowPositionNode = positionWorld.add(sunDirection.mul(deep));
  return { colorNode, emissiveNode, alphaTestNode, roughnessNode, throughNode, glareNode: float(0.3) as F, receivedShadowPositionNode, normalNode, aoNode, positionNode, maskNode: leafSwapped(season.w as F, leaf.y as F), maskShadowNode: bool(true) };
}

export const barkMaterial = (species: Species) => new SurfaceMaterial("bark", { name: "bark-" + species }, shared("bark", species, () => barkNodes(species)));

function barkNodes(species: Species) {
  const pine = species === "pine";
  const map = surfaceMap(pine ? pineBarkUrl : ashBarkUrl);
  const texel = texture(map, uv()).toVar();
  const n = normalWorldGeometry;
  const t = normalize(vec3(n.z, 0, n.x.negate().add(1e-4)));
  const b = cross(n, t);
  const colorNode = barkLight(species, texel.b as F);
  const roughnessNode = float(0.95);
  const tilt = texel.xy.mul(2).sub(1).mul(1.1);
  const normalNode = inView(n.add(t.mul(tilt.x)).add(b.mul(tilt.y)) as V3);
  const sway = attribute<"float">("sway", "float");
  const aoNode = mix(1, 0.45, sway);
  const crown = lifted(treeLook(species), positionGeometry.y.div(treeLook(species).height) as F);
  const positionNode = windy(sway as F, float(0) as unknown as F, crown.lift);
  const share = varying(crown.season.w);
  return { colorNode, roughnessNode, normalNode, aoNode, positionNode, maskNode: swapped(share as F), maskShadowNode: bool(true) };
}
