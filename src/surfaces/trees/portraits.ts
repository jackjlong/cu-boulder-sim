import {
  Fn,
  atan,
  attribute,
  bool,
  cameraViewMatrix,
  cross,
  dot,
  float,
  exp,
  floor,
  fract,
  instanceIndex,
  mix,
  normalGeometry,
  normalize,
  outputStruct,
  positionGeometry,
  positionPrevious,
  positionWorld,
  renderGroup,
  smoothstep,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  NoBlending,
  OrthographicCamera,
  RenderTarget,
  Scene,
  Vector3,
  type Node,
  type WebGPURenderer,
} from "three/webgpu";
import { sunDirection, type F, type V2, type V3 } from "../frame.ts";
import { SurfaceMaterial } from "../material.ts";
import { drawOnce } from "../once.ts";
import { cutoutMap, surfaceMap } from "../textures.ts";
import { barkTone, leafGlow, leafLight, leafOpen, leafShade, leafTone, leafTurn, ticking, treeLook } from "./foliage.ts";
import { stance, type Species, type TreeModel } from "./grow.ts";
import { opened, type Lift } from "./lift.ts";

const leavesUrl = new URL("../tex/leaves.webp", import.meta.url).href;
const pineBarkUrl = new URL("../tex/bark-pine.jpg", import.meta.url).href;
const ashBarkUrl = new URL("../tex/bark-ash.jpg", import.meta.url).href;

// Trees farther than a stone's throw. Every model is drawn once from twelve sides into one picture that holds its
// leaves' tone and the way they face, not their light. A flat card then takes sun, shade and season like the real model.

const SIDES = 12;
const CELL = 256;
const SINK = 0.3;

/** Where the walker's camera is. Shadow cameras draw the cards too, so `cameraPosition` will not do. */
export const treeEye = uniform(new Vector3()).setGroup(renderGroup);

export type Portrait = { x: number; y: number; z: number; yaw: number; wide: number; tall: number; season: [number, number, number]; lift: Lift; species: Species; model: TreeModel };

const reachOf = (model: TreeModel) => {
  let wide = 0;
  let top = 0;
  let low = Infinity;
  for (const { attributes } of [model.levels[0].wood, model.levels[0].leaves]) {
    const p = attributes.position;
    for (let i = 0; i < p.count; i++) {
      wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i)));
      top = Math.max(top, p.getY(i));
    }
  }
  // Where the crown begins, as a share of the picture's height.
  const leaves = model.levels[0].leaves.attributes.position;
  for (let i = 0; i < leaves.count; i++) low = Math.min(low, leaves.getY(i));
  const high = (top + SINK) * 1.02;
  return { half: wide * 1.02, high, base: Math.min(0.9, Math.max(0, (low + SINK) / high)) };
};

/** Cards for every tree. Over `band` metres they take over leaf by leaf from the models, which are gone at `from`, and they keep
 * `lead` metres ahead of them. They throw shadows from there out to `shadowRange`. */
