import { Fn, dot, interleavedGradientNoise, float, floor, fract, materialRoughness, max, mix, screenCoordinate, select, smoothstep, texture, userData, vec2, vec3 } from "three/tsl";
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Vector3, type MeshStandardMaterial, type Node } from "three/webgpu";
import { SHARP, cellHash, near, slope, sunDirection, tilted, wallFrame, type F, type V2, type V3 } from "../surfaces/frame.ts";
import { concrete, glass, koelbelMix, limestone, metal, mixedBlend, quietBlend, sandstone, stonePanels, tile } from "../surfaces/index.ts";
import { SurfaceMaterial, carried1, carried3, carry, shared, tint, type Look, type Nodes } from "../surfaces/material.ts";
import { glassPart } from "../surfaces/glass.ts";
import { frameTick } from "../surfaces/softShadow.ts";
import { surfaceMap } from "../surfaces/textures.ts";
import { apart, colourOf, either, mixNumbers, own1, own3, stripe } from "./courses.ts";
import { asphaltShingles, blocks, clapboard, fieldstone, keyOf, namedFinishes, paintedRail, paintedWood, stucco, wallShingles, type Blocks, type Finish } from "./finish.ts";
import { fieldstoneNodes } from "./fieldstone.ts";
import { lappedNodes } from "./lapped.ts";
import { TONE_ONE } from "./mesh.ts";
import { supplyFinishes } from "./site.ts";

// Tests run without a bundler and cannot import a picture.
const grainUrl = new URL("../surfaces/tex/grain.jpg", import.meta.url).href;

// Finish names turned into materials. Stone, tile, glass, limestone, concrete and metal come from src/surfaces. What it
// lacks is made here with the same shader pieces: laid blocks, plain clay, wood, boarding and roof gravel.

const rgb = (v: readonly [number, number, number]) => vec3(...v) as unknown as V3;

/** What the shader of coursed blocks reads of them. */
function numbers(o: Blocks) {
  const brick = isBrick(o);
  // Mortar stands `recess` metres behind the face, and `face` is how coarse the face itself is.
  return { ...mixNumbers(o), recess: brick ? 0.0045 : 0, face: brick ? 0.4 + Math.min(o.rough, 0.6) * 0.5 : 0.3 };
}

/** Blocks the size of a brick in even courses. Whatever `rough` says, a brick has a flat face, sharp edges and mortar a little behind it. */
const isBrick = (o: Blocks) => !o.broken && o.gap > 0 && o.high >= 0.05 && o.high <= 0.09 && o.long <= 0.32;

/** Boards and shingles that overlap, coats of paint and plaster, painted iron, fieldstone and coursed blocks. */
function laid(o: Blocks): SurfaceMaterial {
  if (o.lay === "coat") return plain("coat", o.mix[0].color, o.sheen ?? 0.6, { grainy: o.grain ?? 0.2, relief: o.relief ?? 0.07, size: o.grainWide ?? 0.4, drift: o.drift ?? 0.1 });
  if (o.lay === "lapped") {
    const { butt = 0.01, ragged = 0, sheen = 0.64, grain = 0.12, grainWide = 2.2, grainHigh = 0.16, relief = 0.1, drift = 0.12, worn = 0, warp = 0.02 } = o;
    return carry(new SurfaceMaterial("sandstone", { name: "lapped" }, lappedNodes(surfaceMap(grainUrl))), "blocks", { ...mixNumbers(o), butt, ragged, sheen, grain, grainWide, grainHigh, relief, drift, worn, warp });
  }
  if (o.lay === "fieldstone") return carry(new SurfaceMaterial("sandstone", { name: "fieldstone" }, fieldstoneNodes(surfaceMap(grainUrl))), "blocks", mixNumbers(o));
  // Paint hides the metal, so this shines like paint and not like bronze.
  if (o.lay === "enamel") return metal({ color: new Color(...o.mix[0].color), roughness: o.sheen ?? 0.48, metalness: 0 });
  return coursed(o);
}

/** Coursed blocks: ashlar, brick, slates and shingles. There are four shaders for all of them: even or broken courses, sawn or split. */
function coursed(o: Blocks): SurfaceMaterial {
  const broken = !!o.broken, split = o.rough > 0.05 && !isBrick(o);
  return carry(new SurfaceMaterial("sandstone", { name: "blocks" }, laidNodes(broken, split)), "blocks", numbers(o));
}

