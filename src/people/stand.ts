import {
  attribute, bitAnd, bool, clamp, cos, float, floor, Fn, fract, int, ivec2, max, mix, mod, mul, normalLocal, positionPrevious, select, shiftRight, sin, smoothstep, sub, add, step, textureLoad, uniform,
  varyingProperty, vec3, vec4, vertexIndex,
} from "three/tsl";
import {
  Box3, BufferAttribute, Color, DoubleSide, Frustum, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, MeshStandardMaterial, Sphere, Vector3, type Camera, type DataTexture, type Node,
} from "three/webgpu";
import { clearView } from "../worlds/boulder/main-campus/landscape/clearView.ts";
import { createCast, createClips } from "./cast.ts";
import { fanPiece, numbers, wearing, zoneNames } from "./figure.ts";
import { dice } from "./dice.ts";
import { someone, type Look } from "./look.ts";
import { cheer, grip, shift, sit, stand } from "./postures.ts";
import { plain, rise, type Mood, type Sums } from "./rise.ts";
import { blend, BONES, bone, matrices, newPlaced, place, type Pose } from "./skeleton.ts";

// A stand full of fans. Close ones are whole figures. The rest are one small shape whose postures were worked out beforehand,
// so the graphics card only blends two rows of numbers a corner. Everyone goes from sitting (0) to standing (0.5) to arms up (1),
// and one rule, `rise`, says how far each fan has gone. Both kinds of fan use it.

type F = Node<"float">;
type I = Node<"int">;
type V4 = Node<"vec4">;

/** Five steps from sitting to cheering, in a few versions. */
const KEYS = 5;
const sorts = [
  { sitting: { doing: "rest" }, up: "arms" }, { sitting: { doing: "phone" }, up: "clap" }, { sitting: { doing: "talk" }, up: "arms" },
  { sitting: { doing: "rest", back: 0.02 }, up: "fist" }, { sitting: { doing: "rest", legs: "ahead" }, up: "clap" }, { sitting: { doing: "rest", back: -0.22 }, up: "arms" },
] as const;
function steps(sort: (typeof sorts)[number], height: number, index: number): Pose[] {
  // On their feet they stand clear of the seat, about where the feet were.
  const ahead = (pose: Pose) => shift(pose, 0, [0, 0, -0.27]);
  const down = sit(index * 2.7, { height, ...sort.sitting }), upright = ahead(stand(index * 3, { hip: index % 2 ? 1 : -1 }));
  const half = blend(sit(0, { height, back: -0.55 }), upright, 0.38);
  const high = ahead(cheer(0.1, { doing: sort.up }));
  const lifted = blend(upright, high, 0.5);
  // Hands come up past the chest, not out to the sides into the neighbours.
  if (sort.up !== "clap") grip(lifted, "right", [0.21, 1.42, -0.6], [0.6, -1, 0.1]);
  if (sort.up === "arms") grip(lifted, "left", [-0.21, 1.42, -0.6], [-0.6, -1, 0.1]);
  return [down, half, upright, lifted, high];
}

export type Seats = Float32Array | { x: number; y: number; z: number; yaw: number }[];
export type StandOptions = {
  /** Share of seats taken. */ filled?: number;
  /** Share on their feet all the time. */ standing?: number;
  seed?: number;
  /** Height of the bench above the floor. */ seatHeight?: number;
  /** Clothes for the seat at this place in the list. Without it `someone` makes a fan up. */ look?: (seat: number) => Look;
  /** Whether this seat's fan is on their feet all the time. Without it `standing` decides. */ upright?: (seat: number) => boolean;
  /** What stands between this eye and the seats, if anything does: a test that is true for a seat nobody can see from there. It may
   * not leave a gap narrower than five metres among those it hides. */ behind?: (eye: Vector3) => ((x: number, y: number, z: number) => boolean) | undefined;
};

/** Metres from the eye at which a fan gets simpler. Up to the first one they are whole figures, if they are among the `CLOSE` nearest. */
const NEAR = 26, FAIR = 45, FAR = 75, CLOSE = 48;

