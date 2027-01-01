import {
  attribute, bitAnd, cos, cross, dot, float, floor, Fn, If, int, ivec2, max, mix, normalLocal, positionPrevious, select, shiftRight, sin, smoothstep, sqrt, textureLoad, time, varyingProperty, vec2, vec3, vec4,
} from "three/tsl";
import {
  BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, MeshStandardMaterial, NearestFilter, RGBAFormat,
  type Node,
} from "three/webgpu";
import { FULL, joints, LEAST, refill, type Maths } from "./bend.ts";
import { bendFace, chatter } from "./face.ts";
import { about, drawing, hairOf, paintOf, restBent, strandRow } from "./paint.ts";
import { fullness } from "./fit.ts";
import type { Level } from "./pieces.ts";
import { bone, BONES, rest as restOf } from "./skeleton.ts";
import { pieces, wearables, worn, zone, zones, type Wearable } from "./stock.ts";

// How a figure is drawn. Every person is one row in a small picture of numbers: where they stand, which poses they are between
// and what they wear. One geometry holds all the clothes and hair of a build, and the shader hides what a person does not wear,
// so a whole crowd takes a few draws.

type F = Node<"float">;
type V3 = Node<"vec3">;
type V4 = Node<"vec4">;
type Text = DataTexture;

export const zoneNames = zones;
export { wearables, wearing, type Wearable } from "./stock.ts";
/** The one-piece figure for people far away in a stand. */
export const fanPiece = pieces.get("fan")!;
const extras: Record<string, Wearable> = { straps: "pack", arms: "tee", legs: "shorts", socks: "shorts" };

/** Columns of a person's row. Two columns hold last frame's place and pose, for the smoothing pass. */
export const COLUMNS = 17;
export const column = { place: 0, pose: 1, build: 2, oldPlace: 3, oldPose: 4, skin: 5, hair: 6, top: 7, trim: 8, bottom: 9, shoe: 10, bag: 11, wear: 12, face: 13, mind: 16 };
const paints: Record<string, number> = { skin: 5, face: 5, hair: 6, top: 7, trim: 8, under: 8, bottom: 9, shoe: 10, bag: 11, strap: 11 };

type Part = { level: Level; zone: number; option: number };
/** Detail -1 is for people within arm's reach, 0 to 2 for those farther and farther off. */
function gather(kind: "m" | "f" | "you", detail: number): Part[] {
  const parts: Part[] = [];
  for (const [name, piece] of pieces) {
    if (name === "fan") continue;
    const own = name.startsWith(kind + "-"), shared = kind !== "you" && !/^(m|f|you)-/.test(name);
    if (!own && !shared) continue;
    const level = piece.levels[Math.min(detail + 1, piece.levels.length - 1)];
    if (!level) continue;
    const item = (shared ? name : name.slice(kind.length + 1)).replace("hair-", "");
    const wear = kind === "you" ? undefined : (extras[item] ?? (wearables.includes(item as Wearable) ? (item as Wearable) : undefined));
    parts.push({ level, zone: piece.zone, option: wear ? worn(wear) : 0 });
  }
  return parts;
}