const laidNodes = (broken: boolean, rough: boolean) =>
  shared("blocks", [broken, rough], () => {
    const o = { high: own1("high"), long: own1("long"), gap: own1("gap"), rough: own1("rough"), vary: own1("vary"), joint: own3("joint"), broken };
    const grain = surfaceMap(grainUrl);
    const f = wallFrame();
    const coarse = rough && o.broken;
    // Thin split slabs are laid as rubble. Tall blocks and smoother faces are ashlar and keep their courses.
    const rubble = (coarse ? smoothstep(float(0.45), float(0.8), o.rough).mul(smoothstep(float(0.2), float(0.12), o.high)).toVar() : float(0)) as F;
    // Broken edges wander by up to a centimetre or so. The coarse picture has no grain, and is the same at every distance.
    const wander = coarse ? texture(grain, f.uv.div(vec2(2.9, 1.7))).level(float(4)).toVar() : null;
    const laidAt = (wander ? f.uv.add(wander.xy.sub(0.5).mul(o.high.min(0.12)).mul(vec2(6, 3.6)).mul(rubble.mul(0.8).add(0.2))) : f.uv).toVar() as V2;
    // Courses go in pairs that share a height, so broken courses still line up around corners.
    const pair = laidAt.y.div(o.high.mul(2)), group = floor(pair).toVar() as F, inPair = fract(pair);
    const even = o.broken ? cellHash(vec2(group, 5) as V2).mul(0.3).add(0.35) : float(0.5);
    // In rubble both courses of a pair break at the same places. Between breaks the bed joint sits at its own height, and now
    // and then one stone fills both courses.
    const loose = rubble.greaterThan(0.5);
    let cut = even as F;
    if (coarse) {
      const reach = cellHash(vec2(group.mul(2), 7) as V2).mul(0.6).add(0.7).mul(o.long.mul(2));
      const stretch = vec2(floor(laidAt.x.div(reach).add(cellHash(vec2(group.mul(2), 13) as V2))), group) as V2;
      const step = cellHash(stretch, 51).mul(0.44).add(0.28);
      cut = loose.select(cellHash(stretch, 52).greaterThan(0.84).select(float(2), step), even).toVar() as F;
    }
    const upper = inPair.greaterThan(cut);
    const row = group.mul(2).add(upper.select(float(1), float(0))).toVar() as F;
    const tall = upper.select(float(1).sub(cut), cut.min(1)).mul(o.high.mul(2));
    const v = upper.select(inPair.sub(cut), inPair).mul(o.high.mul(2));
    const key = coarse ? loose.select(group.mul(2), row) as F : row;
    const long = cellHash(vec2(key, 7) as V2).mul(o.broken ? 0.6 : 0).add(o.broken ? 0.7 : 1).mul(o.long.mul(2));
    const shift = o.broken ? cellHash(vec2(key, 13) as V2) : fract(row.mul(0.25));
    const two = laidAt.x.div(long).add(shift), at = floor(two), inTwo = fract(two);
    const split = o.broken ? cellHash(vec2(at, row) as V2, 3).mul(0.36).add(0.32) : float(0.5);
    const right = inTwo.greaterThan(split);
    const id = vec2(at.mul(2).add(right.select(float(1), float(0))), row).toVar() as V2;
    const wide = right.select(float(1).sub(split), split).mul(long);
    const u = right.select(inTwo.sub(split), inTwo).mul(long);
    // Signed metres to the nearest joint in each direction.
    const du = u.min(wide.sub(u)), dv = v.min(tall.sub(v));
    // Metres under a pixel along the course and up the wall. Seen at a slant they differ a lot, and courses last longest.
    const along = f.dx.x.abs().max(f.dy.x.abs()).toVar() as F, upward = f.dx.y.abs().max(f.dy.y.abs()).toVar() as F;
    const line = (d: F, pixel: F) => {
      const width = max(pixel, o.gap.mul(0.5));
      return smoothstep(width.mul(1.35), width.mul(0.55), d).mul(o.gap.mul(0.5).div(width));
    };
    // Even courses repeat, so their joints can be summed over the pixel. The edge of a brick is worn by about a millimetre.
    const sawn = !broken && !rough;
    const wideX = along.max(0.0015).toVar() as F, wideY = upward.max(0.0015).toVar() as F;
    const joint = (sawn
      ? either(stripe(u.add(o.gap.mul(0.5)) as F, o.long, o.gap, wideX), stripe(v.add(o.gap.mul(0.5)) as F, o.high, o.gap, wideY))
      : line(du as F, along).max(line(dv as F, upward))).toVar() as F;

    const clear = (high: F, long: F) => apart(high, upward).mul(apart(long, along));
    let beyond = own3("average");
    if (rough) {
      // From further off a rubble wall still shows patches, where a few stones of one colour lie together.
      const band = floor(f.uv.y.div(o.high.mul(3))), patch = vec2(floor(f.uv.x.div(o.long.mul(2.2)).add(cellHash(vec2(band, 41) as V2))), band) as V2;
      beyond = mix(beyond, colourOf(patch), clear(o.high.mul(2.6) as F, o.long.mul(2) as F).mul(0.42)) as V3;
    }
    const own = mix(beyond, colourOf(id), clear(o.high.mul(0.95) as F, o.long.mul(0.8) as F));
    const fine = texture(grain, f.uv.div(0.5)).toVar(), close = near(f, 0.006);
    const drift = texture(grain, f.uv.div(vec2(23, 17))).b.sub(0.5).mul(0.3).add(texture(grain, f.uv.div(vec2(2.7, 1.9))).b.sub(0.5).mul(0.35));
    let slopes: V2;
    let shade: F = float(1) as F;
    let sunk: { aoNode: F; bumpShadeNode: F } | undefined;
    const nearLeft = u.lessThan(wide.sub(u)).select(float(-1), float(1)), nearFoot = v.lessThan(tall.sub(v)).select(float(-1), float(1));
    if (rough) {
      // A split face: broad hollows that differ from stone to stone, one lean per stone, and rounded edges.
      const by = vec2(cellHash(id, 31), cellHash(id, 32)).mul(8);
      const read = (size: V2) => texture(grain, f.uv.add(by).div(size)).grad(f.dx.div(size).mul(SHARP), f.dy.div(size).mul(SHARP));
      // Sandstone splits along its beds, so the smaller chips run level.
      const lumps = read(vec2(1.9, 1.5) as V2), chips = read(vec2(1.15, 0.27) as V2);
      const tip = vec2(cellHash(id, 33).sub(0.5), cellHash(id, 34).sub(0.5)).mul(o.rough.mul(0.34)).mul(near(f, 0.06));
      const roll = (d: Node, side: Node) => smoothstep(0.055, 0.0, d as F).mul(side as F);
      const lean = vec2(roll(du, nearLeft), roll(dv, nearFoot));
      slopes = slope(lumps, near(f, 0.05).mul(o.rough.mul(1.5))).add(slope(chips, near(f, 0.025).mul(o.rough.mul(0.9)))).add(tip).add(lean.mul(o.rough.mul(0.75)).mul(near(f, 0.05))).add(slope(fine, close.mul(0.7))) as V2;
      shade = mix(float(1), lumps.b.sub(0.5).mul(1.1).add(chips.b.sub(0.5).mul(0.6)).add(1), near(f, 0.08).mul(o.rough.mul(0.8))) as F;
      // The lower edge of a rough stone shades the joint under it.
      // Stones stand out by different amounts, so some throw a deep line and some hardly any.
      const proud = coarse ? mix(float(0.35), cellHash(id, 35).mul(0.55).add(0.25), rubble) : float(0.35);
      shade = shade.mul(smoothstep(0.05, 0, tall.sub(v)).mul(o.rough.min(1.2).mul(proud)).mul(near(f, 0.06)).oneMinus()) as F;
    } else slopes = slope(fine, close.mul(own1("face"))) as V2;
    if (sawn) {
      const recess = own1("recess"), brick = recess.greaterThan(0).select(float(1), float(0));
      // The face falls back to the mortar over the last three millimetres, and no brick is laid quite true.
      const edge = (d: F, side: F) => smoothstep(0.0032, 0.0008, d.sub(o.gap.mul(0.5)).abs() as F).mul(side) as F;
      const askew = vec2(cellHash(id, 33).sub(0.5), cellHash(id, 34).sub(0.5)).mul(0.05).mul(near(f, 0.03)).mul(joint.oneMinus());
      slopes = slopes.add(vec2(edge(du as F, nearLeft as F), edge(dv as F, nearFoot as F)).mul(near(f, 0.007).mul(0.55)).add(askew).mul(brick)) as V2;
      // Kilns leave clouds of darker and paler clay, and one end of a brick is often burnt more than the other.
      const clouds = texture(grain, f.uv.add(vec2(cellHash(id, 31), cellHash(id, 32)).mul(8)).div(vec2(1.1, 0.7))).b.sub(0.5);
      const burnt = u.div(wide).sub(0.5).mul(cellHash(id, 36).sub(0.5));
      shade = mix(float(1), clouds.mul(1.3).add(burnt.mul(0.35)).add(1), near(f, 0.03).mul(brick)) as F;
      // The sun reaches past the edge of a brick only so far into the joint. These strips of shade shrink with distance like the joints.
      const rise = dot(sunDirection, f.n).max(0.08), aside = dot(sunDirection, f.t).toVar();
      const deep = (way: F) => recess.mul(way.abs()).div(rise).min(o.gap).max(1e-5).toVar() as F;
      const down = deep(dot(sunDirection, f.b) as F), across = deep(aside as F);
      const under = stripe(v.sub(o.gap.mul(0.5)).add(down) as F, o.high, down, wideY);
      const beside = stripe(aside.greaterThan(0).select(u.sub(o.gap.mul(0.5)).add(across), u.add(o.gap.mul(0.5))) as F, o.long, across, wideX);
      sunk = { bumpShadeNode: either(under, beside).mul(brick).mul(0.9).oneMinus() as F, aoNode: joint.mul(brick).mul(0.3).oneMinus() as F };
    }
    const base = mix(own.mul(shade), o.joint, joint);
    return {
      colorNode: base.mul(drift.add(1)).mul(mix(float(1), fine.b.mul(2), close.mul(0.5))).mul(tint()),
      roughnessNode: float(0.9),
      normalNode: tilted(f, slopes),
      ...sunk,
    };
  });

