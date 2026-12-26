import {
  attribute, bitAnd, cos, cross, dFdx, dFdy, dot, exp, float, floor, Fn, fract, If, int, ivec2, mix, mx_noise_float, normalLocal, normalViewGeometry, positionPrevious, positionView, select, shiftRight, sin, smoothstep,
  textureLoad, varyingProperty, vec2, vec3, vec4,
} from "three/tsl";
import {
  BufferAttribute, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, MeshStandardMaterial, NearestFilter, RGBAFormat,
  type Node,
} from "three/webgpu";
import { readPieces, type Level } from "./pieces.ts";
import { BONES } from "./skeleton.ts";
import url from "./data/pieces.bin?url&inline";

// How a figure is drawn. Every person is one row in a small picture of numbers: where they stand, which poses they are between
// and what they wear. One geometry holds all the clothes and hair of a build, and the shader hides what a person does not wear,
// so a whole crowd takes a few draws.

type F = Node<"float">;
type V3 = Node<"vec3">;
type V4 = Node<"vec4">;
type Text = DataTexture;

const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
const { zones, pieces } = readPieces(bytes);
const zone = (name: string) => zones.indexOf(name);
export const zoneNames = zones;
/** The one-piece figure for people far away in a stand. */
export const fanPiece = pieces.get("fan")!;

/** Things a person can wear, one bit each. Pieces without a bit are always there. */
export const wearables = ["short", "neat", "buzz", "curls", "afro", "long", "bob", "bun", "tail", "beanie", "cap", "pack", "tote", "hood", "collar", "tee", "sweater", "hoodie", "jacket", "jeans", "slim", "shorts", "phone"] as const;
export type Wearable = (typeof wearables)[number];
export const wearing = (...items: Wearable[]) => items.reduce((bits, item) => bits | (1 << wearables.indexOf(item)), 0);
const extras: Record<string, Wearable> = { straps: "pack", arms: "tee", legs: "shorts", socks: "shorts" };

/** Columns of a person's row. Two columns hold last frame's place and pose, for the smoothing pass. */
export const COLUMNS = 13;
export const column = { place: 0, pose: 1, build: 2, oldPlace: 3, oldPose: 4, skin: 5, hair: 6, top: 7, trim: 8, bottom: 9, shoe: 10, bag: 11, spare: 12 };
const paints: Record<string, number> = { skin: 5, face: 5, hair: 6, top: 7, trim: 8, under: 8, bottom: 9, shoe: 10, bag: 11, strap: 11 };

type Part = { level: Level; zone: number; option: number };
function gather(kind: "m" | "f" | "you", detail: number): Part[] {
  const parts: Part[] = [];
  for (const [name, piece] of pieces) {
    if (name === "fan") continue;
    const own = name.startsWith(kind + "-"), shared = kind !== "you" && !/^(m|f|you)-/.test(name);
    if (!own && !shared) continue;
    const level = piece.levels[Math.min(detail, piece.levels.length - 1)];
    if (!level) continue;
    const item = (shared ? name : name.slice(kind.length + 1)).replace("hair-", "");
    const wear = kind === "you" ? undefined : (extras[item] ?? (wearables.includes(item as Wearable) ? (item as Wearable) : undefined));
    parts.push({ level, zone: piece.zone, option: wear ? wearables.indexOf(wear) + 1 : 0 });
  }
  return parts;
}

