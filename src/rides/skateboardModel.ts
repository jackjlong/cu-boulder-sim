import { Group } from "three";
import { createShapes, meshes, span, type XYZ } from "./shapes.ts";
import { skate, type SkateState } from "./skateboard.ts";

export function createSkateboardModel() {
  const deck = createShapes();
  const gold = 0xffbb39, teal = 0x08797c, maple = 0xe7b779, steel = 0xc9d1d5;
  const across = span(-1, 1, 0.1, [-0.97, 0.97]);
  const length = span(-0.418, 0.418, 0.012, [-0.31, -0.29, 0.275, 0.285, 0.292, 0.296, 0.3]);
  function sheet(u: number, z: number, depth: number): XYZ {
    const tip = Math.max(0, Math.abs(z) - 0.313) / 0.105;
    const x = u * 0.107 * Math.sqrt(Math.max(0, 1 - tip ** 2));
    const kick = Math.max(0, Math.abs(z) - 0.248);
    return [x, 0.006 * (x / 0.107) ** 2 + 1.65 * kick ** 2 - depth, z];
  }
  // A bare maple rim and two cut lines distinguish the tail at a glance.
  deck.skin(across, length, (u, z) => sheet(u, z, 0), (u, z) => {
    if (Math.abs(u) > 0.97) return ["shell", maple];
    if (z > 0.275 && z < 0.285) return ["plain", gold];
    if (z > 0.292 && z < 0.296) return ["plain", maple];
    return ["plain", z > 0.3 ? 0x203d42 : 0x242629];
  }, true);
  // Follow the concave with a sunset and layered ridgelines under the deck.
  deck.skin(across, length, (u, z) => sheet(u, z, 0.013), (u, z) => {
    const ridge = z + Math.max(0.105 - Math.abs(u + 0.32) * 0.14, 0.045 - Math.abs(u - 0.48) * 0.12);
    if (Math.abs(u) > 0.97 || Math.abs(z) > 0.34) return ["paint", gold];
    if (ridge < 0) return ["paint", Math.hypot(u * 0.107 - 0.03, z + 0.092) < 0.055 ? gold : 0x132d41];
    if (ridge < 0.015) return ["paint", 0xffefcf];
    if (ridge < 0.07) return ["paint", 0x46b4ae];
    if (ridge < 0.115) return ["paint", teal];
    return ["paint", ridge < 0.13 ? gold : 0x132d41];
  });
  for (const side of [-1, 1]) {
    deck.skin([0, 0.004, 0.007, 0.013], length, (d, z) => sheet(side, z, d),
      (d) => ["shell", d > 0.004 && d < 0.007 ? 0x983e26 : maple], side > 0);
    for (const x of [-0.021, 0.021])
      for (const z of [-0.027, 0.027]) {
        const at = side * skate.axle + z;
        deck.bar("metal", steel, [x, 0, at], [x, 0.0015, at], 0.0045);
        deck.bar("plain", 0x191b1e, [x, 0.0015, at], [x, 0.0017, at], 0.002, 0.002, 6);
      }
  }
  const group = new Group();
  group.rotation.order = "YXZ";
  const board = meshes(deck.build());
  board.rotation.order = "YXZ";
  group.add(board);

  const truck = createShapes(), tyre = createShapes();
  truck.box("metal", steel, [0, -0.019, 0], [0.059, 0.012, 0.075], 0.004);
  truck.bar("plain", 0xd65528, [0, -0.025, 0], [0, -0.05, 0], 0.016);
  truck.bar("metal", steel, [0, -0.026, 0.03], [0, -0.063, 0], 0.009, 0.018);
  truck.bar("metal", steel, [-0.101, -0.063, 0], [0.101, -0.063, 0], 0.009);
  tyre.wheel("shell", 0xffedc6, [[0.008,-0.016],[0.024,-0.016],[0.029,-0.011],[0.029,0.011],[0.024,0.016],[0.008,0.016]], [0,0,0], 24);
  for (const side of [-1, 1]) {
    tyre.bar("metal", steel, [side * 0.014, 0, 0], [side * 0.0165, 0, 0], 0.009);
    tyre.bar("metal", 0x50575c, [side * 0.0165, 0, 0], [side * 0.019, 0, 0], 0.005, 0.005, 6);
    tyre.ring("paint", teal, [side * 0.016, 0, 0], 0.017, 0.002, [0, Math.PI / 2, 0]);
    tyre.box("paint", gold, [side * 0.016, 0.017, 0], [0.003, 0.009, 0.005]);
  }
  const hardware = truck.build(), rubber = tyre.build();
  const trucks = [-1, 1].map((side) => {
    const axle = meshes(hardware);
    axle.position.z = side * skate.axle;
    board.add(axle);
    const wheels = [-1, 1].map((k) => {
      const wheel = meshes(rubber);
      wheel.position.set(k * 0.087, skate.wheel - skate.deck, 0);
      axle.add(wheel);
      return wheel;
    });
    return { side, axle, wheels };
  });
  function pose(s: SkateState) {
    // In a manual the board tips about its back wheels, which stay on the ground.
    const drop = skate.deck - skate.wheel;
    const lift = skate.axle * Math.sin(s.tilt) - drop * (1 - Math.cos(s.tilt));
    group.position.set(s.x, s.y + skate.deck + lift, s.z);
    group.rotation.set(s.pitch + s.pop + s.tilt, s.yaw, s.lean * 0.35 + s.wobble);
    // After a shove-it the tail leads, so steering, roll and flips turn the other way in the board's own frame.
    const way = s.facing;
    board.rotation.set(0, s.spin + (way < 0 ? Math.PI : 0), s.flip * way);
    for (const { side, axle, wheels } of trucks) {
      axle.rotation.set(0, -side * way * s.steer * 0.12, -way * group.rotation.z, "ZYX");
      for (const wheel of wheels) wheel.rotation.x = s.roll * way;
    }
  }
  return { group, pose };
}