type Coat = { grainy?: number; relief?: number; size?: number; drift?: number };
/** One colour with a little grain: clay, paint, plaster, vent darkness. All of it travels with the material, so they share one
 * shader. `size` is the width of the grain picture in metres and `drift` how far the tone wanders over a few metres. */
const plain = (name: string, colour: readonly [number, number, number], roughness: number, { grainy = 0.5, relief = 0, size = 0.4, drift = 0 }: Coat = {}) =>
  carry(new SurfaceMaterial("concrete", { name, roughness }, shared("plain-finish", 0, () => {
    const f = wallFrame(), grain = surfaceMap(grainUrl), close = near(f, 0.006).toVar();
    const fine = texture(grain, f.uv.div(carried1("plain.size"))).toVar();
    const wear = texture(grain, f.uv.div(vec2(4.3, 3.1))).b.sub(0.5).mul(carried1("plain.drift")).add(1);
    return {
      colorNode: carried3("plain.colour").mul(mix(float(1), fine.b.mul(2), close.mul(carried1("plain.grainy")))).mul(wear).mul(tint()),
      roughnessNode: materialRoughness,
      normalNode: tilted(f, slope(fine, close.mul(carried1("plain.relief")))),
    };
  })), "plain", { colour: new Vector3(...colour), grainy, relief, size, drift });