const WIDE = 2048;
const tint = new Color();
/** A colour in one whole number. Square roots keep the dark ones apart. */
const pack = (hex: number) => { tint.setHex(hex); const part = (v: number) => Math.round(Math.sqrt(v) * 255); return part(tint.r) * 65536 + part(tint.g) * 256 + part(tint.b); };

/** What tops a fan: 0 short hair, 1 long hair, 2 a hat, so that those far off look like the figures they turn into. */
const LONG = wearing("long", "wavy", "bob"), HAT = wearing("cap", "beanie");
const topping = (l: Look) => (l.wears & HAT ? 2 : l.wears & LONG ? 1 : 0);

type Shape = { position: number[]; normal: number[]; shade: number[]; zone: number[]; bones: number[]; weights: number[]; index: number[] };

/** The farthest fans: a head, a trunk, a lap and two arms in 38 triangles. */
function speck(): Shape {
  const s: Shape = { position: [], normal: [], shade: [], zone: [], bones: [], weights: [], index: [] };
  const z = (name: string) => zoneNames.indexOf(name);
  const dot = (p: number[], n: number[], zone: string, b: number, shade = 230) => { s.position.push(...p); const l = Math.hypot(...n); s.normal.push(...n.map((v) => v / l)); s.zone.push(z(zone)); s.bones.push(b, 0); s.weights.push(1, 0); s.shade.push(shade); return s.zone.length - 1; };
  // Corners may come in either order: each triangle is turned to face the way its corners' normals do.
  const face = (...v: number[]) => {
    for (let i = 2; i < v.length; i++) {
      const c = [v[0], v[i - 1], v[i]], [p, q, r] = c.map((k) => s.position.slice(k * 3, k * 3 + 3)), a = q.map((w, k) => w - p[k]), b = r.map((w, k) => w - p[k]);
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const out = n.reduce((sum, w, j) => sum + w * c.reduce((m, k) => m + s.normal[k * 3 + j], 0), 0);
      s.index.push(...(out < 0 ? [c[0], c[2], c[1]] : c));
    }
  };
  const h = bone.head, sides = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const jaw = sides.map(([x, w]) => dot([x * 0.066, 1.54, w * 0.09], [x, -0.3, w], w > 0 ? "hair" : "skin", h, 190)), brow = sides.map(([x, w], i) => dot([x * 0.08, 1.685, w * 0.098 + 0.005], [x, 0.25, w], i ? "hair" : "skin", h)), crown = sides.map(([x, w]) => dot([x * 0.05, 1.755, w * 0.06 + 0.012], [x * 0.4, 1, w * 0.4], "hair", h));
  for (const [low, high] of [[jaw, brow], [brow, crown]]) low.forEach((a, i) => face(a, low[(i + 1) % 4], high[(i + 1) % 4], high[i]));
  face(crown[0], crown[1], crown[2], crown[3]);
  const corner = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  const low = corner.map(([x, w]) => dot([x * 0.17, 0.92, w * 0.12], [x, 0, w], "top", bone.pelvis, 170)), high = corner.map(([x, w]) => dot([x * 0.19, 1.42, w * 0.095], [x, 0.5, w], "top", bone.chest)), neck = dot([0, 1.52, 0.01], [0, 1, 0], "top", bone.neck);
  low.forEach((a, i) => { const j = (i + 1) % 4; face(a, low[j], high[j], high[i]); face(high[i], high[j], neck); });
  const legs = [-1, 1].map((k) => [["thigh", 0.93, 200], ["shin", 0.5, 220], ["shin", 0.06, 150]].map(([b, y, shade]) => dot([k * 0.16, y as number, -0.055], [k * 0.2, 0.3, -1], "bottom", bone[`${b}${k < 0 ? "L" : "R"}` as "shinL"], shade as number)));
  for (const i of [0, 1]) face(legs[0][i], legs[1][i], legs[1][i + 1], legs[0][i + 1]);
  for (const k of [-1, 1]) {
    const e = k < 0 ? "L" : "R", out = [k, 0.4, -0.5];
    const a = dot([k * 0.15, 1.44, 0], out, "top", bone[`arm${e}` as "armL"]), b = dot([k * 0.2, 1.33, 0], out, "top", bone[`arm${e}` as "armL"]);
    const c = dot([k * 0.52, 0.99, -0.01], out, "top", bone[`fore${e}` as "foreL"]), d = dot([k * 0.49, 0.93, -0.02], out, "skin", bone[`hand${e}` as "handL"]);
    face(a, b, d, c);
  }
  return s;
}
function carved(level: number): Shape {
  const { position, normal, shade, bones, weights, index } = fanPiece.levels[level]!, n = shade.length;
  const s: Shape = { position: [...position], normal: [...normal], shade: [...shade], zone: [], bones: [], weights: [], index: [...index] };
  for (let i = 0; i < n; i++) {
    s.zone.push(bones[i * 4 + 2]);
    s.bones.push(bones[i * 4], bones[i * 4 + 1]);
    s.weights.push(weights[i * 4] / 255, weights[i * 4 + 1] / 255);
  }
  return s;
}