type Shape = BufferGeometry & { /** Where the triangles of each piece end, and the thing it belongs to, or 0. */ pieces: { end: number; option: number }[] };
const shapes = new Map<string, Shape>();
/** All pieces of a build at one level of detail, merged. Every cast draws the same one, so nobody may change or dispose it. */
function shapeOf(kind: "m" | "f" | "you", detail: number) {
  const known = shapes.get(kind + detail);
  if (known) return known;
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
      const at = k * 3;
      for (let a = 0; a < 3; a++) normal[(v + k) * 4 + a] = Math.round(level.normal[at + a] * 127);
      kindOf.set([z, paints[zones[z]] ?? 0, option, level.shade[k]], (v + k) * 4);
      // The spare normal byte carries a hair coordinate on locks, a fit weight everywhere else.
      if (level.locks) { normal[(v + k) * 4 + 3] = level.locks[k * 3] - 127; bones[(v + k) * 4 + 3] = level.locks[k * 3 + 1]; weights[(v + k) * 4 + 3] = level.locks[k * 3 + 2]; }
      else normal[(v + k) * 4 + 3] = Math.round(127 * fullness(zones[z], level.position[at], level.position[at + 1], level.position[at + 2]));
    }
    for (let k = 0; k < level.index.length; k++) index[i + k] = level.index[k] + v;
    v += count;
    i += level.index.length;
  }
  let end = 0;
  const geometry = Object.assign(new BufferGeometry(), { pieces: parts.map(({ level, option }) => ({ end: (end += level.index.length), option })) });
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 4, true));
  geometry.setAttribute("bones", new BufferAttribute(bones, 4, true));
  geometry.setAttribute("weights", new BufferAttribute(weights, 4, true));
  geometry.setAttribute("kind", new BufferAttribute(kindOf, 4, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  shapes.set(kind + detail, geometry);
  return geometry;
}

/** A cast's own geometry over the shared shape. `people` is how many can be drawn at once. */
export function figureGeometry(kind: "m" | "f" | "you", detail: number, people: number) {
  const shape = shapeOf(kind, detail);
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const name in shape.attributes) geometry.setAttribute(name, shape.attributes[name]);
  geometry.setAttribute("person", new InstancedBufferAttribute(new Float32Array(people), 1));
  geometry.instanceCount = 0;
  return geometry;
}