/** Boards laid across `v`, or upright grain when `board` is 0. */
const timber = (name: string, colour: readonly [number, number, number], board: number, roughness: number) =>
  new SurfaceMaterial("concrete", { name }, shared("timber-" + name, 0, () => {
    const f = wallFrame();
    const grain = texture(surfaceMap(grainUrl), f.uv.div(board ? vec2(2.2, 0.16) : vec2(0.11, 2.4))).b.sub(0.5);
    let colorNode = rgb(colour).mul(grain.mul(mix(float(0.3), float(1.1), near(f, 0.012))).add(1)).mul(tint()) as V3;
    if (board) {
      const at = fract(f.uv.y.div(board)).sub(0.5).abs().sub(0.5).negate().mul(board);
      const width = max(f.pixel, float(0.006));
      colorNode = colorNode.mul(smoothstep(width, 0, at).mul(float(0.006).div(width)).mul(0.65).oneMinus()) as V3;
    }
    return { colorNode, roughnessNode: float(roughness) };
  }));

const gravelTop = () =>
  new SurfaceMaterial("ground", { name: "roof-gravel" }, shared("roof-gravel", 0, () => {
    const f = wallFrame(), grain = surfaceMap(grainUrl);
    const stones = texture(grain, f.uv.div(0.35)), patches = texture(grain, f.uv.div(vec2(11, 7))).b.sub(0.5);
    return {
      colorNode: vec3(0.36, 0.335, 0.30).mul(patches.mul(0.6).add(1)).mul(mix(float(1), stones.b.mul(2), near(f, 0.02))).mul(tint()),
      roughnessNode: float(0.95),
      normalNode: tilted(f, slope(stones, near(f, 0.012).mul(0.9))),
    };
  }));

