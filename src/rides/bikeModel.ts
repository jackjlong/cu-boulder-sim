import { Group } from "three";
import { bicycleSize } from "../people/postures.ts";
import { createShapes, meshes, type Parts, span, type XYZ } from "./shapes.ts";

// A town bike with a gold frame and no maker's mark, in the sizes of `bicycleSize`. The ground under the pedals is at
// zero and -Z is forward.

const { wheel: r, crank, axle, saddle, pedals, rear, front } = bicycleSize;
const gold = 0xc2a45c,
  matte = 0x1b1d1f,
  steel = 0xa9afb3,
  tan = 0x7a4a2a;
/** The steering column leans back by this much, about a point in the head tube. */
export const column = { rake: 0.31, y: 0.86, z: -0.349 } as const;
/** Where the hands hold on. */
export const bars = { y: 1.035, z: -0.43, half: 0.25 } as const;
/** The column at a height. */
const at = (y: number): XYZ => [0, y, column.z + (y - column.y) * Math.tan(column.rake)];

function wheel(back: boolean) {
  const s = createShapes();
  s.wheel("plain", 0x161718, [[r - 0.034, -0.013], [r - 0.024, -0.019], [r - 0.012, -0.018], [r - 0.003, -0.01], [r, 0], [r - 0.003, 0.01], [r - 0.012, 0.018], [r - 0.024, 0.019], [r - 0.034, 0.013]], [0, 0, 0], 56);
  s.wheel("metal", 0x2c2f32, [[r - 0.03, -0.013], [r - 0.052, -0.009], [r - 0.056, 0], [r - 0.052, 0.009], [r - 0.03, 0.013]], [0, 0, 0], 56);
  s.bar("metal", steel, [-0.052, 0, 0], [0.052, 0, 0], 0.012, 0.012, 14);
  for (const k of [-1, 1]) s.bar("metal", steel, [k * 0.026, 0, 0], [k * 0.032, 0, 0], 0.028, 0.028, 18);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2,
      b = a + (i % 4 < 2 ? 0.28 : -0.28),
      k = i % 2 ? 1 : -1;
    s.bar("metal", 0xb9bec2, [k * 0.029, Math.cos(b) * 0.026, Math.sin(b) * 0.026], [k * 0.002, Math.cos(a) * (r - 0.05), Math.sin(a) * (r - 0.05)], 0.0014, 0.0014, 4);
  }
  // Brake disc, and the sprockets at the back
  s.wheel("metal", steel, [[0.052, -0.041], [0.078, -0.041], [0.078, -0.039], [0.052, -0.039]], [0, 0, 0], 36);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    s.bar("metal", 0x2c2f32, [-0.04, 0, 0], [-0.04, Math.cos(a) * 0.056, Math.sin(a) * 0.056], 0.004, 0.004, 5);
  }
  if (back) for (let i = 0; i < 6; i++) s.bar("metal", 0x6d7276, [0.036 + i * 0.0035, 0, 0], [0.038 + i * 0.0035, 0, 0], 0.046 - i * 0.004, 0.046 - i * 0.004, 26);
  return s.build();
}