const colourOf = varyingProperty("vec3", "vFanColour");
const shadeOf = varyingProperty("float", "vFanShade");
const restOf = varyingProperty("vec3", "vFanRest");
const hairOf = varyingProperty("vec4", "vFanHair");
const topOf = varyingProperty("vec3", "vFanTop");
const bottomOf = varyingProperty("vec3", "vFanBottom");
const skinOf = varyingProperty("vec3", "vFanSkin");

/** Colour by place on the resting body, so hairline, waist and cuffs stay clean lines however few corners there are. */
const drawnOn = Fn(() => {
  const p = restOf.toVar(), ax = p.x.abs().toVar(), blur = float(0.004);
  const over = (edge: Node<"float"> | number, v: Node<"float">) => smoothstep(sub(edge as F, blur), add(edge as F, blur), v) as unknown as F;
  const out = mix(vec3(0.3), bottomOf, over(0.1, p.y as F)).toVar();
  out.assign(mix(out, topOf, over(0.93, p.y.add(over(0.24, ax as F)) as unknown as F)));
  out.assign(mix(out, skinOf, over(0.515, ax as F).max(over(1.462, p.y.sub(p.z.mul(0.35)) as unknown as F).mul(over(0.1, ax as F).oneMinus()))));
  // Hair to the brow in front and the nape behind. Some wear it long.
  const line = mix(1.695, hairOf.w, smoothstep(-0.055, 0.05, p.z)) as unknown as F;
  out.assign(mix(out, hairOf.xyz, over(line, p.y as F).mul(over(0.1, ax as F).oneMinus())));
  const dab = (x: number, y: number, wide: number, tall: number) => ax.sub(x).div(wide).pow2().add(p.y.sub(y).div(tall).pow2()).negate().exp();
  const front = smoothstep(-0.05, -0.075, p.z);
  out.mulAssign(float(1).sub(dab(0.032, 1.637, 0.015, 0.009).mul(0.62).add(dab(0.0, 1.5705, 0.022, 0.0045).mul(0.4)).mul(front)));
  return out;
});

/**
 * People for a list of seats: 40,000 and more in a few draws.
 *
 * A seat is `x, y, z, yaw`, either as objects or as four numbers after each other in a Float32Array. `y` is the floor under the
 * feet, not the bench. `x, z` is where the hips rest on the bench. `yaw` is the way they look: 0 toward -z, 1.57 toward -x.
 * Add `group` to a group that does not move, and call `update` every frame.
 */
