import { Break, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, diffuseContribution, dot, float, Fn, If, int, ivec2, instanceIndex, Loop, normalWorld, positionGeometry, positionWorld, renderGroup, smoothstep, textureLoad, uniform, varying, vec3, vec4 } from "three/tsl";
import { AnalyticLightNode, BufferGeometry, Color, CustomBlending, DataTexture, Float32BufferAttribute, FloatType, InstancedBufferGeometry, Light, Mesh, MeshBasicNodeMaterial, NearestFilter, OneFactor, RGBAFormat, Vector2, type Node, type NodeBuilder } from "three/webgpu";
import type { F, V3 } from "./frame.ts";
import { isLeafy } from "./material.ts";
import { night } from "./sky.ts";

// Lamps, headlights, string lights and floodlights. Every light is one row of a table. A map of the ground in squares of eight
// metres lists the lights that reach each square, so a pixel looks at the few near it, and thousands cost no more than those.
// They reach whatever takes sunlight: ground, walls, trees and people. They throw no shadows, and shine only at night.

export type LocalLight = {
  /** Put it somewhere else, every frame if need be. */
  move(x: number, y: number, z: number, aim?: readonly [number, number, number]): void;
  /** New colour and strength, at any moment, such as on a beat. */
  set(color: number, strength: number): void;
  remove(): void;
};
export type LightOptions = {
  /** x, y and z in metres. */
  at: readonly [number, number, number];
  color?: number;
  /** Brightness of a white card one metre away, where 1 is a card in the midday sun. A path lamp has about 9. */
  strength: number;
  /** Metres at which it has faded to nothing. Keep it short: only the sixteen strongest lights reach any one spot. */
  reach: number;
  /** Where a spotlight points, as a direction. Without it the light goes every way. */
  aim?: readonly [number, number, number];
  /** Half the angle of the cone, in degrees. */
  spread?: number;
  /** Size of the shine round the lamp itself in metres. 0 for none. */
  shine?: number;
};

/** Squares of ground eight metres wide, and how many of them the map has each way. It travels with the eye. */
export const SQUARE = 8;
export const SIDE = 96;
/** Lights that one square can hold. */
export const SLOTS = 16;
/** One less than this fit. Two numbers below 4096 fill what a float holds exactly. */
const MOST = 4096;
/** Metres that a light may drift before the map is drawn again. */
const DRIFT = 2;
const ROW = 4;

/** Which lights reach each square of ground, strongest first. */
export function lightMap() {
  const ids = new Uint16Array(SIDE * SIDE * SLOTS);
  const weights = new Float32Array(SIDE * SIDE * SLOTS);
  return {
    ids,
    clear: () => void (ids.fill(0), weights.fill(0)),
    /** Enter light number `id`. x and z are metres from the corner of the map. */
    add(id: number, x: number, z: number, reach: number, strength: number) {
      const low = (v: number) => Math.max(0, Math.floor((v - reach) / SQUARE)), high = (v: number) => Math.min(SIDE - 1, Math.floor((v + reach) / SQUARE));
      for (let j = low(z); j <= high(z); j++)
        for (let i = low(x); i <= high(x); i++) {
          // From the nearest point of the square, so that no light ends inside one.
          const dx = Math.max(i * SQUARE - x, 0, x - (i + 1) * SQUARE), dz = Math.max(j * SQUARE - z, 0, z - (j + 1) * SQUARE);
          const d = dx * dx + dz * dz;
          if (d >= reach * reach) continue;
          const weight = (strength * (1 - d / (reach * reach)) ** 2) / (d + 9);
          const from = (j * SIDE + i) * SLOTS;
          if (weight <= weights[from + SLOTS - 1]) continue;
          let at = SLOTS - 1;
          for (; at > 0 && weights[from + at - 1] < weight; at--) (weights[from + at] = weights[from + at - 1]), (ids[from + at] = ids[from + at - 1]);
          weights[from + at] = weight;
          ids[from + at] = id;
        }
    },
  };
}

// One picture holds it all, because the ground can spare no more: first the map, two lights to a number and eight to a
// pixel, then the table, four pixels to a light.
const WIDE = 256;
const PER = SLOTS / 8;
const START = SIDE * SIDE * PER;
const HIGH = Math.ceil((START + MOST * ROW) / WIDE);
const data = new Float32Array(WIDE * HIGH * 4);
const table = data.subarray(START * 4);
const book = new DataTexture(data, WIDE, HIGH, RGBAFormat, FloatType);
book.minFilter = book.magFilter = NearestFilter;
book.needsUpdate = true;
const map = lightMap();
const corner = uniform(new Vector2(1e6, 1e6)).setGroup(renderGroup);
const read = (at: Node<"int">) => textureLoad(book, ivec2(at.mod(WIDE) as never, at.div(WIDE) as never)) as unknown as Node<"vec4">;