function body() {
  const s = createShapes();
  const low: XYZ = [0, axle, pedals],
    seat: XYZ = [0, 0.79, 0.187];
  s.bar("paint", gold, low, seat, 0.0165, 0.0165, 18);
  s.bar("paint", gold, [0, 0.772, 0.183], at(0.838), 0.0165, 0.0165, 18);
  s.bar("paint", gold, [0, axle + 0.012, pedals - 0.01], at(0.742), 0.0205, 0.0205, 18);
  s.bar("paint", gold, at(0.708), at(0.872), 0.0225, 0.0225, 20);
  for (const y of [0.708, 0.872]) s.bar("metal", matte, at(y - 0.006), at(y + 0.006), 0.0245, 0.0245, 20);
  s.bar("paint", gold, [-0.036, axle, pedals], [0.036, axle, pedals], 0.024, 0.024, 20);
  for (const k of [-1, 1]) {
    s.pipe("paint", gold, [[k * 0.024, axle + 0.004, pedals + 0.025], [k * 0.036, axle + 0.016, pedals + 0.13], [k * 0.058, r - 0.004, rear - 0.04], [k * 0.06, r, rear]], 0.0095, 14, 10);
    s.pipe("paint", gold, [[k * 0.013, 0.765, 0.197], [k * 0.034, 0.64, 0.3], [k * 0.058, r + 0.05, rear - 0.045], [k * 0.06, r, rear]], 0.0075, 14, 10);
    s.box("metal", matte, [k * 0.06, r, rear], [0.008, 0.036, 0.04], 0.004);
    s.bar("metal", steel, [k * 0.06, r, rear], [k * 0.07, r, rear], 0.0085, 0.007, 12);
  }
  // Disc brake at the back, post, clamp and a red lamp on the post
  s.box("shell", matte, [-0.048, r + 0.05, rear - 0.055], [0.022, 0.045, 0.03], 0.006, [0.7, 0, 0]);
  const post: XYZ = [0, saddle.y - 0.035, saddle.z + 0.012];
  s.bar("metal", matte, seat, post, 0.0135, 0.0135, 16);
  s.bar("metal", matte, [0, 0.776, 0.183], [0, 0.796, 0.188], 0.0205, 0.0205, 18);
  s.box("shell", matte, [0, 0.846, 0.222], [0.026, 0.036, 0.02], 0.006, [-0.15, 0, 0]);
  s.box("lamp", 0xe0271a, [0, 0.846, 0.2335], [0.018, 0.026, 0.004], 0.002, [-0.15, 0, 0]);
  // Saddle: narrow at the nose, wide and a little raised behind, on two rails
  const from = saddle.z - 0.135,
    long = 0.27;
  s.skin(span(0, Math.PI * 2, 0.32), span(0, 1, 0.05), (a, v) => {
    const end = Math.sqrt(Math.max(0.0004, 1 - Math.max((0.1 - v) / 0.1, (v - 0.88) / 0.12, 0) ** 2));
    const wide = Math.max(0, Math.min(1, (v - 0.3) / 0.5));
    const w = (0.021 + 0.052 * wide * wide * (3 - 2 * wide)) * end;
    const y = saddle.y + 0.012 + 0.012 * v * v - 0.006 * Math.sin(v * Math.PI);
    return [Math.cos(a) * w, y + Math.sin(a) * (Math.sin(a) > 0 ? 0.013 : 0.026) * end - 0.012 * Math.cos(a) ** 2, from + v * long];
  }, () => ["shell", tan]);
  for (const k of [-1, 1]) s.pipe("metal", steel, [[k * 0.008, saddle.y - 0.008, from + 0.05], [k * 0.021, saddle.y - 0.03, from + 0.1], [k * 0.021, saddle.y - 0.03, from + 0.17], [k * 0.03, saddle.y - 0.004, from + 0.225]], 0.0035, 12, 6);
  // Chain, on the right
  const ring = 0.083,
    cog = 0.037,
    x = 0.047;
  for (const k of [-1, 1]) s.bar("metal", 0x3c4043, [x, axle + k * ring, pedals], [x, r + k * cog, rear], 0.0038, 0.0038, 6);
  // Bottle in a cage on the down tube
  const on = (t: number, off: number): XYZ => [0, axle + 0.012 + t * (0.73 - axle) + off * 0.73, pedals - 0.01 + t * (at(0.742)[2] - pedals + 0.01) + off * 0.68];
  s.bar("shell", 0xe9e6dc, on(0.36, 0.062), on(0.62, 0.062), 0.035, 0.035, 22);
  s.bar("shell", 0xe9e6dc, on(0.62, 0.062), on(0.66, 0.062), 0.035, 0.024, 22);
  s.bar("shell", matte, on(0.66, 0.062), on(0.71, 0.062), 0.024, 0.02, 18);
  for (const t of [0.42, 0.56]) s.bar("metal", matte, on(t, 0.062), on(t + 0.012, 0.062), 0.037, 0.037, 22);
  s.bar("metal", matte, on(0.4, 0.024), on(0.6, 0.024), 0.006, 0.006, 8);
  return s.build();
}

