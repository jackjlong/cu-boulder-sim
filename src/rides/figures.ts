import { Group, LatheGeometry, SphereGeometry, Vector2 } from "three";
import { createShapes, meshes, type XYZ } from "./shapes.ts";

// Plain seated people for the driver and passengers. They stand in for the
// campus characters. Origin: the floor below the hips, facing -Z.

const tops = [0x24282c, 0x5b2f36, 0x36506a, 0x6d6f5d, 0xa9803a, 0x2f5a4e, 0x8b8f94, 0x3c3550];
const trousers = [0x1f242b, 0x35465c, 0x5f5546, 0x2b2d31];
const skins = [0xc48a63, 0x7a4b34, 0xe0b08d, 0x9d6544, 0x5c3727];
const hairs = [0x2a1d17, 0x15120f, 0x6e4a2c, 0x8d6b42];

export function createFigures() {
  function create(who: number, doing: "rest" | "phone" | "wheel") {
    const s = createShapes();
    const top = doing === "wheel" ? 0x1d2125 : tops[who % tops.length],
      legs = trousers[(who * 3) % trousers.length],
      skin = skins[(who * 2 + 1) % skins.length],
      hair = hairs[(who * 5) % hairs.length];
    const ball = (tint: number, at: XYZ, size: XYZ) => s.add("plain", new SphereGeometry(1, 16, 12).scale(...size), tint, at);
    // Trunk, a turned shape flattened front to back and leaning on the seat
    const trunk = ([[0.0001, 0], [0.13, 0.005], [0.165, 0.06], [0.155, 0.18], [0.172, 0.32], [0.19, 0.41], [0.176, 0.475], [0.105, 0.525], [0.055, 0.54]] as const).map(([r, y]) => new Vector2(r, y));
    s.add("plain", new LatheGeometry(trunk, 20).scale(1.06, 1, 0.68), top, [0, 0.45, 0.03], [0.1, 0, 0]);
    s.bar("plain", skin, [0, 0.96, 0.075], [0, 1.07, 0.06], 0.052, 0.048, 12);
    ball(skin, [0, 1.15, 0.035], [0.074, 0.108, 0.09]);
    ball(skin, [0, 1.135, -0.055], [0.013, 0.018, 0.016]);
    ball(hair, [0, 1.185, 0.058], [0.082, 0.094, 0.093]);
    if (who % 3 === 1) ball(hair, [0, 1.08, 0.11], [0.07, 0.12, 0.045]);
    for (const x of [-1, 1]) {
      ball(skin, [x * 0.076, 1.145, 0.045], [0.011, 0.024, 0.016]);
      ball(0x1a1512, [x * 0.03, 1.165, -0.044], [0.009, 0.006, 0.006]);
    }
    for (const x of [-1, 1]) {
      s.pipe("plain", legs, [[x * 0.085, 0.52, 0.03], [x * 0.1, 0.525, -0.2], [x * 0.105, 0.505, -0.4]], 0.076, 10, 12, 0.5);
      ball(legs, [x * 0.105, 0.5, -0.41], [0.068, 0.07, 0.068]);
      s.bar("plain", legs, [x * 0.105, 0.49, -0.415], [x * 0.11, 0.1, -0.43], 0.06, 0.05, 12);
      s.box("plain", who % 2 ? 0xd9d6cc : 0x26282b, [x * 0.112, 0.048, -0.475], [0.092, 0.085, 0.26], 0.036);
      const shoulder: XYZ = [x * 0.178, 0.89, 0.07];
      const hand: XYZ =
        doing === "wheel" ? [x * 0.185, 0.79, -0.44] : doing === "phone" && x > 0 ? [0.05, 0.8, -0.25] : [x * 0.1, 0.615, -0.24];
      const elbow: XYZ = doing === "wheel" ? [x * 0.27, 0.72, -0.13] : [x * 0.25, 0.66, 0.02];
      ball(top, shoulder, [0.052, 0.054, 0.052]);
      s.bar("plain", top, shoulder, elbow, 0.052, 0.044, 10);
      ball(top, elbow, [0.045, 0.045, 0.045]);
      s.bar("plain", top, elbow, hand, 0.043, 0.031, 10);
      ball(skin, [hand[0], hand[1], hand[2] - 0.03], [0.034, 0.028, 0.05]);
    }
    if (doing === "phone") s.box("shell", 0x0c0d0f, [0.035, 0.835, -0.3], [0.07, 0.14, 0.009], 0.004, [-0.7, 0, 0]);
    const group = new Group();
    group.name = doing === "wheel" ? "bus-driver" : "bus-passenger";
    group.add(meshes(s.build(), { shadow: false }));
    return group;
  }
  return { create };
}