export function createPortraits(trees: Portrait[], { from, band, lead, until, shadowRange, shadeLayer }: { from: number; band: number; lead: number; until: number; shadowRange: number; shadeLayer: number }) {
  const group = new Group();
  group.name = "far-trees";
  const models = [...new Set(trees.map((tree) => tree.model))];
  const sizes = new Map(models.map((model, row) => [model, { row, ...reachOf(model) }]));
  const rows = Math.max(1, models.length);
  const atlas = new RenderTarget(SIDES * CELL, rows * CELL, { count: 2, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4 });

  const card = new BufferGeometry();
  // The middle row lies at the foot of the crown, which a tree can raise. Its height is a half here and the tree's own in the shader.
  card.setAttribute("position", new Float32BufferAttribute([0, 0.5, 1].flatMap((y) => [-1, y, 0, 1, y, 0]), 3));
  card.setAttribute("normal", new Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [0, 0, 1]), 3));
  card.setIndex([0, 2].flatMap((i) => [i, i + 1, i + 3, i, i + 3, i + 2]));

  for (const species of new Set(trees.map((tree) => tree.species))) {
    const own = trees.filter((tree) => tree.species === species);
    const geometry = new InstancedBufferGeometry();
    geometry.index = card.index;
    for (const name in card.attributes) geometry.setAttribute(name, card.attributes[name]);
    const root = new Float32Array(own.length * 4);
    const shape = new Float32Array(own.length * 4);
    const season = new Float32Array(own.length * 3);
    const lift = new Float32Array(own.length * 4);
    own.forEach((tree, i) => {
      const { row, half, high, base } = sizes.get(tree.model)!;
      root.set([tree.x, tree.y - SINK * tree.tall, tree.z, tree.yaw], i * 4);
      shape.set([half * tree.wide, high * tree.tall, row, base], i * 4);
      season.set(tree.season, i * 3);
      const { height, foot } = stance[tree.species];
      lift.set([tree.lift.all, tree.lift.more, tree.lift.toward, (foot * height + SINK) / high], i * 4);
    });
    geometry.setAttribute("root", new InstancedBufferAttribute(root, 4));
    geometry.setAttribute("shape", new InstancedBufferAttribute(shape, 4));
    geometry.setAttribute("season", new InstancedBufferAttribute(season, 3));
    geometry.setAttribute("lift", new InstancedBufferAttribute(lift, 4));
    geometry.instanceCount = own.length;
    for (const shade of [false, true]) {
      const mesh = new Mesh(geometry, cardMaterial(species, atlas, rows, shade, from, band, lead, shade ? shadowRange : until));
      mesh.name = `${species}-far${shade ? "-shade" : ""}`;
      mesh.frustumCulled = false;
      mesh.castShadow = shade;
      mesh.receiveShadow = !shade;
      if (shade) mesh.layers.set(shadeLayer);
      else mesh.renderOrder = 6;
      group.add(mesh);
    }
  }

  /** Every model, sitting for its picture. */
  let sitters: Scene | undefined;
  function seat() {
    const scene = new Scene();
    for (const tree of new Map(trees.map((tree) => [tree.model, tree])).values()) {
      const { row, half, high } = sizes.get(tree.model)!;
      const { wood, leaves } = tree.model.levels[0];
      for (const [source, leafy] of [[wood, false], [leaves, true]] as const) {
        const geometry = new InstancedBufferGeometry();
        geometry.index = source.index;
        for (const name in source.attributes) geometry.setAttribute(name, source.attributes[name]);
        geometry.instanceCount = SIDES;
        const mesh = new Mesh(geometry, sitting(tree.species, leafy, row, rows, half, high));
        mesh.frustumCulled = false;
        scene.add(mesh);
      }
    }
    return scene;
  }

  return {
    group,
    /** Draw the pictures, when the leaf and bark textures are ready. With `again` the models keep their seats for another call. */
    paint(renderer: WebGPURenderer, again = false) {
      const scene = (sitters ??= seat());
      const before = { target: renderer.getRenderTarget(), mrt: renderer.getMRT(), colour: renderer.getClearColor(new Color() as never).clone(), alpha: renderer.getClearAlpha() };
      renderer.setMRT(null);
      renderer.setClearColor(new Color(0, 0, 0), 0);
      drawOnce(renderer, atlas, scene, new OrthographicCamera());
      renderer.setRenderTarget(before.target);
      renderer.setMRT(before.mrt);
      renderer.setClearColor(before.colour, before.alpha);
      if (again) return;
      scene.traverse((child) => {
        if (child instanceof Mesh) (child.material as MeshBasicNodeMaterial).dispose();
      });
      sitters = undefined;
    },
  };
}