function steering() {
  const s = createShapes();
  // Fork
  const crown = at(0.698);
  s.box("paint", gold, crown, [0.1, 0.026, 0.036], 0.011, [column.rake, 0, 0]);
  for (const k of [-1, 1]) {
    s.pipe("paint", gold, [[k * 0.044, 0.7, crown[2]], [k * 0.05, 0.56, crown[2] - 0.046], [k * 0.054, 0.42, front + 0.054], [k * 0.056, r, front]], 0.0105, 16, 12);
    s.bar("metal", steel, [k * 0.05, r, front], [k * 0.068, r, front], 0.0105, 0.007, 12);
  }
  s.box("shell", matte, [-0.05, r + 0.06, front + 0.06], [0.022, 0.045, 0.03], 0.006, [-0.6, 0, 0]);
  // Column, stem and bar
  s.bar("metal", matte, at(0.87), at(0.925), 0.0185, 0.0185, 18);
  const stem = at(0.912),
    mid: XYZ = [0, bars.y, bars.z - 0.012];
  s.bar("metal", matte, stem, mid, 0.0165, 0.015, 16);
  s.bar("metal", matte, [-0.024, mid[1], mid[2]], [0.024, mid[1], mid[2]], 0.0215, 0.0215, 18);
  s.pipe("metal", matte, [[-bars.half - 0.06, bars.y, bars.z + 0.02], [-0.16, bars.y, bars.z - 0.004], [-0.06, ...mid.slice(1)] as unknown as XYZ, [0.06, ...mid.slice(1)] as unknown as XYZ, [0.16, bars.y, bars.z - 0.004], [bars.half + 0.06, bars.y, bars.z + 0.02]], 0.0112, 40, 12);
  for (const k of [-1, 1]) {
    const a: XYZ = [k * (bars.half - 0.062), bars.y, bars.z + 0.001],
      b: XYZ = [k * (bars.half + 0.066), bars.y, bars.z + 0.0205];
    s.bar("shell", tan, a, b, 0.0162, 0.0162, 16);
    for (const end of [a, b]) s.bar("metal", matte, [end[0] - 0.004, end[1], end[2]], [end[0] + 0.004, end[1], end[2]], 0.0178, 0.0178, 16);
    s.box("shell", matte, [k * (bars.half - 0.085), bars.y - 0.006, bars.z - 0.02], [0.03, 0.022, 0.03], 0.006);
    s.pipe("metal", steel, [[k * (bars.half - 0.09), bars.y - 0.008, bars.z - 0.032], [k * (bars.half - 0.05), bars.y - 0.018, bars.z - 0.055], [k * (bars.half + 0.045), bars.y - 0.026, bars.z - 0.04]], 0.0048, 14, 8);
    // Cables run in one bend from the levers to the head tube
    s.pipe("plain", 0x101112, [[k * (bars.half - 0.1), bars.y - 0.008, bars.z - 0.03], [k * 0.09, bars.y - 0.02, bars.z - 0.085], [k * 0.03, bars.y - 0.12, bars.z - 0.05], [k * 0.02, 0.8, at(0.8)[2] - 0.022]], 0.0026, 18, 5, 0.5);
  }
  // Headlamp under the stem and a brass bell
  s.bar("shell", matte, [0, 0.965, bars.z - 0.02], [0, 0.965, bars.z - 0.062], 0.02, 0.024, 18);
  s.bar("lamp", 0xfff3d6, [0, 0.965, bars.z - 0.061], [0, 0.965, bars.z - 0.0635], 0.02, 0.02, 18);
  s.bar("metal", matte, [0, 0.965, bars.z - 0.03], [0, bars.y - 0.015, bars.z - 0.012], 0.006, 0.006, 8);
  s.bar("metal", 0xc79a3e, [0.055, bars.y + 0.012, bars.z - 0.01], [0.055, bars.y + 0.03, bars.z - 0.006], 0.019, 0.011, 18);
  return s.build();
}