/** x0 and z0 are where the map has it. */
type Row = { id: number; x: number; z: number; x0: number; z0: number; moves: boolean; reach: number; strength: number };
const lights = new Map<number, Row>();
const free = Array.from({ length: MOST - 1 }, (_, i) => MOST - 1 - i);
let stale = true, changed = true, highest = 0;

/** Add a light to the campus. It shines at night. Returns the means to move, recolour and remove it. */
export function addLight({ at, color = 0xffd9a8, strength, reach, aim, spread = 30, shine = 0 }: LightOptions): LocalLight {
  const id = free.pop();
  if (id === undefined) throw new Error("No room for another light");
  const row: Row = { id, x: at[0], z: at[2], x0: 0, z0: 0, moves: false, reach, strength };
  const tone = new Color();
  const o = id * ROW * 4;
  const place = (x: number, y: number, z: number, way?: readonly [number, number, number]) => {
    row.x = x;
    row.z = z;
    table.set([x, y, z, reach], o);
    if (way) {
      const long = Math.hypot(...way);
      table.set(way.map((v) => v / long), o + 8);
    }
    changed = true;
  };
  const set = (hex: number, power: number) => {
    tone.set(hex).multiplyScalar(power);
    table.set([tone.r, tone.g, tone.b], o + 4);
    changed = true;
    // Ranked by its first strength, so a beat does not redraw the map.
  };
  table[o + 7] = aim ? Math.cos((spread * Math.PI) / 180) : -2;
  table[o + 11] = aim ? Math.cos((spread * 0.55 * Math.PI) / 180) : -1.5;
  table[o + 12] = shine;
  place(...at, aim);
  set(color, strength);
  stale = true;
  lights.set(id, row);
  highest = Math.max(highest, id);
  return {
    move(x, y, z, way) {
      place(x, y, z, way);
      if (row.moves && Math.hypot(x - row.x0, z - row.z0) < DRIFT) return;
      row.moves = stale = true;
    },
    set,
    remove() {
      if (!lights.delete(id)) return;
      table.fill(0, o, o + ROW * 4);
      free.push(id);
      stale = true;
    },
  };
}

const row = (id: Node<"int">, k: number) => read(id.mul(ROW).add(START + k) as Node<"int">);

/** Light on a white card at `at` that faces `n`. `wrap` is above 0 for what light gets round, such as leaves. */
const lampLight = Fn(([at, n, wrap]: [V3, V3, F]) => {
  const sum = vec3(0).toVar();
  const spot = at.xz.sub(corner).div(SQUARE).floor().toVar();
  If(spot.x.greaterThanEqual(0).and(spot.y.greaterThanEqual(0)).and(spot.x.lessThan(SIDE)).and(spot.y.lessThan(SIDE)), () => {
    const first = int(spot.y).mul(SIDE).add(int(spot.x)).mul(PER).toVar() as Node<"int">;
    const eight = vec4(0).toVar();
    Loop({ start: int(0), end: int(SLOTS), type: "int", condition: "<" }, ({ i }: { i: Node<"int"> }) => {
      If(i.mod(8).equal(0), () => void eight.assign(read(first.add(i.div(8)) as Node<"int">) as never));
      const two = (eight as unknown as { element(i: Node<"int">): F }).element(i.mod(8).div(2) as Node<"int">);
      const id = int(i.mod(2).equal(0).select(two.mod(MOST), two.div(MOST).floor()).add(0.5)).toVar() as Node<"int">;
      If(id.equal(0), () => void Break());
      const place = row(id, 0).toVar();
      const way = place.xyz.sub(at).toVar();
      const far = dot(way, way).toVar();
      const edge = far.div(place.w.mul(place.w)).toVar();
      If(edge.lessThan(1), () => {
        const toward = way.div(far.sqrt().max(0.01)).toVar();
        const facing = dot(n, toward).add(wrap).div(wrap.add(1)).toVar();
        // Most of what a lamp could reach faces away from it. Each reading that is left out counts on a lawn full of blades.
        If(facing.greaterThan(0), () => {
          const tone = row(id, 1).toVar();
          const fade = edge.mul(edge).oneMinus();
          const share = facing.mul(fade).mul(fade).div(far.add(1.2)).toVar();
          If(tone.w.greaterThan(-1), () => {
            const aim = row(id, 2);
            share.mulAssign(smoothstep(tone.w, aim.w, dot(toward, aim.xyz).negate()));
          });
          sum.addAssign(tone.rgb.mul(share));
        });
      });
    });
  });
  return sum;
}) as unknown as (at: V3, n: V3, wrap: F) => V3;