/** All pieces of a build at one level of detail, merged. `people` is how many can be drawn at once. */
export function figureGeometry(kind: "m" | "f" | "you", detail: number, people: number) {
  const parts = gather(kind, detail);
  const n = parts.reduce((sum, p) => sum + p.level.position.length / 3, 0), t = parts.reduce((sum, p) => sum + p.level.index.length, 0);
  const position = new Float32Array(n * 3), normal = new Int8Array(n * 4), bones = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), kindOf = new Uint8Array(n * 4), index = new Uint32Array(t);
  let v = 0, i = 0;
  for (const { level, zone: z, option } of parts) {
    const count = level.position.length / 3;
    position.set(level.position, v * 3);
    bones.set(level.bones, v * 4);
    weights.set(level.weights, v * 4);
    for (let k = 0; k < count; k++) {
      for (let a = 0; a < 3; a++) normal[(v + k) * 4 + a] = Math.round(level.normal[k * 3 + a] * 127);
      kindOf.set([z, paints[zones[z]] ?? 0, option, level.shade[k]], (v + k) * 4);
    }
    for (let k = 0; k < level.index.length; k++) index[i + k] = level.index[k] + v;
    v += count;
    i += level.index.length;
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 4, true));
  geometry.setAttribute("bones", new BufferAttribute(bones, 4, true));
  geometry.setAttribute("weights", new BufferAttribute(weights, 4, true));
  geometry.setAttribute("kind", new BufferAttribute(kindOf, 4, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.setAttribute("person", new InstancedBufferAttribute(new Float32Array(people), 1));
  geometry.instanceCount = 0;
  return geometry;
}

export function numbers(width: number, height: number) {
  const map = new DataTexture(new Float32Array(width * height * 4), width, height, RGBAFormat, FloatType);
  map.minFilter = map.magFilter = NearestFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}
export const poseTexture = (rows: number) => numbers(BONES * 3, rows);

const load = (map: Text, x: Node<"int"> | number, y: Node<"int">) => textureLoad(map, ivec2(x as never, y as never)) as unknown as V4;
const whole = (a: F) => int(a.mul(255).add(0.5)) as unknown as Node<"int">;

// Seen by the fragment part.
const restAt = varyingProperty("vec3", "vPersonRest");
const paintOf = varyingProperty("vec4", "vPersonPaint");
const about = varyingProperty("vec4", "vPersonAbout");

/** Bend the rest shape into its pose, dress it and put it in the world. `still` skips last frame's pose, for people far away. */
const posed = (people: Text, poses: Text, still: boolean) =>
  Fn(() => {
    const row = int(attribute<"float">("person", "float").add(0.5)) as unknown as Node<"int">;
    const bones = attribute<"vec4">("bones", "vec4"), weights = attribute<"vec4">("weights", "vec4"), kind = attribute<"vec4">("kind", "vec4");
    const place = load(people, column.place, row).toVar(), pose = load(people, column.pose, row).toVar(), build = load(people, column.build, row).toVar();
    const zoneOf = floor(kind.x.mul(255).add(0.5)).toVar();
    const rest = attribute<"vec3">("position", "vec3").toVar();
    const facing = attribute<"vec4">("normal", "vec4").xyz.toVar();
    restAt.assign(rest);
    const paint = whole(kind.y).toVar();
    paintOf.assign(load(people, paint, row));
    about.assign(vec4(zoneOf, kind.w, pose.w, build.w));
    // Clothes over a fuller or slighter body.
    const cloth = zoneOf.greaterThan(1.5).and(zoneOf.lessThan(4.5)).or(zoneOf.equal(zone("under")));
    const limb = zoneOf.lessThan(0.5).and(rest.y.greaterThan(0.12)).and(rest.y.lessThan(1.4)).and(rest.x.abs().lessThan(0.48));
    // Not at the neck, where cloth lies just under the skin of an open collar.
    const collar = smoothstep(1.33, 1.4, rest.y).mul(smoothstep(0.13, 0.095, vec2(rest.x, rest.z).length()));
    rest.addAssign(facing.mul(select(cloth.or(limb), build.z.mul(collar.oneMinus()), 0)));
    const b = [whole(bones.x), whole(bones.y), whole(bones.z)].map((i) => i.mul(3).toVar());
    const w = [weights.x, weights.y, weights.z];
    const rows = (at: V4) => {
      const from = int(at.x.add(0.5)) as unknown as Node<"int">, to = int(at.y.add(0.5)) as unknown as Node<"int">;
      return [0, 1, 2].map((r) => {
        let sum: V4 | null = null;
        for (let k = 0; k < 3; k++) {
          const x = b[k].add(r) as unknown as Node<"int">;
          const m = mix(load(poses, x, from), load(poses, x, to), at.z).mul(w[k]) as unknown as V4;
          sum = sum ? (sum.add(m) as unknown as V4) : m;
        }
        return sum!.toVar();
      });
    };
    const stand = (m: V4[], at: V4) => {
      const p = vec4(rest, 1);
      const local = vec3(dot(m[0], p), dot(m[1], p), dot(m[2], p)).mul(pose.w).toVar();
      // Feet follow a slope while the body stays upright.
      const low = smoothstep(1.0, 0.1, local.y);
      local.y.addAssign(local.x.mul(build.x).add(local.z.mul(build.y)).mul(low));
      const c = cos(at.w).toVar(), s = sin(at.w).toVar();
      return vec3(local.x.mul(c).add(local.z.mul(s)), local.y, local.z.mul(c).sub(local.x.mul(s))).add(at.xyz) as unknown as V3;
    };
    const m = rows(pose);
    const worn = kind.z.mul(255).add(0.5).floor().toVar();
    const hidden = worn.greaterThan(0.5).and(bitAnd(shiftRight(int(build.w.add(0.5)), int(worn.sub(0.5))), 1).equal(0));
    const now = stand(m, place).toVar();
    const nx = dot(m[0].xyz, facing), ny = dot(m[1].xyz, facing), nz = dot(m[2].xyz, facing), c = cos(place.w), s = sin(place.w);
    normalLocal.assign(vec3(nx.mul(c).add(nz.mul(s)), ny, nz.mul(c).sub(nx.mul(s))));
    const oldPlace = load(people, column.oldPlace, row);
    const before = still ? stand(m, oldPlace) : stand(rows(load(people, column.oldPose, row)), oldPlace);
    const nowhere = vec3(0, -500, 0);
    positionPrevious.assign(select(hidden, nowhere, before));
    return select(hidden, nowhere, now);
  })();

const near = (size: number, pixel: F) => smoothstep(size, size * 0.3, pixel) as unknown as F;
const spot = (x: F | V3, wide: number) => exp((x as F).mul(1 / wide).pow2().negate()) as unknown as F;

/** Colour of every surface, by where it lies on the figure in the rest pose. Eyes, brows and lips are drawn here, so they stay sharp. */
const coloured = Fn(() => {
  const p = restAt.toVar(), z = about.x.add(0.5).floor().toVar(), base = paintOf.rgb.toVar(), pattern = paintOf.w.toVar();
  const seed = about.z.mul(37.7).toVar();
  const pixel = dFdx(p).length().max(dFdy(p).length()).toVar() as unknown as F;
  const ax = p.x.abs().toVar();
  const out = base.toVar();
  If(z.lessThan(1.5), () => {
    // Skin: warmer where blood runs close.
    const warm = spot(vec2(ax.sub(0.043), p.y.sub(1.603)).length() as F, 0.02).mul(0.5).add(spot(vec2(p.x, p.y.sub(1.605)).length() as F, 0.012).mul(0.55)).add(smoothstep(0.071, 0.08, ax).mul(smoothstep(1.58, 1.6, p.y)).mul(0.6)).add(smoothstep(0.93, 0.86, p.y).mul(0.35)).toVar();
    out.assign(mix(base, base.mul(vec3(1.08, 0.86, 0.82)), warm.clamp(0, 1)));
    out.mulAssign(mx_noise_float(p.mul(90)).mul(0.035).add(1));
    If(z.greaterThan(0.5).and(p.z.lessThan(-0.05)), () => {
      const soft = pixel.max(0.0005).toVar();
      const edge = (d: F) => smoothstep(soft, soft.negate(), d) as unknown as F;
      const hair = paintOf.w; // brow darkness rides along with the skin colour
      const lx = p.x.div(0.0232), ly = p.y.sub(1.5706);
      const bow = float(1).sub(lx.mul(lx)).max(0).sqrt();
      const lip = edge(ly.abs().sub(bow.mul(select(ly.greaterThan(0), 0.0062, 0.0082))) as unknown as F).mul(smoothstep(-0.07, -0.08, p.z));
      out.assign(mix(out, base.mul(vec3(0.86, 0.57, 0.55)), lip.mul(0.62)));
      out.mulAssign(float(1).sub(spot(ly.sub(0.0006).add(lx.mul(lx).mul(0.0012)) as F, 0.0011).mul(edge(ax.sub(0.0215) as unknown as F)).mul(0.62)));
      // Brows
      const run = ax.sub(0.013).div(0.036).toVar();
      const arch = p.y.sub(float(1.6545).add(sin(run.clamp(0, 1).mul(2.35)).mul(0.0048)));
      const brow = edge(arch.abs().sub(mix(0.0031, 0.0012, run.clamp(0, 1))) as unknown as F).mul(smoothstep(-0.04, 0.08, run)).mul(smoothstep(1.03, 0.9, run));
      out.assign(mix(out, base.mul(mix(0.55, 0.16, hair)), brow.mul(0.82)));
      // Eyes
      const u = ax.sub(0.0318).div(0.0138).toVar(), v = p.y.sub(1.6342).sub(u.mul(0.0004)).toVar();
      const open = float(1).sub(u.mul(u)).max(0).toVar();
      const above = v.sub(open.mul(0.0052)).toVar(), below = v.add(open.mul(0.0036)).toVar();
      const inside = edge(above as unknown as F).mul(edge(below.negate() as unknown as F)).mul(smoothstep(1.02, 0.96, u.abs())).toVar();
      const iris = vec2(p.x.sub(p.x.sign().mul(0.0316)), v.sub(0.0008)).length().toVar();
      const ball = vec3(0.64, 0.6, 0.56).mul(smoothstep(0.0058, -0.001, v).mul(0.5).add(0.5)).toVar();
      ball.assign(mix(ball, mix(vec3(0.075, 0.045, 0.028), vec3(0.16, 0.12, 0.07), fract(seed.mul(3.1))), edge(iris.sub(0.0057) as unknown as F)));
      ball.assign(mix(ball, vec3(0.008), edge(iris.sub(0.0025) as unknown as F)));
      ball.assign(mix(ball, vec3(0.9), edge(vec2(p.x.sub(p.x.sign().mul(0.0316)).add(0.0016), v.sub(0.0026)).length().sub(0.0009) as unknown as F).mul(0.85).mul(near(0.0013, pixel))));
      const lash = spot(above as unknown as F, 0.0011).mul(smoothstep(1.12, 0.9, u.abs())).mul(0.72);
      out.assign(mix(mix(out, ball, inside), base.mul(0.12), lash));
      out.mulAssign(float(1).sub(spot(above.sub(0.0042) as unknown as F, 0.0011).mul(smoothstep(1.0, 0.7, u.abs())).mul(0.22)));
    });
  })
    .ElseIf(z.equal(zone("hair")), () => {
      const turn = p.x.div(p.z.sub(0.02).abs().add(0.05));
      const strand = mx_noise_float(vec3(turn.mul(26), p.y.mul(16), p.z.mul(20))).mul(0.6).add(mx_noise_float(vec3(p.x.mul(420), p.y.mul(34), p.z.mul(300))).mul(near(0.0024, pixel)).mul(0.7));
      out.assign(base.mul(strand.mul(0.42).add(1).max(0.4)));
    })
    .ElseIf(z.equal(zone("bottom")), () => {
      // Denim: pale on the thigh and knee, darker at the seams, a twill close up.
      const front = smoothstep(0.02, -0.05, p.z);
      const worn = spot(p.y.sub(0.68) as F, 0.17).mul(0.34).add(spot(p.y.sub(0.5) as F, 0.06).mul(0.16)).mul(front.mul(0.7).add(0.3)).mul(pattern);
      const slub = mx_noise_float(vec3(p.x.mul(260), p.y.mul(40), p.z.mul(260))).mul(near(0.0035, pixel)).mul(0.16);
      const cloud = mx_noise_float(p.mul(vec3(15, 9, 15))).mul(0.1);
      out.assign(mix(base, base.add(vec3(0.16, 0.18, 0.2)), worn).mul(slub.add(cloud).mul(pattern.mul(0.7).add(0.3)).add(1)));
      out.mulAssign(sin(p.y.add(p.x.abs()).mul(2600)).mul(near(0.0012, pixel)).mul(pattern).mul(0.12).add(1));
    })
    .ElseIf(z.equal(zone("top")).or(z.equal(zone("under"))), () => {
      const trim = pattern;
      const side = vec3(ax, p.y, p.z);
      // Metres along the arm from the shoulder.
      const sleeve = side.x.sub(0.172).mul(0.574).sub(p.y.sub(1.408).mul(0.819)).toVar();
      const onArm = smoothstep(0.02, 0.05, ax.sub(0.2).add(p.y.sub(1.2).mul(0.35)));
      const line = (d: F, half: number) => smoothstep(float(half).add(pixel), float(half).sub(pixel), d.abs()) as unknown as F;
      const mark = float(0).toVar();
      If(trim.greaterThan(0.5).and(trim.lessThan(1.5)), () => { mark.assign(smoothstep(0.02, -0.02, fract(p.y.mul(15)).sub(0.42))); });
      If(trim.greaterThan(1.5).and(trim.lessThan(2.5)), () => {
        const a = smoothstep(0.05, -0.05, fract(p.y.mul(11)).sub(0.5).abs().sub(0.2)), b = smoothstep(0.05, -0.05, fract(p.x.mul(11).add(p.z.mul(5))).sub(0.5).abs().sub(0.2));
        mark.assign(a.add(b).mul(0.42));
      });
      If(trim.greaterThan(2.5).and(trim.lessThan(3.5)), () => { mark.assign(smoothstep(-0.003, 0.003, p.y.sub(1.24))); });
      // The player's jacket: two gold bands at the cuffs and the hem, and a zip.
      If(trim.greaterThan(3.5), () => {
        const cuff = line(sleeve.sub(0.5) as unknown as F, 0.0045).add(line(sleeve.sub(0.517) as unknown as F, 0.0045)).mul(onArm);
        const hem = line(p.y.sub(0.953) as unknown as F, 0.0042).add(line(p.y.sub(0.937) as unknown as F, 0.0042)).mul(onArm.oneMinus());
        mark.assign(cuff.add(hem).clamp(0, 1));
      });
      out.assign(mix(base, vec3(0.62, 0.42, 0.12).mul(select(trim.greaterThan(3.5), 1, 0)).add(select(trim.greaterThan(3.5), vec3(0), base.mul(0.35).add(0.32))), mark));
      const knit = mx_noise_float(p.mul(vec3(420, 300, 420))).mul(near(0.0024, pixel)).mul(0.12).add(mx_noise_float(p.mul(11)).mul(0.05));
      out.mulAssign(knit.add(1));
      If(trim.greaterThan(3.5).and(p.z.lessThan(0)), () => { out.assign(mix(out, vec3(0.2, 0.19, 0.17), smoothstep(0.0035, 0.0025, ax).mul(0.8))); });
    })
    .ElseIf(z.equal(zone("bag")), () => {
      const grid = sin(p.x.mul(1900)).mul(sin(p.y.mul(1900))).mul(near(0.0016, pixel)).mul(0.16);
      out.assign(base.mul(grid.add(mx_noise_float(p.mul(14)).mul(0.07)).add(1)));
    })
    .ElseIf(z.equal(zone("strap")), () => { out.assign(base.mul(0.62)); })
    .ElseIf(z.equal(zone("shoe")), () => {
      out.assign(mix(base, base.mul(0.72), smoothstep(0.085, 0.095, p.y)));
      // Laces over the tongue and the seam of a toe cap.
      const across = ax.sub(0.107).abs(), top = smoothstep(0.045, 0.055, p.y);
      const bars = smoothstep(0.15, 0.35, sin(p.z.mul(420))).mul(smoothstep(0.021, 0.018, across)).mul(smoothstep(-0.115, -0.11, p.z)).mul(smoothstep(-0.02, -0.03, p.z)).mul(top).mul(near(0.006, pixel));
      out.assign(mix(out, vec3(0.74, 0.73, 0.7), bars.mul(0.85)));
      out.mulAssign(float(1).sub(spot(p.z.add(0.142) as unknown as F, 0.0022).mul(near(0.006, pixel)).mul(0.4)));
    })
    .ElseIf(z.equal(zone("sole")), () => { out.assign(select(p.y.greaterThan(0.045), vec3(0.72), mix(vec3(0.3, 0.29, 0.27), vec3(0.78, 0.76, 0.71), smoothstep(0.004, 0.012, p.y)))); })
    .ElseIf(z.equal(zone("metal")), () => { out.assign(vec3(0.62, 0.42, 0.12)); })
    .ElseIf(z.equal(zone("lace")), () => { out.assign(vec3(0.8, 0.79, 0.76)); })
    .ElseIf(z.equal(zone("bottle")), () => { out.assign(select(p.y.greaterThan(1.178), vec3(0.03), vec3(0.42, 0.45, 0.46))); });
  // Creases and overlaps keep a little of their shade even in full sun.
  return vec4(out.mul(about.y.mul(0.45).add(0.55)), 1);
});

const roughness = Fn(() => {
  const z = about.x.add(0.5).floor();
  return select(z.lessThan(1.5), 0.56, select(z.equal(zone("hair")), 0.52, select(z.equal(zone("metal")), 0.35, select(z.equal(zone("bottle")), 0.3, select(z.equal(zone("sole")).or(z.equal(zone("shoe"))), 0.7, 0.92)))));
});

/** Threads and pores close up: tilt the normal by a small height drawn on the rest shape. */
const grained = Fn(() => {
  const p = restAt, z = about.x.add(0.5).floor();
  const pixel = dFdx(p).length().max(dFdy(p).length()) as unknown as F;
  const cloth = z.greaterThan(1.5).and(z.notEqual(zone("metal"))).and(z.notEqual(zone("bottle")));
  const height = mx_noise_float(p.mul(select(z.equal(zone("hair")), vec3(330, 26, 260), vec3(260, 200, 260)))).mul(near(0.0026, pixel)).mul(select(cloth, 0.0002, 0.00005)).toVar();
  const n = normalViewGeometry.normalize().toVar();
  const dx = dFdx(positionView), dy = dFdy(positionView);
  const r1 = cross(dy, n), r2 = cross(n, dx), det = dot(dx, r1);
  const tilt = r1.mul(dFdx(height)).add(r2.mul(dFdy(height))).mul(det.sign());
  return n.mul(det.abs()).sub(tilt).normalize();
});

export type FigureMaterial = MeshStandardMaterial;
/** `mask` hides pixels, for people who come between the camera and the player. */
export function figureMaterial(people: Text, poses: Text, { still = false, mask = null as Node | null, shadowMask = null as Node | null } = {}): FigureMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.9 });
  return Object.assign(material, {
    positionNode: posed(people, poses, still),
    colorNode: coloured(),
    normalNode: grained(),
    roughnessNode: roughness(),
    aoNode: about.y,
    maskNode: mask,
    maskShadowNode: shadowMask,
  });
}