const redAshlar = blocks({
  high: 0.11, long: 0.36, broken: true, gap: 0.008, rough: 0.4, vary: 0.09, joint: [0.38, 0.205, 0.145],
  mix: [{ color: [0.52, 0.205, 0.125], share: 5 }, { color: [0.57, 0.245, 0.15], share: 3 }, { color: [0.46, 0.175, 0.11], share: 2 }, { color: [0.60, 0.31, 0.20], share: 1 }],
});
const buffAshlar = blocks({
  high: 0.42, long: 0.95, broken: true, gap: 0.016, rough: 1.2, vary: 0.1, joint: [0.33, 0.265, 0.2],
  mix: [{ color: [0.54, 0.435, 0.32], share: 5 }, { color: [0.59, 0.49, 0.375], share: 3 }, { color: [0.49, 0.37, 0.27], share: 2 }, { color: [0.51, 0.43, 0.36], share: 1 }],
});
// Hue from two photographs of the Visual Arts Complex: green 0.70 and blue 0.52 of red in the sun.
const thinSlabs = blocks({
  high: 0.078, long: 0.4, gap: 0.009, rough: 0.6, vary: 0.17, broken: true, joint: [0.15, 0.10, 0.08],
  mix: [{ color: [0.38, 0.225, 0.155], share: 5 }, { color: [0.27, 0.155, 0.11], share: 2.5 }, { color: [0.52, 0.39, 0.235], share: 1.5 }, { color: [0.62, 0.53, 0.42], share: 1.2 }],
});
const brickBlocks = blocks({
  high: 0.068, long: 0.21, gap: 0.01, rough: 0, vary: 0.16, joint: [0.42, 0.38, 0.33],
  mix: [{ color: [0.36, 0.13, 0.085], share: 5 }, { color: [0.42, 0.17, 0.11], share: 3 }, { color: [0.26, 0.10, 0.08], share: 2 }],
});
const slate = blocks({
  high: 0.19, long: 0.28, gap: 0.012, rough: 0, vary: 0.2, joint: [0.05, 0.05, 0.055],
  mix: [{ color: [0.135, 0.14, 0.15], share: 5 }, { color: [0.17, 0.16, 0.165], share: 3 }, { color: [0.115, 0.125, 0.12], share: 2 }],
});
const shingle = blocks({
  high: 0.14, long: 0.3, gap: 0.012, rough: 0, vary: 0.13, joint: [0.12, 0.1, 0.088],
  mix: [{ color: [0.27, 0.225, 0.195], share: 5 }, { color: [0.32, 0.27, 0.235], share: 3 }, { color: [0.22, 0.185, 0.165], share: 2 }],
});

const makers: Record<(typeof namedFinishes)[number], () => MeshStandardMaterial> = {
  sandstone: () => sandstone(),
  sandstoneRose: () => sandstone({ mix: koelbelMix }),
  sandstoneThin: () => laid(thinSlabs),
  limestone: () => limestone(),
  buff: () => limestone({ color: 0xd8bf9c }),
  concrete: () => concrete({ boards: false }),
  boards: () => concrete(),
  panels: () => stonePanels(),
  buffRock: () => laid({ ...buffAshlar, high: 60, long: 90, broken: false, vary: 0, rough: 0.9 }),
  brick: () => laid(brickBlocks),
  redAshlar: () => laid(redAshlar),
  buffAshlar: () => laid(buffAshlar),
  tile: () => tile(),
  tileMixed: () => tile({ blend: mixedBlend }),
  tileQuiet: () => tile({ blend: quietBlend, spread: 0.24 }),
  clay: () => plain("clay", [0.45, 0.13, 0.048], 0.8),
  clayDark: () => plain("clay-dark", [0.055, 0.026, 0.02], 0.9),
  slate: () => laid(slate),
  shingle: () => laid(shingle),
  asphalt: () => laid(asphaltShingles()),
  gravel: gravelTop,
  metal: () => metal(),
  black: () => metal({ color: 0x17181a, roughness: 0.4 }),
  paintedRail: () => laid(paintedRail()),
  steel: () => metal({ color: 0x9b9c9a, roughness: 0.4, metalness: 0.7 } as Look),
  copper: () => metal({ color: 0x6b4334, roughness: 0.45, metalness: 0.55 } as Look),
  verdigris: () => metal({ color: 0x6f9484, roughness: 0.7, metalness: 0.15 } as Look),
  wood: () => timber("varnished-wood", [0.235, 0.068, 0.028], 0, 0.38),
  boarding: () => timber("boarding", [0.30, 0.125, 0.065], 0.09, 0.6),
  whitePaint: () => laid(paintedWood([0.72, 0.71, 0.67])),
  fieldstone: () => laid(fieldstone()),
  clapboard: () => laid(clapboard()),
  wallShingles: () => laid(wallShingles()),
  stucco: () => laid(stucco()),
  paintedWood: () => laid(paintedWood()),
  glass: () => glass({ fitted: true }),
  glassHome: () => glass({ fitted: true, home: true }),
  glassOffice: () => glass({ fitted: true, mirror: 0.2, through: [0.42, 0.52, 0.52] }),
  dark: () => plain("dark", [0.012, 0.011, 0.01], 0.95, { grainy: 0 }),
};