function cranks() {
  const s = createShapes();
  s.ring("metal", 0x3a3e41, [0.047, 0, 0], 0.08, 0.0042, [0, Math.PI / 2, 0]);
  s.bar("metal", 0x3a3e41, [0.0455, 0, 0], [0.0485, 0, 0], 0.03, 0.03, 20);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    s.bar("metal", 0x3a3e41, [0.047, 0, 0], [0.047, Math.cos(a) * 0.079, Math.sin(a) * 0.079], 0.0065, 0.0045, 6);
  }
  s.bar("metal", steel, [-0.062, 0, 0], [0.062, 0, 0], 0.011, 0.011, 14);
  for (const k of [-1, 1]) {
    s.bar("metal", matte, [k * 0.062, 0, 0], [k * 0.066, -k * crank, 0], 0.0125, 0.009, 10);
    s.bar("metal", steel, [k * 0.062, -k * crank, 0], [k * 0.15, -k * crank, 0], 0.005, 0.005, 8);
  }
  return s.build();
}
function pedal() {
  const s = createShapes();
  s.box("plain", 0x202224, [0, -0.002, 0], [0.078, 0.018, 0.082], 0.005);
  for (const k of [-1, 1]) s.box("lamp", 0xd98a1f, [0, -0.002, k * 0.0412], [0.034, 0.008, 0.001], 0.0004);
  return s.build();
}

export interface BikeLook {
  /** Radians the wheels have rolled, one turn of the pedals from 0 to 1, and the turn of the bar to the left. */
  roll: number;
  phase: number;
  steer: number;
}
export function createBikeModel() {
  const parts = { body: body(), steering: steering(), ahead: wheel(false), behind: wheel(true), cranks: cranks(), pedal: pedal() };
  /** Spokes, cables and cranks are too thin for a shadow that anybody sees, and every shadow is one more draw. */
  const lean = (part: Parts) => {
    const group = meshes(part);
    for (const mesh of group.children) mesh.castShadow = mesh.name === "paint" || (mesh.name === "plain" && part !== parts.pedal && part !== parts.steering);
    return group;
  };
  /** One more bike. All of them share their shapes and materials. */
  function create() {
    const group = new Group();
    group.name = "bike";
    const behind = lean(parts.behind),
      ahead = lean(parts.ahead),
      turning = lean(parts.cranks),
      fork = new Group(),
      feet = [-1, 1].map(() => lean(parts.pedal));
    behind.position.set(0, r, rear);
    ahead.position.set(0, r, front);
    turning.position.set(0, axle, pedals);
    // Turn about the leaning column, not about the upright.
    const tilt = new Group(),
      inner = new Group();
    tilt.position.set(0, column.y, column.z);
    tilt.rotation.x = column.rake;
    const undo = new Group();
    undo.rotation.x = -column.rake;
    inner.position.set(0, -column.y, -column.z);
    inner.add(lean(parts.steering), ahead);
    fork.add(undo.add(inner));
    tilt.add(fork);
    group.add(lean(parts.body), behind, turning, ...feet, tilt);
    return {
      group,
      set({ roll, phase, steer }: BikeLook) {
        behind.rotation.x = ahead.rotation.x = -roll;
        fork.rotation.y = steer;
        const a = phase * Math.PI * 2;
        turning.rotation.x = -a;
        // The pedals stay under the soles.
        for (const [i, k] of [-1, 1].entries()) {
          const w = a + (k > 0 ? Math.PI : 0);
          feet[i].position.set(k * 0.108, axle + Math.cos(w) * crank, pedals - Math.sin(w) * crank);
          feet[i].rotation.x = soleTilt(w);
        }
      },
    };
  }
  return { create };
}
/** Toes up or down through a turn of the pedals. */
export const soleTilt = (w: number) => -0.16 - 0.14 * Math.sin(w);
export type BikeModel = ReturnType<ReturnType<typeof createBikeModel>["create"]>;