class Lamps extends Light {
  static override readonly name = "Lamps";
}
class LampsNode extends AnalyticLightNode<Lamps> {
  setup(builder: NodeBuilder): undefined {
    const { material, context } = builder as unknown as { material: { envNode?: unknown; throughNode?: unknown }; context: { reflectedLight: { directDiffuse: V3 } } };
    // Rooms have lamps of their own, and nothing here stops at a wall.
    if (material.envNode) return undefined;
    const wrap = material.throughNode || isLeafy(material as never) ? 0.7 : 0.12;
    If(night.greaterThan(0), () => void context.reflectedLight.directDiffuse.addAssign(lampLight(positionWorld, normalWorld, float(wrap)).mul(diffuseContribution as unknown as V3)));
  }
}
(Lamps as unknown as { registerNode(node: unknown): void }).registerNode(LampsNode);

/** The bright spot of each lamp and the air that glows round it. One draw for all of them. */
function shines() {
  const card = new BufferGeometry().setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
  const geometry = new InstancedBufferGeometry();
  geometry.index = card.index;
  geometry.setAttribute("position", card.getAttribute("position"));
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor });
  const id = int(instanceIndex).add(1);
  const place = row(id, 0), tone = row(id, 1), aim = row(id, 2), size = row(id, 3).x;
  const toEye = cameraPosition.sub(place.xyz).toVar();
  const far = toEye.length().toVar();
  // A spotlight is bright only for those it shines at.
  const seen = tone.w.lessThan(-1).select(float(1), smoothstep(0, 0.9, dot(toEye.div(far), aim.xyz)));
  // Far away it keeps the size of a point on film. In front of its own post, or the post would cut it in half.
  const half = size.mul(0.5).add(far.mul(0.0016)).mul(size.greaterThan(0).select(float(1), float(0)));
  const middle = cameraViewMatrix.mul(vec4(place.xyz.add(toEye.div(far).mul(0.3)), 1));
  material.vertexNode = cameraProjectionMatrix.mul(vec4(middle.xy.add(positionGeometry.xy.mul(half)), middle.zw));
  const light = varying(tone.rgb.div(tone.r.max(tone.g).max(tone.b).max(1e-3)).mul(seen).mul(smoothstep(900, 300, far)));
  const spot = varying(positionGeometry.xy).length();
  const glow = smoothstep(1, 0, spot).toVar();
  material.colorNode = vec4(light.mul(glow.pow(3).mul(0.22).add(smoothstep(0.2, 0.08, spot).mul(1.6))), 0);
  const mesh = new Mesh(geometry, material);
  mesh.name = "lamp-shine";
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

/** Everything that draws the lights: add both to the scene, and call `update` each frame with the eye. */
export function createLamps() {
  const lamps = new Lamps();
  const shine = shines();
  return {
    lamps,
    shine,
    update({ x, z }: { x: number; z: number }) {
      shine.visible = night.value > 0;
      if (!shine.visible) return;
      (shine.geometry as InstancedBufferGeometry).instanceCount = highest;
      // The map moves on when the eye comes within a third of its rim.
      const half = (SIDE * SQUARE) / 2;
      const c = corner.value;
      if (Math.max(Math.abs(x - c.x - half), Math.abs(z - c.y - half)) > half / 3) {
        c.set(Math.round(x / SQUARE) * SQUARE - half, Math.round(z / SQUARE) * SQUARE - half);
        stale = true;
      }
      if (stale) {
        map.clear();
        for (const l of lights.values()) {
          map.add(l.id, l.x - c.x, l.z - c.y, l.reach + (l.moves ? DRIFT : 0), l.strength);
          l.x0 = l.x;
          l.z0 = l.z;
        };
        for (let i = 0; i < START * 4; i++) data[i] = map.ids[i * 2] + map.ids[i * 2 + 1] * MOST;
      }
      if (stale || changed) book.needsUpdate = true;
      stale = changed = false;
    },
  };
}