type Trio = { plain: MeshStandardMaterial; leaving: MeshStandardMaterial; arriving: MeshStandardMaterial };
const made = new Map<string, Trio>();

/** Hand-over between the near and far versions. Each pixel belongs to one of them, and the smoothing pass blends the grain away. */
const share = () => Fn(() => fract(interleavedGradientNoise(screenCoordinate.xy).add(frameTick.mul(0.61803))))() as F;

/**
 * The renderer knows a shader by the nodes it is made of, so every finish has to get the same ones. New nodes for each
 * finish would build the same shader again, about 35 ms each at the start.
 */
const wrapped = new Map<unknown, Node>();
const once = (from: unknown, make: () => unknown): never => {
  let node = wrapped.get(from);
  if (!node) wrapped.set(from, (node = make() as Node));
  return node as never;
};
const fadeOf = () => userData("fade", "float") as unknown as F;

function trio(finish: Finish): Trio {
  const key = keyOf(finish);
  let found = made.get(key);
  if (!found) {
    const first = typeof finish === "string" ? makers[finish]() : laid(finish);
    const variant = (way?: "leaving" | "arriving") => {
      const own = first.clone() as MeshStandardMaterial & Required<Nodes>;
      own.name = "kit-" + (typeof finish === "string" ? finish : "blocks");
      own.vertexColors = true;
      // Material.copy writes user data out as text and reads it back, which would leave plain objects here.
      own.userData = { ...first.userData };
      // Tones are stored a little under full so that a stone can also be lighter than its neighbours.
      const { colorNode, emissiveNode } = own;
      // Glass keeps other things in its corners. Far windows store how much of them is glass. See glazing in openings.ts.
      if (emissiveNode) {
        own.vertexColors = false;
        own.emissiveNode = once(emissiveNode, () => (emissiveNode as unknown as V3).mul(glassPart()));
      } else own.colorNode = once(colorNode, () => (colorNode as unknown as V3).mul(1 / TONE_ONE));
      if (way) {
        own.userData.leaving = way === "leaving" ? 1 : 0;
        own.maskNode = once("fade", () => {
          const left = share().greaterThan(fadeOf());
          return select(carried1("leaving").greaterThan(0.5), left, left.not());
        });
      }
      return own;
    };
    found = { plain: variant(), leaving: variant("leaving"), arriving: variant("arriving") };
    made.set(key, found);
  }
  return found;
}

/** Call once before any hall is built. The game's entry and the lab both do. */
export function installFinishes() {
  supplyFinishes(trio);
}

/** One small triangle in every finish, so that shaders are built at the start and not on the walk. Keep it hidden. */
export function finishSamples() {
  const group = new Group();
  group.name = "kit-samples";
  group.visible = false;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, -500, 0, 0.01, -500, 0, 0, -499.99, 0]), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  geometry.setAttribute("color", new BufferAttribute(new Uint8Array(12).fill(200), 4, true));
  geometry.setIndex([0, 1, 2]);
  // Blocks of a hall's own use one of four shaders. Three belong to named finishes, and this is the last.
  const evenBroken: Finish = { ...brickBlocks, broken: true };
  for (const name of [...namedFinishes, evenBroken])
    for (const material of Object.values(trio(name))) {
      const mesh = new Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.userData.fade = 0.5;
      group.add(mesh);
    }
  return group;
}