export function createStand(seats: Seats, { filled = 0.97, standing = 0.12, seed = 1, seatHeight = 0.43, look: chosen, upright: up, behind }: StandOptions = {}) {
  const given = seats instanceof Float32Array ? seats : Float32Array.from(seats.flatMap(({ x, y, z, yaw }) => [x, y, z, yaw]));
  const taken: number[] = [], roll = dice(seed * 7919 + 3);
  for (let i = 0; i < given.length / 4; i++) if (roll() < filled) taken.push(i);
  let cx = 0, cz = 0;
  for (const i of taken) { cx += given[i * 4] / taken.length; cz += given[i * 4 + 2] / taken.length; }

  // Neighbours share a cell, and a cell is drawn or left out as a whole.
  const cells = new Map<string, { list: number[]; ball: Sphere; top: number; marks: number[][] }>(), SIZE = 7;
  const count = taken.length, table = numbers(WIDE, Math.max(1, Math.ceil((count * 2) / WIDE))), rows = table.image.data as Float32Array;
  const luck = new Float32Array(count), taste = new Float32Array(count), angle = new Float32Array(count), tall = new Float32Array(count), stands = new Uint8Array(count);
  const look = (i: number): Look => chosen?.(taken[i]) ?? someone(seed * 1000003 + taken[i], { bag: false, fan: true });
  for (let i = 0; i < count; i++) {
    const [x, y, z, yaw] = given.subarray(taken[i] * 4, taken[i] * 4 + 4), l = look(i);
    luck[i] = Math.fround(roll()); taste[i] = Math.fround(roll()); stands[i] = (up?.(taken[i]) ?? roll() < standing) ? 1 : 0;
    // Whole eights do not change a height, as above.
    tall[i] = l.tall + 8 * topping(l);
    angle[i] = Math.atan2(z - cz, x - cx) / (Math.PI * 2) + 0.5;
    const sort = Math.floor(luck[i] * 997) % sorts.length;
    rows.set([x, y, z, yaw, pack(l.top), pack(topping(l) === 2 ? l.trim : l.hair), pack(l.skin), pack(l.bottom)], i * 8);
    // Small facts ride on the seat's turn: whole turns do not change it.
    rows[i * 8 + 3] = ((yaw % 6.283185) + 6.283185) % 6.283185 + 8 * (sort + 8 * stands[i]);
    const key = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
    let cell = cells.get(key);
    if (!cell) cells.set(key, (cell = { list: [], ball: new Sphere(), top: 0, marks: [] }));
    cell.list.push(i);
  }
  const chance = numbers(WIDE, Math.max(1, Math.ceil(count / WIDE)));
  for (let i = 0; i < count; i++) (chance.image.data as Float32Array).set([luck[i], taste[i], angle[i], tall[i]], i * 4);
  const spot = new Vector3();
  for (const cell of cells.values()) {
    const { list, ball, marks } = cell;
    ball.setFromPoints(list.map((i) => new Vector3(rows[i * 8], rows[i * 8 + 1] + 0.9, rows[i * 8 + 2])));
    ball.radius += 1.2;
    // Its corners and its middle, on the lowest floor and on the highest. Where all of them are out of sight, everybody is.
    const { min, max } = new Box3().setFromPoints(list.map((i) => new Vector3(rows[i * 8], rows[i * 8 + 1], rows[i * 8 + 2])));
    cell.top = max.y;
    for (const y of [min.y, max.y]) marks.push([min.x, y, min.z], [max.x, y, min.z], [min.x, y, max.z], [max.x, y, max.z], [(min.x + max.x) / 2, y, (min.z + max.z) / 2]);
  }

  // Every posture of every small shape, one row each.
  const shapes = [carved(0), carved(1), speck()];
  const poses = sorts.map((sort, i) => steps(sort, seatHeight, i));
  const corners = shapes.reduce((n, s) => n + s.zone.length, 0), baked = numbers(corners, sorts.length * KEYS), data = baked.image.data as Float32Array;
  const placed = newPlaced(), m = new Float32Array(BONES * 12);
  poses.flat().forEach((pose, row) => {
    matrices(place(pose, placed), m);
    let at = 0;
    for (const s of shapes)
      for (let i = 0; i < s.zone.length; i++, at++) {
        const p = [0, 0, 0], n = [0, 0, 0];
        for (const j of [0, 1]) {
          const w = s.weights[i * 2 + j], o = s.bones[i * 2 + j] * 12;
          if (w > 0) for (let r = 0; r < 3; r++) {
            let sum = m[o + r * 4 + 3], tip = 0;
            for (let k = 0; k < 3; k++) { sum += m[o + r * 4 + k] * s.position[i * 3 + k]; tip += m[o + r * 4 + k] * s.normal[i * 3 + k]; }
            p[r] += w * sum; n[r] += w * tip;
          }
        }
        // The normal as two numbers of 0 to 255 in one.
        const l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1;
        let a = n[0] / l, b = n[1] / l;
        if (n[2] < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
        data.set([...p, Math.round((a * 0.5 + 0.5) * 255) * 256 + Math.round((b * 0.5 + 0.5) * 255)], (row * corners + at) * 4);
      }
  });

  const now = { time: uniform(0), mood: uniform(0.06), cheer: uniform(0), wave: uniform(0), waving: uniform(0) };
  const load = (map: DataTexture, x: I, y: I) => textureLoad(map, ivec2(x as never, y as never)) as unknown as V4;
  const whole = (v: unknown) => int(v as never) as unknown as I;
  const nodes = { add, sub, mul, sin, cos, max, step, fract, clamp, smoothstep } as unknown as Sums<F>;
  const paint = (v: F) => vec3(floor(v.div(65536)), floor(mod(v, 65536).div(256)), mod(v, 256)).div(255).pow(2);
  const seated = Fn(() => {
    const seat = whole(attribute<"float">("seat", "float").add(0.5)).toVar(), about = attribute<"vec4">("about", "vec4");
    const at = (n: I) => [bitAnd(n, WIDE - 1), shiftRight(n, 11)] as unknown as [I, I];
    const a = load(table, ...at(seat.mul(2) as unknown as I)).toVar(), b = load(table, ...at(seat.mul(2).add(1) as unknown as I)).toVar(), c = load(chance, ...at(seat)).toVar();
    const facts = floor(a.w.div(8)).toVar(), yaw = a.w.sub(facts.mul(8)).toVar(), sort = mod(facts, 8), upright = floor(facts.div(8));
    const u = rise<F>(nodes, c.x as F, c.y as F, c.z as F, upright as unknown as F, now as unknown as Mood<F>).mul(KEYS - 1).toVar();
    const from = floor(u).min(KEYS - 2).toVar(), row = whole(sort.mul(KEYS).add(from).add(0.5)).toVar(), corner = whole(vertexIndex).add(whole(about.w)) as unknown as I;
    const p = load(baked, corner, row).toVar(), q = load(baked, corner, row.add(1) as unknown as I).toVar(), t = u.sub(from).toVar();
    const facing = (v: F) => {
      const x = floor(v.div(256)).div(127.5).sub(1).toVar(), y = mod(v, 256).div(127.5).sub(1).toVar(), z = float(1).sub(x.abs()).sub(y.abs()).toVar(), over = z.negate().max(0);
      return vec3(x.add(select(x.greaterThanEqual(0), over.negate(), over)), y.add(select(y.greaterThanEqual(0), over.negate(), over)), z).normalize();
    };
    const top = floor(c.w.div(8)).toVar(), high = c.w.sub(top.mul(8));
    const n = mix(facing(p.w as F), facing(q.w as F), t).toVar(), local = mix(p.xyz, q.xyz, t).mul(high).toVar();
    const cy = cos(yaw).toVar(), sy = sin(yaw).toVar();
    normalLocal.assign(vec3(n.x.mul(cy).add(n.z.mul(sy)), n.y, n.z.mul(cy).sub(n.x.mul(sy))).normalize());
    const zone = floor(about.x.add(0.5)), is = (name: string) => zone.equal(zoneNames.indexOf(name));
    colourOf.assign(select(is("hair"), paint(b.y as F), select(is("top"), paint(b.x as F), select(is("bottom"), paint(b.w as F), select(is("shoe"), vec3(0.25), paint(b.z as F))))));
    shadeOf.assign(about.y);
    restOf.assign(attribute<"vec3">("position", "vec3"));
    hairOf.assign(vec4(paint(b.y as F), select(top.greaterThan(1.5), 1.668, select(top.greaterThan(0.5), 1.47, 1.585))));
    topOf.assign(paint(b.x as F));
    bottomOf.assign(paint(b.w as F));
    skinOf.assign(paint(b.z as F));
    const world = vec3(local.x.mul(cy).add(local.z.mul(sy)), local.y, local.z.mul(cy).sub(local.x.mul(sy))).add(a.xyz).toVar();
    positionPrevious.assign(world);
    return world;
  })();

  const group = new Group();
  group.name = "stand";
  let first = 0;
  const meshes = shapes.map((s, level) => {
    const n = s.zone.length, geometry = new InstancedBufferGeometry();
    const about = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) about.set([s.zone[i], s.shade[i] / 255, 0, first], i * 4);
    first += n;
    geometry.setAttribute("position", new BufferAttribute(Float32Array.from(s.position), 3));
    geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(s.normal), 3));
    geometry.setAttribute("about", new BufferAttribute(about, 4));
    geometry.setAttribute("seat", new InstancedBufferAttribute(new Float32Array(count), 1));
    geometry.setIndex(s.index);
    geometry.instanceCount = 0;
    const material = Object.assign(new MeshStandardMaterial({ roughness: 0.9, side: level === 2 ? DoubleSide : 0 }), {
      positionNode: seated, colorNode: (level === 2 ? colourOf : drawnOn()).mul(shadeOf.mul(0.5).add(0.5)), aoNode: shadeOf,
      // Like everybody on campus, those between the camera and the student make way.
      maskNode: level ? null : clearView,
    });
    const mesh = new Mesh(geometry, material);
    mesh.name = `fans-${level}`;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  // Whole figures for the seats beside the camera.
  const FRAMES = 48;
  const clips = createClips(Object.fromEntries(poses.map((keys, i) => [`${i}`, { frames: FRAMES, pose: (part: number) => { const u = Math.min(1, (part * FRAMES) / (FRAMES - 2)) * (KEYS - 1), k = Math.min(KEYS - 2, Math.floor(u)); return blend(keys[k], keys[k + 1], u - k); } }])));
  const cast = createCast({ capacity: CLOSE, builds: ["m", "f"], details: [0, 1, 2], clips, mask: clearView, shadowMask: bool(true), stillFrom: 9, shadowsTo: 1 });
  group.add(cast.group);
  const slot = new Map<number, number>(), free = Array.from({ length: CLOSE }, (_, i) => i), builds = new Uint8Array(CLOSE), fine = new Uint8Array(CLOSE);

  const frustum = new Frustum(), view = new Matrix4(), seen = new Matrix4(), eye = new Vector3(), lastEye = new Vector3(1e9, 0, 0), ahead = new Vector3(), lastAhead = new Vector3(), ball = new Sphere();
  let lens = 0, cheering = 0, left = 0, lap = 0, light = false;
  const lists: number[][] = [[], [], []];

  function choose(camera: Camera) {
    seen.multiplyMatrices(camera.projectionMatrix, view.copy(camera.matrixWorld).invert());
    frustum.setFromProjectionMatrix(seen, camera.coordinateSystem, camera.reversedDepth);
    for (const list of lists) list.length = 0;
    const close: { i: number; d: number }[] = [], hidden = behind?.(eye);
    for (const cell of cells.values()) {
      const d = cell.ball.center.distanceTo(eye) - cell.ball.radius;
      // A margin, so the lists stay good until the camera has moved on.
      ball.center.copy(cell.ball.center);
      ball.radius = cell.ball.radius + 1 + Math.max(0, d) * 0.045;
      if (!frustum.intersectsSphere(ball) || (hidden && cell.marks.every(([x, y, z]) => hidden(x, y, z)))) continue;
      const fans = hidden ? cell.list.filter((i) => !hidden(rows[i * 8], rows[i * 8 + 1], rows[i * 8 + 2])) : cell.list;
      // The second shape has no feet. So it may only come sooner for those the eye looks down on, over the row behind them.
      if (d > NEAR) { const list = lists[d < FAIR && !(light && eye.y > cell.top + 1) ? 0 : d < FAR ? 1 : 2]; for (const i of fans) list.push(i); continue; }
      for (const i of fans) {
        const away = spot.set(rows[i * 8], rows[i * 8 + 1] + 0.9, rows[i * 8 + 2]).distanceTo(eye);
        if (away < NEAR) close.push({ i, d: away });
        else lists[0].push(i);
      }
    }
    close.sort((a, b) => a.d - b.d);
    for (const { i } of close.splice(CLOSE)) lists[0].push(i);
    const wanted = new Set(close.map((c) => c.i));
    for (const [i, s] of slot) if (!wanted.has(i)) { slot.delete(i); free.push(s); }
    for (const { i, d } of close) {
      let s = slot.get(i);
      if (s === undefined) {
        slot.set(i, (s = free.pop()!));
        const l = look(i);
        cast.dress(s, l);
        builds[s] = l.build === "m" ? 0 : 1;
        cast.stand(s, rows[i * 8], rows[i * 8 + 1], rows[i * 8 + 2], rows[i * 8 + 3] % 8);
      }
      const away = light ? d * 2 : d;
      fine[s] = away < 2.5 ? 0 : away < 6.5 ? 1 : 2;
    }
    for (const [level, mesh] of meshes.entries()) {
      const seat = mesh.geometry.getAttribute("seat") as InstancedBufferAttribute, list = lists[level];
      (seat.array as Float32Array).set(list);
      seat.clearUpdateRanges();
      seat.addUpdateRange(0, list.length);
      seat.needsUpdate = list.length > 0;
      (mesh.geometry as InstancedBufferGeometry).instanceCount = list.length;
      mesh.visible = list.length > 0;
    }
    const show: number[][][] = [[[], [], []], [[], [], []]];
    for (const s of slot.values()) show[builds[s]][fine[s]].push(s);
    cast.show(show);
  }

  return {
    group,
    /** How many seats are taken. */
    people: count,
    /** Call every frame with the camera that draws them. */
    update(camera: Camera, dt: number) {
      const time = (now.time.value += dt);
      if (left > 0) left -= dt;
      cheering += ((left > 0 ? 1 : 0) - cheering) * (1 - Math.exp(-dt * (left > 0 ? 3.2 : 0.7)));
      now.cheer.value = cheering < 0.01 ? 0 : cheering;
      if (now.waving.value) { lap -= dt / 32; now.wave.value += dt / 32; if (lap <= 0) now.waving.value = 0; }
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      camera.getWorldDirection(ahead);
      const zoom = camera.projectionMatrix.elements[0];
      if (eye.distanceToSquared(lastEye) > 0.6 || ahead.dot(lastAhead) < 0.9993 || Math.abs(zoom - lens) > 0.01) {
        choose(camera);
        lastEye.copy(eye); lastAhead.copy(ahead); lens = zoom;
      }
      if (!slot.size) return;
      const mood: Mood<number> = { time, mood: now.mood.value, cheer: now.cheer.value, wave: now.wave.value, waving: now.waving.value };
      for (const [i, s] of slot) {
        const u = rise(plain as Sums<number>, luck[i], taste[i], angle[i], stands[i], mood);
        cast.play(s, `${Math.floor(luck[i] * 997) % sorts.length}`, (u * (FRAMES - 2)) / FRAMES);
      }
      cast.touch();
    },
    /** For a small picture on a slow computer. Its dots are twice as big, so whole figures get simpler at half the distance, and the
     * second shape follows right after them. The simplest one stays as far away as ever: a row of it on its feet looks like a fence. */
    lighten(on: boolean) { light = on; lens = 0; },
    /** Share of the fans who get up now and then, 0 to 1. Starts at 0.06. */
    mood(share: number) { now.mood.value = Math.min(0.98, Math.max(0, share)); },
    /** A score: nearly everyone jumps up with their arms raised for this many seconds. */
    cheer(seconds = 5) { left = seconds; },
    /** Send a wave around the ground. One lap takes 32 seconds. */
    wave(laps = 2) { now.waving.value = 1; lap = laps; now.wave.value = 0; },
    /** For checks: how many are drawn in each way, closest first. */
    drawn: () => [slot.size, ...lists.map((list) => list.length)],
  };
}
export type Stand = ReturnType<typeof createStand>;
