import {
  attribute,
  cameraPosition,
  cameraViewMatrix,
  dot,
  float,
  floor,
  fract,
  Fn,
  mix,
  normalize,
  normalWorldGeometry,
  positionWorld,
  reflect,
  select,
  smoothstep,
  step,
  texture,
  uniform,
  uniformArray,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  ClampToEdgeWrapping,
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  Node,
  type NodeBuilder,
  type Scene,
} from "three/webgpu";
import { onSquare } from "../surfaces/frame.ts";
import { daylight } from "../surfaces/sky.ts";
import { surfaceMap } from "../surfaces/textures.ts";
import type { Section } from "./build.ts";
import { MOST_SKINS, ROWS, skinRow, type Skin } from "./skins.ts";

type F = Node<"float">;
type V2 = Node<"vec2">;
type V3 = Node<"vec3">;
type V4 = Node<"vec4">;

/** The brightest light the pictures can hold, on a white card. They store its square root. */
export const LIGHT_TOP = 4;
/** One mirror picture's side, in pixels. */
export const MIRROR = 256;
export const MIRRORS_WIDE = 4;
/** Contrast of carpet and cloth. */
const PILE = 4;

/** Where the light grid lies, in world metres. */
export interface GridBox {
  min: readonly [number, number, number];
  cells: readonly [number, number, number];
  step: number;
}

/** The baked light of one building. It starts out even, until its pictures have been loaded. */
export class RoomLight {
  readonly box: GridBox;
  readonly map: Texture;
  readonly mirrors: Texture;
  /** One tile for each level, side by side, and two rows of them: tone and lean. The tone's alpha says which cells are indoors.
   * It is flat because a shader that also reads a 3D picture takes Safari a fifth of a second longer to build. */
  readonly grid: DataTexture;
  ready = false;