/** One model seen from all sides at once, a column for each. */
function sitting(species: Species, leafy: boolean, row: number, rows: number, half: number, high: number) {
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, blending: NoBlending });
  const side = float(instanceIndex);
  const angle = side.mul((Math.PI * 2) / SIDES);
  const toward = vec3(angle.sin(), 0, angle.cos());
  const right = vec3(angle.cos(), 0, angle.sin().negate());
  const p = positionGeometry;
  const u = side.add(p.dot(right).div(2 * half).add(0.5)).div(SIDES);
  const v = float(row).add(p.y.add(SINK).div(high)).div(rows);
  material.vertexNode = vec4(u.mul(2).sub(1), v.mul(2).sub(1), float(0.5).sub(p.dot(toward).div(60)), 1);
  const n = normalGeometry;
  const facing = varying(vec3(n.dot(right), n.y, n.dot(toward))).normalize();
  // Leaves turn their lit face to whoever looks at them.
  const packed = facing.mul(facing.z.lessThan(0).select(float(-1), float(1))).mul(0.5).add(0.5);
  if (leafy) {
    const leaf = attribute<"vec4">("leaf", "vec4");
    const texel = texture(cutoutMap(leavesUrl, 4), uv());
    const tone = Fn(() => {
      const seen = texel.toVar();
      seen.a.lessThan(0.4).discard();
      return vec4(leafLight(seen.r as F, leaf.y as F).mul(0.5), leaf.x, leaf.y, 1);
    })();
    material.fragmentNode = outputStruct(tone, vec4(packed, 0)) as never;
  } else {
    const bark = texture(surfaceMap(species === "pine" ? pineBarkUrl : ashBarkUrl), uv()).b;
    material.fragmentNode = outputStruct(vec4(bark, 0.55, 0, 1), vec4(packed, 1)) as never;
  }
  return material;
}

