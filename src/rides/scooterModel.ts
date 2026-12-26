import { Group, LatheGeometry, MeshBasicMaterial, Vector2 } from "three";
import { scooter } from "./scooter.ts";
import { createShapes, type Finish, meshes, span, type XYZ } from "./shapes.ts";

// A folding electric scooter in black and gold with no maker's mark. Sizes are
// those of the common rental kind: 1.13 m tall, 0.92 m between the wheels.
// The middle of the wheelbase is at zero and -Z is forward.

const half = scooter.wheelbase / 2,
  r = scooter.wheel;
/** Where the rider stands and holds on. */
export const footrest = 0.158,
  grips = { y: 1.085, z: -0.268, wide: 0.225 } as const;
const matte = 0x1b1d1f,
  gold = 0xc9a94f,
  grey = 0x3b3f43;
/** The steering column leans back by this much. */
const rake = 0.2;
const pivot: XYZ = [0, r + 0.02, -half + 0.012];

function tyre(s: ReturnType<typeof createShapes>, at: XYZ, motor: boolean) {
  s.wheel("plain", 0x141516, [
    [r - 0.034, -0.02], [r - 0.02, -0.026], [r - 0.006, -0.02], [r - 0.001, -0.01], [r, -0.004], [r - 0.003, -0.002], [r - 0.003, 0.002], [r, 0.004], [r - 0.001, 0.01], [r - 0.006, 0.02], [r - 0.02, 0.026], [r - 0.034, 0.02],
  ], at, 40);
  if (motor) {
    s.wheel("shell", 0x2a2d30, [[r - 0.03, -0.017], [0.075, -0.024], [0.03, -0.028], [0.0001, -0.03]].reverse() as [number, number][], at, 32);
    s.wheel("shell", 0x2a2d30, [[r - 0.03, 0.017], [0.075, 0.024], [0.03, 0.028], [0.0001, 0.03]] as [number, number][], at, 32);
    s.wheel("shell", 0x2a2d30, [[r - 0.03, -0.018], [r - 0.028, 0], [r - 0.03, 0.018]], at, 32);
    // Ribs and bolts on the motor cover
    for (const side of [-1, 1]) {
      s.ring("metal", 0x7b8186, [side * 0.0175, at[1], at[2]], r - 0.036, 0.0028, [0, Math.PI / 2, 0]);
      for (let i = 0; i < 9; i++) {
        const a = (i * Math.PI * 2) / 9,
          on = (q: number, x: number): XYZ => [side * x, at[1] + Math.cos(a) * q, at[2] + Math.sin(a) * q];
        s.bar("shell", 0x3a3e42, on(0.034, 0.0265), on(0.082, 0.0215), 0.0045, 0.0035, 6);
        if (i % 3 === 0) s.bar("metal", 0x9aa0a5, on(0.02, 0.026), on(0.02, 0.0315), 0.0035, 0.003, 8);
      }
    }
  } else {
    s.wheel("metal", 0x6d7276, [[r - 0.036, -0.018], [r - 0.03, 0], [r - 0.036, 0.018], [r - 0.044, 0.012], [r - 0.046, 0], [r - 0.044, -0.012], [r - 0.036, -0.018]], at, 32);
    s.wheel("shell", 0x2a2d30, [[0.0001, -0.024], [0.03, -0.024], [0.03, 0.024], [0.0001, 0.024]], at, 20);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      s.bar("shell", 0x2a2d30, [at[0], at[1] + Math.cos(a) * 0.024, at[2] + Math.sin(a) * 0.024], [at[0], at[1] + Math.cos(a + 0.35) * (r - 0.042), at[2] + Math.sin(a + 0.35) * (r - 0.042)], 0.007, 0.006, 6);
    }
    // Brake disc
    s.wheel("metal", 0xa9afb3, [[0.03, 0.03], [0.055, 0.03], [0.055, 0.032], [0.03, 0.032]], at, 28);
  }
}

/** A mudguard hugging part of a wheel. */
function guard(s: ReturnType<typeof createShapes>, z: number, y: number, from: number, to: number, finish: Finish, tint: number) {
  const R = r + 0.016;
  for (const [out, flip] of [
    [0.004, false],
    [0, true],
  ] as const)
    s.skin(span(from, to, 0.14), [-1, -0.8, 0, 0.8, 1], (a, u) => {
      const q = R + out - (Math.abs(u) > 0.9 ? 0.014 : 0);
      return [u * 0.036, y + Math.sin(a) * q, z + Math.cos(a) * q];
    }, () => [finish, tint], flip);
}