  constructor(box: GridBox) {
    this.box = box;
    const flat = (width: number, height: number, ...rows: number[][]) => {
      const data = new Uint8Array(width * height * 4);
      const half = data.length / rows.length;
      for (let i = 0; i < data.length; i++) data[i] = rows[Math.floor(i / half)][i & 3];
      const t = new DataTexture(data, width, height);
      t.colorSpace = NoColorSpace;
      t.wrapS = t.wrapT = ClampToEdgeWrapping;
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    this.map = flat(1, 1, [88, 86, 82, 255]);
    this.mirrors = flat(1, 1, [88, 86, 82, 255]);
    const [nx, ny, nz] = box.cells;
    this.grid = flat(nx * ny, 2 * nz, [88, 86, 82, 0], [128, 150, 128, 255]);
  }

  /** Read the three pictures that scripts/interiors/bake.mjs wrote. */
  async load(urls: { light: string; grid: string; mirrors: string }) {
    const get = async (url: string) => {
      const embedded = document.getElementById("local-assets")?.textContent;
      const assets = embedded ? (JSON.parse(embedded) as Record<string, string>) : {};
      const from = assets[url.slice(url.lastIndexOf("/") + 1)] ?? url;
      const answer = await fetch(from);
      if (!answer.ok) throw new Error("Room light " + answer.status);
      return createImageBitmap(await answer.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    };
    const [light, grid, mirrors] = await Promise.all([get(urls.light), get(urls.grid), get(urls.mirrors)]);
    const pixels = (image: ImageBitmap) => {
      const canvas = new OffscreenCanvas(image.width, image.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, image.width, image.height).data;
    };
    const put = (t: Texture, image: ImageBitmap) => {
      const data = pixels(image);
      t.dispose();
      t.image = { data: new Uint8Array(data.buffer), width: image.width, height: image.height };
      t.needsUpdate = true;
    };
    put(this.map, light);
    put(this.mirrors, mirrors);
    // This picture has a third row of tiles, which says which cells are indoors.
    const from = pixels(grid);
    const to = this.grid.image.data as Uint8Array;
    to.set(from.subarray(0, to.length));
    for (let i = 0; i < to.length / 2; i += 4) to[i + 3] = from[to.length + i];
    this.grid.needsUpdate = true;
    this.ready = true;
  }
}

// --- the light grid, which also lights people, doors and the player ---------------------------------------------

const blank = new RoomLight({ min: [0, -9999, 0], cells: [2, 2, 2], step: 1 });
const grid = texture(blank.grid);
const corner = uniform(new Vector3(...blank.box.min));
const cells = uniform(new Vector3(...blank.box.cells));
const pitch = uniform(blank.box.step);
let lit: RoomLight | undefined;

/** Light people and furniture from this building's grid. */
export function useGrid(light: RoomLight | undefined) {
  if (light === lit) return;
  lit = light;
  const { box, grid: picture } = light ?? blank;
  grid.value = picture;
  corner.value.set(...box.min);
  cells.value.set(...box.cells);
  pitch.value = box.step;
}

/** Where a pixel lies in the grid, in cells. A step off the surface, so that the outer side of a wall does not see the room behind it. */
const place = positionWorld.add(normalWorldGeometry.mul(0.42)).sub(corner).div(pitch).toVar() as V3;
/** A row of the grid, blended between the two nearest levels and never reading past the edge of a tile. */
const row = (index: number) =>
  Fn(() => {
    const level = place.y.sub(0.5).clamp(0, cells.y.sub(1)).toVar();
    const spot = place.xz.clamp(0.5, cells.xz.sub(0.5)).toVar();
    const read = (tile: F) => grid.sample(vec2(tile.mul(cells.x).add(spot.x).div(cells.x.mul(cells.y)), spot.y.div(cells.z).add(index).div(2))).level(float(0));
    return mix(read(level.floor()), read(level.ceil()), level.fract());
  })().toVar() as unknown as V4;
// Three reads the fill once for gloss and once for diffuse light. Held in variables, the grid is read once.
const tone = row(0);
const lean = row(1);

/** Fill light: the open sky outside, and the room's own light indoors. */
class FillNode extends Node {
  outdoors?: Node;
  constructor(outdoors?: Node) {
    super("vec3");
    this.outdoors = outdoors;
  }
  setup(builder: NodeBuilder) {
    const context = (builder as unknown as { context: { getUV?: (node: unknown, builder: unknown) => V3 } }).context;
    const way = (context.getUV ? context.getUV(this, builder) : normalWorldGeometry) as V3;
    const side = lean.xyz.mul(2).sub(1) as unknown as V3;
    const room = tone.rgb.mul(tone.rgb).mul(LIGHT_TOP).mul(dot(side, way).mul(1.5).add(1).max(0.12));
    if (!this.outdoors) return room;
    const off = place.div(cells).sub(0.5).abs();
    const inside = smoothstep(0.35, 0.75, tone.a).mul(select(off.x.max(off.y).max(off.z).lessThan(0.5), float(1), float(0)));
    return mix(this.outdoors as V3, room as V3, inside);
  }
}

/** Let rooms replace the sky's fill light wherever their grid reaches. Call once, before the shaders are built. */
export function lightRooms(scene: Scene) {
  const holder = scene as Scene & { environmentNode?: Node | null };
  if (holder.environmentNode && !(holder.environmentNode instanceof FillNode)) holder.environmentNode = new FillNode(holder.environmentNode) as never;
}

// --- the surface shader ------------------------------------------------------------------------------------------

const grainUrl = new URL("../surfaces/tex/grain.jpg", import.meta.url).href;

/** The materials of one building. Each section adds only its mirror's place. */
export function roomMaterials(skins: readonly Skin[], light: RoomLight, sections: readonly Section[]) {
  const table: Vector4[] = [];
  for (let i = 0; i < MOST_SKINS; i++)
    for (const row of skinRow(skins[i] ?? { color: 0xff00ff })) table.push(new Vector4(...row));
  const rows = uniformArray(table, "vec4");
  const grain = surfaceMap(grainUrl);

  const look = () => {
    const id = varying(attribute("skin", "float") as unknown as F, "vSkin").add(0.5).toInt().mul(ROWS).toVar();
    const row = (k: number) => rows.element(id.add(k)) as unknown as V4;
    const joint = row(1).toVar();
    const weave = row(2).toVar();
    const rest = row(3).toVar();
    // The sky behind a window goes dark at night.
    const base = vec4(row(0).rgb.mul(mix(float(1), daylight, rest.w)), row(0).a).toVar();

    // Metres along the surface: x and z on floors, along and up on walls.
    const n = normalWorldGeometry.toVar();
    const level = n.y.abs().greaterThan(0.7);
    const facing = n.x.abs().greaterThan(n.z.abs());
    const t = select(level.or(facing.not()), vec3(1, 0, 0), vec3(0, 0, 1)).toVar() as V3;
    const b = select(level, vec3(0, 0, 1), vec3(0, 1, 0)).toVar() as V3;
    const at = vec2(dot(positionWorld, t), dot(positionWorld, b)).toVar() as V2;
    const pixel = at.dFdx().length().max(at.dFdy().length()).toVar() as F;
    const read = (scale: V2) => texture(grain, at.mul(scale)) as unknown as V4;

    // Tiles, planks and panel joints.
    const q = select(joint.x.lessThan(0), at.yx, at).toVar() as V2;
    const size = joint.xy.abs().max(0.001).toVar();
    const line = floor(q.y.div(size.y)).toVar();
    const place = vec2(q.x.div(size.x).add(line.mod(2).mul(joint.w)), q.y.div(size.y)).toVar() as V2;
    const cell = floor(place).toVar();
    const inner = fract(place).sub(0.5).abs().oneMinus().sub(0.5).mul(size).toVar();
    const gap = inner.x.min(inner.y);
    const half = joint.z.mul(0.5);
    // A joint thinner than a pixel fades instead of flickering.
    const cover = joint.z.div(pixel.max(1e-5)).clamp(0, 1);
    const seam = smoothstep(half.add(pixel.mul(0.75)), half.sub(pixel.mul(0.75)).max(0), gap).mul(cover).mul(select(joint.z.greaterThan(0), float(1), float(0))).toVar();
    const toss = fract(cell.x.mul(0.7548).add(cell.y.mul(0.5698)).add(cell.x.mul(cell.y).mul(0.137)).sin().mul(437.58)).toVar();

    // Carpet: threads close by, soft streaks from afar.
    const thread = read(vec2(4.1, 4.1) as V2).b;
    const streak = read(vec2(0.31, 5.3) as V2).b.mul(0.6).add(read(vec2(2.3, 0.7) as V2).b.mul(0.4));
    const tuft = read(vec2(1.7, 9.7) as V2).b.mul(0.5).add(read(vec2(13, 17) as V2).b.mul(0.5));
    const pile = mix(streak, thread.mul(0.3).add(tuft.mul(0.35)).add(streak.mul(0.35)), smoothstep(0.02, 0.003, pixel)).sub(0.5).mul(weave.x).mul(PILE);
    // Wood: long figure along the grain, and each board a little different.
    const run = select(weave.y.lessThan(0), at.yx, at).toVar();
    const board = toss.mul(3.7);
    const figure = texture(grain, vec2(run.x.div(2.3).add(board), run.y.div(0.21))).b
      .mul(0.65)
      .add(texture(grain, vec2(run.x.div(0.9), run.y.div(0.05).add(board))).b.mul(0.35))
      .sub(0.5)
      .mul(weave.y.abs())
      .mul(2.2);
    const wear = read(vec2(0.37, 0.41) as V2).b.sub(0.5).mul(0.10);
    const tile = toss.sub(0.5).mul(weave.z).mul(2);
    const shade = pile.add(figure).add(wear).add(tile).add(1).mul(mix(float(1), weave.w, seam));
    const color = base.rgb.mul(shade).toVar() as V3;
    const rough = mix(base.a, float(0.9), seam.mul(select(rest.z.greaterThan(0), float(1), float(0)))).add(wear.mul(0.6)).clamp(0.05, 1);

    const packed = read(vec2(4.1, 4.1) as V2).xy.mul(2).sub(1);
    const bump = weave.x.mul(0.5).mul(smoothstep(0.008, 0.002, pixel));
    const world = normalize(n.add(t.mul(packed.x.mul(bump))).add(b.mul(packed.y.mul(bump)))).toVar() as V3;
    const shadingNormal = normalize(cameraViewMatrix.mul(vec4(world, 0)).xyz);
    return { color, rough, metal: rest.x, glow: base.rgb.mul(rest.y), polish: rest.z.mul(wear.mul(3).add(1)), world, flat: n, shadingNormal, seam };
  };

  /** What a polished floor mirrors: a picture of the room, moved to where this ray meets its walls. */
  const reflection = (section: Section, index: number, normal: V3) => {
    const [x0, x1, y0, y1, z0, z1] = section.room;
    const low = uniform(new Vector3(x0, y0, z0));
    const top = uniform(new Vector3(x1, y1, z1));
    const eye = uniform(new Vector3(...section.eye));
    const tile = uniform(new Vector2(index % MIRRORS_WIDE, Math.floor(index / MIRRORS_WIDE)));
    const sheets = uniform(new Vector2(MIRRORS_WIDE, Math.ceil(sections.length / MIRRORS_WIDE)));
    const away = positionWorld.sub(cameraPosition).normalize().toVar() as V3;
    // A waxed floor is not flat: it smears what it mirrors toward the eye. Four looks along that line do the same.
    const lengthwise = away.sub(normal.mul(dot(away, normal))).toVar() as V3;
    const look = (tilt: number) => {
      const ray = reflect(away, normalize(normal.add(lengthwise.mul(tilt)))).toVar() as V3;
      const ahead = step(vec3(0), ray);
      const far = mix(low, top, ahead).sub(positionWorld).div(ray.abs().max(1e-4).mul(ahead.mul(2).sub(1)));
      const hit = positionWorld.add(ray.mul(far.x.min(far.y).min(far.z).max(0)));
      const edge = 1.5 / MIRROR;
      const spot = onSquare(hit.sub(eye).toVar() as V3).mul(1 - 2 * edge).add(edge).add(tile).div(sheets);
      const seen = (texture(light.mirrors, spot as never) as unknown as V4).rgb;
      return seen.mul(seen) as unknown as V3;
    };
    return look(-0.045).add(look(-0.015)).add(look(0.015)).add(look(0.045)).mul(LIGHT_TOP / 4) as unknown as V3;
  };

  const make = (name: string, nodes: Record<string, unknown>, extra: object = {}) =>
    Object.assign(new MeshStandardMaterial({ name, side: FrontSide, ...extra }), nodes);

  /** Walls, floors and ceilings, lit by the light picture. */
  const lit = sections.map((section, index) => {
    const s = look();
    const stored = (texture(light.map, uv()) as unknown as V4).rgb;
    const card = stored.mul(stored).mul(LIGHT_TOP);
    const facing = dot(s.flat, cameraPosition.sub(positionWorld).normalize()).clamp(0, 1);
    const share = s.polish.add(s.polish.oneMinus().mul(facing.oneMinus().pow(5)).mul(s.rough.oneMinus().pow(2)));
    const shine = reflection(section, index, s.flat).mul(share).mul(s.seam.mul(0.8).oneMinus()).mul(select(s.polish.greaterThan(0), float(1), float(0)));
    return make("room", {
      colorNode: s.color,
      roughnessNode: s.rough,
      metalnessNode: s.metal,
      normalNode: s.shadingNormal,
      emissiveNode: s.glow.add(shine),
      envNode: vec3(0),
      lightMapNode: card.mul(Math.PI),
    });
  });

  const s = look();
  /** Furniture, rails and lamps, lit by the grid. */
  const loose = make("room-goods", { colorNode: s.color, roughnessNode: s.rough, metalnessNode: s.metal, normalNode: s.shadingNormal, emissiveNode: s.glow, envNode: new FillNode() });

  /** Clear glass: a faint tint and a reflection that grows at a glance. */
  const view = cameraPosition.sub(positionWorld).normalize();
  const glance = dot(view, normalWorldGeometry).abs().oneMinus().clamp(0, 1).pow(4);
  const pane = make(
    "room-glass",
    { colorNode: vec3(0.02, 0.026, 0.024), roughnessNode: float(0.06), metalnessNode: float(0), opacityNode: glance.mul(0.55).add(0.09) },
    { transparent: true, depthWrite: false, side: DoubleSide },
  );
  return { lit, loose, pane };
}

/** Signs and mats, drawn once on a canvas. The room grid lights them, as it lights furniture: the scene's own fill fades to
 * the dark outdoor one close to a wall or floor, where every sign is. */
export function artMaterial(canvas: HTMLCanvasElement) {
  const map = new Texture(canvas);
  map.colorSpace = "srgb";
  map.flipY = false;
  map.anisotropy = 8;
  map.needsUpdate = true;
  const material = new MeshStandardMaterial({ name: "room-art", map, roughness: 0.8, transparent: true, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return Object.assign(material, { envNode: new FillNode() });
}