function cardMaterial(species: Species, atlas: RenderTarget, rows: number, shade: boolean, from: number, band: number, lead: number, until: number) {
  const root = attribute<"vec4">("root", "vec4");
  const shape = attribute<"vec4">("shape", "vec4");
  const season = varying(attribute<"vec3">("season", "vec3"));
  const away = treeEye.xz.sub(root.xz).length().toVar();
  const ray = (shade ? vec3(sunDirection.x, 0, sunDirection.z) : vec3(treeEye.x.sub(root.x), 0, treeEye.z.sub(root.z))).add(vec3(1e-4, 0, 0));
  const toward = normalize(ray).toVar() as V3;
  const right = vec3(toward.z, 0, toward.x.negate()) as V3;
  const shown = (shade
    ? away.greaterThan(from).and(away.lessThan(until)).select(float(1), float(0))
    : smoothstep(from - band - lead, from - lead, away).mul(smoothstep(until, until * 0.93, away))) as F;
  const lift = attribute<"vec4">("lift", "vec4");
  const atFoot = positionGeometry.y.sub(0.5).abs().lessThan(0.25);
  const up = atFoot.select(lift.w, positionGeometry.y).toVar() as F;
  const positionNode = Fn(() => {
    const size = shown.greaterThan(0).select(float(1), float(0));
    // The side of a crown that faces the eye is nearer than its middle, so it looks larger than a flat picture there.
    const nearer = shade ? float(1) : away.div(away.mul(away).sub(shape.x.mul(shape.x)).max(1).sqrt()).clamp(1, 1.1);
    // Seen from its open side a crown still shows the low leaves behind, so only what lies to the left or right goes up.
    const beside = positionGeometry.x.mul(dot(right, vec3(lift.z.sin(), 0, lift.z.cos()))) as F;
    const foot = atFoot.select(lift.x.add(lift.y.mul(opened(beside))), float(0));
    const at = root.xyz.add(right.mul(positionGeometry.x.mul(shape.x).mul(size).mul(nearer))).add(vec3(0, up.mul(shape.y).add(foot).mul(size).mul(nearer), 0));
    positionPrevious.assign(at);
    return at;
  })();
  // The two nearest sides, swapped leaf by leaf as the walker goes round: the next one comes in, then the last one goes. Mixed by
  // pixels, the edge that only one of them has would show as a pale ghost against the sky. Each side stands alone for half
  // of the way. The sun does not walk round, so a shadow keeps to its nearest side.
  const turn = fract(atan(toward.x, toward.z).sub(root.w).div(Math.PI * 2)).mul(SIDES);
  const spot = varying(vec4(turn, shape.z, positionGeometry.x.mul(0.5).add(0.5), up));
  const side = floor(spot.x);
  const base = vec2(spot.z.div(SIDES), spot.w.div(rows).negate()) as V2;
  const read = (map: typeof atlas.texture, column: F) => {
    const at = vec2(column.mod(SIDES).add(spot.z).div(SIDES), float(1).sub(spot.y.add(spot.w).div(rows)));
    return texture(map, at).grad(base.dFdx().mul(0.7), base.dFdy().mul(0.7)) as unknown as Node<"vec4">;
  };
  const alphaTestNode = ticking().mul(0.8).add(0.1);
  const look = { name: "far-" + species, side: DoubleSide, alphaTest: 0.4 };
  if (shade) return new SurfaceMaterial("leaves", look, { colorNode: vec4(0, 0, 0, read(atlas.textures[0], floor(spot.x.add(0.5)) as F).a), alphaTestNode, positionNode });

  const going = smoothstep(0.25, 0.75, spot.x.sub(side)).mul(2).toVar();
  const last = read(atlas.textures[0], side as F).toVar();
  const next = read(atlas.textures[0], side.add(1) as F).toVar();
  const own = (seen: typeof last) => leafTurn(seen.b.div(seen.a.max(0.02)) as F).mul(0.999);
  const lastCover = own(last).greaterThanEqual(going.sub(1)).select(last.a, float(0));
  const nextCover = own(next).lessThan(going).select(next.a, float(0));
  const turned = nextCover.greaterThan(lastCover).toVar();
  const first = turned.select(next, last).toVar();
  const second = read(atlas.textures[1], side.add(turned.select(float(1), float(0))) as F).toVar();
  const shownCover = lastCover.max(nextCover);
  const cover = first.a.max(0.02);
  const tone = first.rgb.div(cover);
  const facing = second.rgb.div(cover).mul(2).sub(1);
  const wood = second.a.div(cover).clamp(0, 1);

  const open = tone.g as F;
  const leaf = leafTone(species, tone.b as F, open, season as V3).mul(tone.r.mul(2));
  const colour = mix(leaf, barkTone(species).mul(tone.r.mul(2)), wood).toVar() as V3;
  const ahead = varying(toward);
  const across = varying(right);
  const world = across.mul(facing.x).add(vec3(0, 1, 0).mul(facing.y)).add(ahead.mul(facing.z));
  // Real crowns shade their own far side. The card stands for the half of a round crown that faces the eye, seen from
  // above when the eye is high. `sun` is the sun's direction as that half sees it: right, up and toward the eye.
  const eye = normalize(treeEye.sub(root.xyz.add(vec3(0, shape.y.mul(0.5), 0))).add(vec3(1e-4, 0, 0))).toVar();
  const sun = varying(vec3(dot(sunDirection, right), dot(sunDirection, cross(eye, right)), dot(sunDirection, eye)));
  const crownBase = varying(shape.w);
  const share = varying(away.greaterThan(from * 2).select(shown.negate(), shown));
  const flat = vec2(spot.z.mul(2).sub(1), spot.w.sub(crownBase).div(crownBase.oneMinus()).mul(2).sub(1));
  const inside = flat.div(flat.length().max(1));
  const bulge = float(1).sub(dot(inside, inside)).max(0).sqrt();
  // Leaves the sun crosses before it gets here, in crown radii.
  const crossed = dot(vec3(inside, bulge), sun).negate().max(0).mul(2);
  const reached = mix(0.05, 0.82, exp(crossed.mul(-2)));
  return new SurfaceMaterial("leaves", look, {
    colorNode: vec4(colour, shownCover),
    alphaTestNode,
    positionNode,
    roughnessNode: treeLook(species).gloss,
    throughNode: leafGlow(species, colour, open).mul(wood.oneMinus()) as V3,
    glareNode: float(0.3) as F,
    normalNode: normalize(cameraViewMatrix.mul(vec4(world, 0)).xyz),
    aoNode: leafOpen(open),
    emissiveNode: leafShade(species, colour, open).mul(wood.oneMinus()) as V3,
    // Leaves deep in the crown stand in its own shade.
    bumpShadeNode: mix(0.34, 1, smoothstep(0.1, 0.9, open)).mul(reached) as F,
    // At the far end a pixel holds a whole bough, so there the smoothing pass mixes instead. Below zero stands for that end.
    // At the near end each leaf waits for the model's own to go, and wood goes by the pixels that the model's wood uses.
    maskNode: share.abs().greaterThan(share.lessThan(0).or(wood.greaterThan(0.5)).select(ticking(37), leafTurn(tone.b as F).mul(0.999))),
    maskShadowNode: bool(true),
    // A card lies in the middle of its crown. Look for shade in front of it, or it would stand in its own.
    receivedShadowPositionNode: positionWorld.add(sunDirection.mul(varying(shape.x).mul(1.3))),
  });
}
