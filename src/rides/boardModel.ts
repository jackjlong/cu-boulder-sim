import { Color, Group, MeshBasicMaterial } from "three";
import { createShapes, meshes, span, type XYZ } from "./shapes.ts";

// The hoverboard: a maple skateboard deck with grip tape, over two float pods. -Z is the nose.

const long = 0.58,
  wide = 0.128;
/** Height of the grip tape over the lowest part of the board. */
export const deckHeight = 0.135;

/** Half width along the board, and the kick of nose and tail. */
const outline = (t: number) => wide * Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(t) - 0.62) / 0.38) ** 2.4));
const kick = (t: number) => Math.max(0, (Math.abs(t) - 0.62) / 0.38) ** 1.5 * 0.055;

export function createBoardModel() {
  const s = createShapes();
  const ts = [...span(-1, -0.62, 0.035), ...span(-0.62, 0.62, 0.12).slice(1), ...span(0.62, 1, 0.035).slice(1)];
  const us = [-1, -0.86, -0.5, 0, 0.5, 0.86, 1];
  const top = (u: number, t: number, drop: number): XYZ => {
    // A shallow dish across the deck
    const dish = u * u * 0.007;
    return [u * outline(t), deckHeight + kick(t) + dish - drop, t * long];
  };
  s.skin(us, ts, (u, t) => top(u, t, 0), () => ["plain", 0x1b1c1e], true);
  s.skin(us, ts, (u, t) => top(u, t, 0.016), () => ["shell", 0xb98a4c]);
  // Seven plies show at the edge, one of them dyed gold
  const plies = [0xcfa468, 0xa9793f, 0xcfa468, 0xe0b23a, 0xcfa468, 0xa9793f];
  for (const side of [-1, 1])
    plies.forEach((tint, i) => {
      const a = (i * 0.016) / 6,
        b = ((i + 1) * 0.016) / 6;
      s.skin(ts, [0, 1], (t, v) => top(side, t, a + (b - a) * v), () => ["shell", tint], side < 0);
    });
  for (const z of [-0.33, 0.33]) {
    // Bolts
    for (const x of [-0.021, 0.021])
      for (const dz of [-0.027, 0.027]) s.box("metal", 0xb9bec2, [x, deckHeight + 0.0005, z + dz], [0.009, 0.003, 0.009], 0.001);
    // The pod: a base plate, a rounded housing and a cooling slot on each side
    s.box("metal", 0x4a4f54, [0, deckHeight - 0.024, z], [0.06, 0.016, 0.11], 0.004);
    s.box("shell", 0x202327, [0, deckHeight - 0.058, z], [0.215, 0.058, 0.17], 0.026);
    s.box("metal", 0xaeb4b8, [0, deckHeight - 0.047, z], [0.2175, 0.006, 0.12], 0.003);
    for (const side of [-1, 1]) for (const dz of [-0.03, 0, 0.03]) s.box("plain", 0x08090a, [side * 0.1075, deckHeight - 0.066, z + dz], [0.003, 0.018, 0.018], 0.001);
  }
  const body = meshes(s.build());

  const glow = createShapes();
  for (const z of [-0.33, 0.33]) {
    glow.ring("lamp", 0xffffff, [0, deckHeight - 0.088, z], 0.062, 0.007, [Math.PI / 2, 0, 0]);
    glow.box("lamp", 0xffffff, [0, deckHeight - 0.0855, z], [0.05, 0.004, 0.05], 0.002);
  }
  // A thin lamp along each edge
  for (const side of [-1, 1])
    glow.skin(span(-0.56, 0.56, 0.14), [0, 1], (t, v) => {
      const [x, y, z] = top(side, t, 0.0175 + v * 0.0045);
      return [x - side * 0.003, y, z];
    }, () => ["lamp", 0xffffff], side < 0);
  const lamp = new MeshBasicMaterial({ color: 0xffd27a });
  const lit = meshes(glow.build(), { shadow: false, materials: { lamp } });
  const group = new Group();
  group.name = "hoverboard";
  group.add(body, lit);
  const base = new Color(0xffd27a);
  return {
    group,
    /** Brighter as the pods work harder, 0 to 1. */
    setPower: (power: number) => lamp.color.copy(base).multiplyScalar(0.75 + power * 0.9),
  };
}