/** The triangles of a build that people in these clothes can show. For the few whose clothes never change. */
export function onlyWorn(kind: "m" | "f" | "you", detail: number, wears: number) {
  const { index, pieces } = shapeOf(kind, detail);
  const kept = pieces.flatMap(({ end, option }, i) => {
    const from = i ? pieces[i - 1].end : 0;
    return option && !((wears >>> (option - 1)) & 1) ? [] : [(index!.array as Uint32Array).subarray(from, end)];
  });
  const all = new Uint32Array(kept.reduce((n, piece) => n + piece.length, 0));
  let at = 0;
  for (const piece of kept) { all.set(piece, at); at += piece.length; }
  return new BufferAttribute(all, 1);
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

/** Height of the rim of a hat around the head: higher over the brow, lower behind. */
const rimAt = (brim: F, z: F) => brim.add(smoothstep(0.02, -0.09, z).mul(0.01)).sub(smoothstep(0.0, 0.1, z).mul(0.024)) as unknown as F;

const nodes: Maths<V3, F> = {
  cross: (a, b) => cross(a, b).toVar() as unknown as V3,
  dot: (a, b) => dot(a, b) as unknown as F,
  root: (volume) => sqrt(max(volume, LEAST)).toVar() as unknown as F,
  gain: (line, turned, size) => { const l = line.toVar(); return l.add(turned.div(size)).div(size.add(1)).sub(l).mul(FULL) as unknown as F; },
};

/** Bend the rest shape into its pose, dress it and put it in the world. `still` skips last frame's pose, for people far away. */
const posed = (people: Text, poses: Text, still: boolean) =>
  Fn(() => {
    const row = int(attribute<"float">("person", "float").add(0.5)) as unknown as Node<"int">;
    const bones = attribute<"vec4">("bones", "vec4"), weights = attribute<"vec4">("weights", "vec4"), kind = attribute<"vec4">("kind", "vec4"), turned = attribute<"vec4">("normal", "vec4");
    const build = load(people, column.build, row).toVar(), wear = load(people, column.wear, row).toVar();
    const item = floor(kind.z.mul(255).add(0.5)).toVar(), bit = item.sub(1).toVar();
    const words = select(bit.lessThan(15.5), build.w, wear.x) as unknown as F;
    const hidden = item.greaterThan(0.5).and(bitAnd(shiftRight(int(words.add(0.5)), int(bit.sub(select(bit.lessThan(15.5), 0, 16)).add(0.5))), 1).equal(0));
    const out = vec3(0, -500, 0).toVar(), before = vec3(0, -500, 0).toVar();
    // Handed on like `restBent`: three drops what a branch writes to a plain variable that only `normalLocal` reads.
    const outward = varyingProperty("vec3", "vPersonNormal");
    outward.assign(vec3(0, 1, 0));
    restBent.assign(vec4(attribute<"vec3">("position", "vec3"), 0));
    // What this person does not wear costs no more than this.
    If(hidden.not(), () => {
      const place = load(people, column.place, row).toVar(), pose = load(people, column.pose, row).toVar();
      const zoneOf = floor(kind.x.mul(255).add(0.5)).toVar();
      const rest = attribute<"vec3">("position", "vec3").toVar(), facing = turned.xyz.toVar();
      const seed = pose.w.mul(37.7).fract().toVar();
      paintOf.assign(load(people, whole(kind.y), row));
      about.assign(vec4(zoneOf, kind.w, seed, item));
      hairOf.assign(vec4(turned.w, bones.w, weights.w, wear.y));
      // Clothes over a fuller or slighter body.
      const cloth = zoneOf.greaterThan(1.5).and(zoneOf.lessThan(4.5)).or(zoneOf.equal(zone("under")));
      rest.addAssign(facing.mul(select(cloth.or(zoneOf.equal(zone("skin"))), build.z.mul(turned.w), 0)));

      const isHair = zoneOf.equal(zone("hair")).toVar(), aloft = smoothstep(1.5, 1.52, rest.y).toVar();
      const strand = vec3(0, -1, 0).toVar();
      // The head: a hat presses the hair to the skull, and the face takes its own shape.
      If(rest.y.greaterThan(1.32).and(isHair.or(rest.y.greaterThan(1.5))), () => {
        If(wear.y.greaterThan(0.5), () => {
          // A tail or knot comes out below the rim.
          const style = (name: Wearable) => item.equal(worn(name));
          const behind = smoothstep(0.1, 0.118, rest.z).mul(select(style("tail"), 0.052, select(style("braids"), 0.03, 0)));
          const knot = smoothstep(0.06, 0.045, rest.sub(vec3(0, 1.738, 0.098)).length()).mul(select(style("bun"), 0.105, 0));
          If(isHair, () => { rest.y.subAssign(behind.add(knot)); rest.z.addAssign(knot.mul(0.12)); });
          const free = behind.add(knot).greaterThan(0.012);
          const over = rest.y.sub(rimAt(wear.y as F, rest.z as F)).toVar(), core = vec3(0, 1.645, 0.012);
          const under = select(isHair, smoothstep(-0.004, 0.014, over).mul(0.34).add(smoothstep(-0.022, 0.0, over).mul(0.02)), select(zoneOf.equal(zone("face")), smoothstep(-0.002, 0.012, over).mul(0.045), 0));
          rest.assign(mix(rest, core, select(free, 0, under)));
        });
        // Hair runs from a crown at the back of the head.
        const flow = rest.sub(vec3(0.01, 1.775, 0.055)).toVar();
        const level = smoothstep(1.62, 1.5, rest.y);
        const along = mix(flow.normalize(), vec3(0, -1, 0), level);
        strand.assign(along.sub(facing.mul(dot(along, facing))).normalize());
        const a = load(people, column.face, row).toVar(), b = load(people, column.face + 1, row).toVar(), c = load(people, column.face + 2, row).toVar(), mind = load(people, column.mind, row).toVar();
        const open = chatter(time as unknown as F, seed as unknown as F).mul(mind.z).toVar();
        const shape = (p: V3) => bendFace(p, a, b, c, wear.w, open) as unknown as V3;
        const p = shape(rest as unknown as V3).toVar();
        If(zoneOf.lessThan(1.5), () => {
          const u = vec3(facing.z, facing.x, facing.y), t = u.sub(facing.mul(dot(u, facing))).normalize().toVar(), s = cross(facing, t).toVar();
          const step = 0.0015;
          facing.assign(cross(shape(rest.add(t.mul(step)) as unknown as V3).sub(p), shape(rest.add(s.mul(step)) as unknown as V3).sub(p)).normalize());
        });
        rest.assign(mix(rest, p, aloft));
      });

      const joint = [whole(bones.x), whole(bones.y), whole(bones.z)].map((i) => i.mul(3).toVar());
      const share = [weights.x, weights.y, weights.z];
      const rowsOf = (at: V4) => {
        const from = int(at.x.add(0.5)) as unknown as Node<"int">, to = int(at.y.add(0.5)) as unknown as Node<"int">;
        return joint.map((j) => [0, 1, 2].map((r) => { const x = j.add(r) as unknown as Node<"int">; return mix(load(poses, x, from), load(poses, x, to), at.z).toVar() as unknown as V4; }));
      };
      const blended = (m: V4[][]) => [0, 1, 2].map((r) => m[0][r].mul(share[0]).add(m[1][r].mul(share[1])).add(m[2][r].mul(share[2])).toVar() as unknown as V4);
      // Sleeves and arms keep their girth at the shoulder and elbow. People far away do without, as their own coarse pieces allow for, and so does whatever one bone holds.
      const last = floor(max(bones.x, bones.y, bones.z).mul(255).add(0.5)).toVar();
      const isJoint = (i: number) => last.equal(joints[i]);
      const arms = isJoint(0).or(isJoint(1)).or(isJoint(2)).or(isJoint(3)).and(weights.x.lessThan(0.999)).toVar();
      const placeOf = (name: "armR" | "foreR") => vec3(...(Array.from(restOf.subarray(bone[name] * 3, bone[name] * 3 + 3)) as [number, number, number]));
      const fromJoint = rest.sub(select(isJoint(1).or(isJoint(3)), placeOf("foreR"), placeOf("armR")).mul(vec3(select(last.lessThan(bone.clavR), -1, 1), 1, 1))).toVar() as unknown as V3;
      const stand = (m: V4[], at: V4) => {
        const p = vec4(rest, 1);
        const local = vec3(dot(m[0], p), dot(m[1], p), dot(m[2], p)).toVar();
        if (!still) If(arms, () => {
          const [a, b, c] = m.map((row) => row.xyz as unknown as V3);
          local.addAssign(vec3(...refill(nodes, a, b, c, fromJoint)));
        });
        local.mulAssign(pose.w);
        // Feet follow a slope while the body stays upright.
        const low = smoothstep(1.0, 0.1, local.y);
        local.y.addAssign(local.x.mul(build.x).add(local.z.mul(build.y)).mul(low));
        const c = cos(at.w).toVar(), s = sin(at.w).toVar();
        return vec3(local.x.mul(c).add(local.z.mul(s)), local.y, local.z.mul(c).sub(local.x.mul(s))).add(at.xyz) as unknown as V3;
      };
      const each = rowsOf(pose), m = blended(each);
      // How far the joint under this bit of cloth is bent.
      const up = (n: number) => vec3(each[n][0].y, each[n][1].y, each[n][2].y);
      const bent = select(cloth, dot(up(0), up(1)).oneMinus().mul(share[1]).add(dot(up(0), up(2)).oneMinus().mul(share[2])).mul(2).clamp(0, 1), 0);
      restBent.assign(vec4(attribute<"vec3">("position", "vec3"), bent as unknown as Node<"float">));
      out.assign(stand(m, place));
      const c = cos(place.w).toVar(), s = sin(place.w).toVar();
      const spun = (v: V3) => { const x = dot(m[0].xyz, v), y = dot(m[1].xyz, v), z = dot(m[2].xyz, v); return vec3(x.mul(c).add(z.mul(s)), y, z.mul(c).sub(x.mul(s))); };
      outward.assign(spun(facing as unknown as V3));
      strandRow.assign(vec4(spun(strand as unknown as V3), row.toFloat()));
      const oldPlace = load(people, column.oldPlace, row);
      before.assign(still ? stand(m, oldPlace) : stand(blended(rowsOf(load(people, column.oldPose, row))), oldPlace));
    });
    // Set out here: inside a branch three would put the resting normal back afterwards.
    normalLocal.assign(outward);
    positionPrevious.assign(before);
    return out;
  })();

export type FigureMaterial = MeshStandardMaterial;
/** `mask` hides pixels, for people who come between the camera and the player. */
export function figureMaterial(people: Text, poses: Text, { still = false, mask = null as Node | null, shadowMask = null as Node | null } = {}): FigureMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.9 });
  return Object.assign(material, { positionNode: posed(people, poses, still), ...drawing(people, mask, shadowMask) });
}