export function createScooterModel() {
  const frame = createShapes();
  // Deck: a flat box with rounded ends, ribbed grip and gold side rails
  const back = half - 0.13,
    front = -half + 0.17;
  const y = 0.118;
  const deckWide = (z: number) => {
    const e = Math.max(0, (z - (back - 0.07)) / 0.07, (front + 0.07 - z) / 0.07);
    return 0.074 * Math.sqrt(Math.max(0.12, 1 - e * e * 0.88));
  };
  const zs = [...span(front, front + 0.07, 0.014), ...span(front + 0.07, back - 0.07, 0.06).slice(1), ...span(back - 0.07, back, 0.014).slice(1)];
  const lid = (h: number, inset: number, tint: number, finish: Finish, flip: boolean) =>
    frame.skin([-1, 0, 1], zs, (u, z) => [u * (deckWide(z) - inset), h, z], () => [finish, tint], flip);
  lid(y + 0.036, 0, matte, "shell", true);
  lid(y - 0.03, 0.006, 0x101112, "plain", false);
  for (const side of [-1, 1])
    frame.skin(zs, [0, 0.35, 0.5, 1], (z, v) => [side * (deckWide(z) - (v < 0.2 ? 0.006 : 0)), y - 0.03 + v * 0.066, z], (_z, v) => ["shell", v > 0.35 && v < 0.5 ? gold : matte], side > 0);
  frame.skin([-1, 1], span(front + 0.05, back - 0.04, 0.3), (u, z) => [u * 0.058, y + 0.039, z], () => ["plain", 0x34383b], true);
  for (let i = 0; i < 11; i++) frame.box("plain", 0x26292c, [-0.05 + i * 0.01, y + 0.0395, (front + back) / 2], [0.0045, 0.003, back - front - 0.13], 0.001);
  // Rear stays, motor wheel, guard and lamp
  for (const side of [-1, 1]) {
    frame.bar("shell", matte, [side * 0.048, y - 0.005, back - 0.03], [side * 0.043, r, half], 0.014, 0.012);
    frame.box("shell", gold, [side * 0.052, r, half], [0.008, 0.034, 0.05], 0.004);
  }
  tyre(frame, [0, r, half], true);
  guard(frame, half, r, 0.35, 2.5, "shell", matte);
  frame.box("shell", matte, [0, r + 0.09, half + 0.115], [0.05, 0.04, 0.03], 0.01, [0.4, 0, 0]);
  // Neck from the deck up to the column
  const neckTop: XYZ = [0, 0.335, -half + 0.075];
  frame.pipe("shell", matte, [[0, y + 0.006, front + 0.06], [0, y + 0.03, front + 0.01], [0, 0.24, -half + 0.11], neckTop], 0.031, 14, 12, 0.4);
  frame.box("shell", gold, [0, 0.262, -half + 0.104], [0.066, 0.02, 0.066], 0.006, [-0.6, 0, 0]);
  // Kickstand, folded out by hand when parked
  const parts = frame.build();

  const standShape = createShapes();
  standShape.box("shell", matte, [0.005, -0.012, 0], [0.034, 0.024, 0.04], 0.005);
  standShape.bar("metal", 0x6f757a, [0, 0, 0], [-0.055, -0.115, 0.022], 0.007, 0.007, 8);
  standShape.box("plain", 0x111213, [-0.057, -0.118, 0.022], [0.024, 0.008, 0.02], 0.003);
  const standParts = standShape.build();

  // Everything that turns with the bars. Built upright, then leaned back.
  const s = createShapes();
  const lean = (h: number, z = 0): XYZ => [0, pivot[1] + Math.cos(rake) * h - Math.sin(rake) * z, pivot[2] + Math.sin(rake) * h + Math.cos(rake) * z];
  const add = (p: XYZ, dx: number): XYZ => [p[0] + dx, p[1], p[2]];
  tyre(s, [0, r, -half], false);
  for (const side of [-1, 1]) {
    s.bar("shell", matte, [side * 0.043, r, -half], add(lean(0.135), side * 0.036), 0.013, 0.015);
    s.box("shell", gold, [side * 0.052, r, -half], [0.008, 0.03, 0.036], 0.004);
  }
  s.box("shell", matte, lean(0.146), [0.1, 0.036, 0.062], 0.014, [rake, 0, 0]);
  guard(s, -half, r, 0.95, 2.75, "shell", matte);
  s.bar("shell", matte, lean(0.14), lean(0.27), 0.029, 0.026, 16);
  s.bar("metal", 0x8b9196, lean(0.262), lean(0.285), 0.032, 0.032, 16);
  s.bar("shell", matte, lean(0.28), lean(0.965), 0.0215, 0.0215, 16);
  // Battery sleeve and folding latch
  s.bar("shell", gold, lean(0.56), lean(0.8), 0.029, 0.029, 18);
  s.bar("shell", grey, lean(0.8), lean(0.81), 0.0295, 0.024, 18);
  s.bar("shell", grey, lean(0.55), lean(0.56), 0.024, 0.0295, 18);
  s.box("shell", grey, lean(0.33, 0.03), [0.02, 0.07, 0.016], 0.005, [rake, 0, 0]);
  // Headlamp housing, bars, grips, levers, bell and the little screen
  const top = lean(0.975);
  s.box("shell", matte, lean(0.955, -0.02), [0.05, 0.045, 0.09], 0.014, [rake, 0, 0]);
  s.bar("shell", matte, add(top, -0.13), add(top, 0.13), 0.0165, 0.0165, 14);
  for (const side of [-1, 1]) {
    const mid = add(top, side * 0.13),
      end = [side * 0.235, top[1] - 0.004, top[2] + 0.014] as const;
    s.bar("plain", grey, mid, end, 0.0185, 0.0185, 14);
    for (let i = 0; i < 6; i++) {
      const t = 0.12 + i * 0.15;
      s.ring("plain", 0x2b2e31, [mid[0] + (end[0] - mid[0]) * t, mid[1] + (end[1] - mid[1]) * t, mid[2] + (end[2] - mid[2]) * t], 0.0178, 0.0022, [0, Math.PI / 2, 0]);
    }
    s.bar("plain", 0x111213, [side * 0.233, end[1], end[2]], [side * 0.239, end[1], end[2]], 0.02, 0.0185, 16);
    s.bar("shell", matte, add(top, side * 0.106), add(top, side * 0.13), 0.0215, 0.0215, 18);
  }
  s.pipe("metal", 0x6f757a, [[-0.112, top[1] - 0.012, top[2] - 0.018], [-0.128, top[1] - 0.02, top[2] - 0.044], [-0.17, top[1] - 0.026, top[2] - 0.056], [-0.212, top[1] - 0.034, top[2] - 0.052], [-0.222, top[1] - 0.034, top[2] - 0.06]], 0.005, 16, 8);
  s.box("shell", matte, [-0.116, top[1] - 0.014, top[2] - 0.02], [0.026, 0.02, 0.028], 0.006);
  s.box("shell", 0x992a20, [0.112, top[1] - 0.006, top[2] + 0.026], [0.018, 0.011, 0.02], 0.005, [0.5, 0, 0]);
  // The bell sits on top of the bar, left of the screen
  const dome = [[0.0175, 0], [0.0175, 0.003], [0.0155, 0.011], [0.009, 0.0165], [0.0001, 0.018]].map(([a, b]) => new Vector2(a, b));
  s.add("metal", new LatheGeometry(dome, 20), 0x2b2e31, [-0.075, top[1] + 0.018, top[2]], [0.15, 0, 0]);
  const bell = s.build();
  // Cables loop from the bars into the column
  const c = createShapes();
  c.pipe("plain", 0x101112, [[-0.105, top[1] - 0.012, top[2] - 0.02], [-0.07, top[1] - 0.075, top[2] - 0.055], [-0.02, top[1] - 0.12, top[2] - 0.05], lean(0.8, -0.03)], 0.0032, 14, 6, 0.5);
  c.pipe("plain", 0xb0392c, [[0.1, top[1] - 0.012, top[2] - 0.02], [0.06, top[1] - 0.07, top[2] - 0.06], [0.015, top[1] - 0.125, top[2] - 0.05], lean(0.79, -0.03)], 0.0032, 14, 6, 0.5);
  c.box("shell", 0x0b0c0d, lean(0.989, 0.016), [0.04, 0.006, 0.075], 0.0025, [rake + 0.5, 0, 0]);
  const cables = c.build();
  const lampParts = createShapes();
  const eye = lean(0.945, -0.068);
  lampParts.box("lamp", 0xfff3d6, eye, [0.03, 0.024, 0.006], 0.003, [rake, 0, 0]);
  lampParts.box("lamp", 0xe7efe9, lean(0.993, 0.02), [0.016, 0.001, 0.02], 0.0004, [rake + 0.5, 0, 0]);
  const lamps = lampParts.build();
  const tailLamp = createShapes();
  tailLamp.box("lamp", 0xffffff, [0, r + 0.09, half + 0.133], [0.036, 0.022, 0.006], 0.003, [0.4, 0, 0]);
  const tailParts = tailLamp.build();

  /** A scooter on its stand or under a rider. All of them share one set of parts. */
  function create() {
    const group = new Group();
    group.name = "scooter";
    const steering = new Group();
    // Turn about the leaning column, not about the upright.
    const axis = new Group();
    axis.position.set(...pivot);
    axis.rotation.x = rake;
    const undo = new Group();
    undo.rotation.x = -rake;
    const inner = new Group();
    inner.position.set(-pivot[0], -pivot[1], -pivot[2]);
    inner.add(meshes(bell), meshes(cables, { shadow: false }), meshes(lamps, { shadow: false }));
    undo.add(inner);
    steering.add(undo);
    axis.add(steering);
    const tail = new MeshBasicMaterial({ color: 0x6a120c });
    const stand = new Group();
    stand.position.set(-0.05, y - 0.012, 0.06);
    stand.add(meshes(standParts));
    group.add(meshes(parts), axis, meshes(tailParts, { shadow: false, materials: { lamp: tail } }), stand);
    return {
      group,
      setSteer: (angle: number) => (steering.rotation.y = angle),
      setBrake: (on: boolean) => tail.color.setHex(on ? 0xff2f1c : 0x6a120c),
      setParked(parked: boolean) {
        stand.rotation.x = parked ? 0 : -1.42;
      },
    };
  }
  return { create };
}
export type ScooterModel = ReturnType<ReturnType<typeof createScooterModel>["create"]>;
