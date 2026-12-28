import { Group, LOD, PerspectiveCamera, Vector3, type Camera } from "three";
import { dice } from "./people/dice.ts";
import { evergreen, foliage, grow, solids, timbers, type Evergreen, type Season, type Spray, type Tree, type Wood } from "./sigmaNuTrees.ts";
import { fence, memorial, porch } from "./sigmaNuWalks.ts";
import type { Elevation, Props, Ring } from "./site.ts";
import { SHADE_LAYER } from "./surfaces/trees/forest.ts";

// What grows around the chapter house. Places, heights, crown widths and the undersides of the crowns come from the
// 2020 laser scan. Kinds come from the chapter's photographs of 2008 to 2015. Where the two disagree, the scan is newer.

/** The City's northern hackberry by the gate. The scan has it 6.7 m tall with its lowest leaves at 3.7 m. */
export const hackberry = { x: -692.1, z: -92.5 };
const trees: Tree[] = [
  { ...hackberry, kind: "hackberry", height: 6.8, crown: 2.2, base: 3.7 },
  // Silver maples just inside the hedge.
  { x: -718.9, z: -96.9, kind: "maple", height: 13.7, crown: 3.4, base: 4.5, lean: [0, 0.6] },
  { x: -712, z: -96.8, kind: "maple", height: 15.3, crown: 3.5, base: 4.8, lean: [0.2, 0.5] },
  { x: -703.1, z: -96.8, kind: "maple", height: 14.4, crown: 2.6, base: 4.4, lean: [0.3, 0.7] },
  { x: -695.7, z: -96.8, kind: "maple", height: 11.5, crown: 2.1, base: 4.4, lean: [0.3, 1.1] },
  { x: -687.6, z: -96.8, kind: "maple", height: 11.9, crown: 2.2, base: 4.5, lean: [0, 1.3] },
  // Young trees of 2014 in the front lawn. They replaced the aspens of 2005.
  { x: -700.1, z: -101.2, kind: "young", height: 6, crown: 1.4, base: 2.9, lean: [1.1, -0.4] },
  { x: -695.6, z: -101.9, kind: "young", height: 5.2, crown: 1.1, base: 2.8, lean: [0.2, -0.1] },
  { x: -688.9, z: -101.4, kind: "young", height: 6.6, crown: 1.35, base: 3.2, lean: [0.5, -0.5] },
  // Aspens in the bed behind the corner sign and in the bed along the court.
  { x: -682.2, z: -99.1, kind: "aspen", height: 8.2, crown: 2.1, base: 2.7, stems: 4, lean: [0.9, 0.5] },
  { x: -707.7, z: -109.45, kind: "aspen", height: 8.7, crown: 2.3, base: 2.6, stems: 5, lean: [0.6, -0.5], wall: [-109.75, 3.7] },
  { x: -716.2, z: -109.45, kind: "aspen", height: 12.8, crown: 2, base: 4.2, stems: 2, lean: [0.3, -1.4], wall: [-109.75, 3.7] },
  { x: -718.3, z: -109.45, kind: "aspen", height: 14.6, crown: 2.1, base: 4.2, stems: 2, lean: [0, -0.2], wall: [-109.75, 3.7] },
];
const evergreens: Evergreen[] = [
  ...[[-714.6, 3.1], [-713.8, 3.4], [-712.95, 3], [-711.8, 3.7], [-710.95, 3.9], [-710.1, 3.5]].map(([x, height]): Evergreen => ({ x, z: -109.45, height, radius: 0.54, shape: "column" })),
  { x: -706.95, z: -109.4, height: 0.75, radius: 0.55, shape: "mound" },
  { x: -709.1, z: -109.2, height: 0.4, radius: 0.45, shape: "mound" },
  { x: -680.4, z: -102.8, height: 3.3, radius: 0.85, shape: "cone" },
  { x: -681.8, z: -100.9, height: 2.7, radius: 0.8, shape: "cone" },
  { x: -679.8, z: -101.4, height: 2.5, radius: 0.7, shape: "cone" },
];

/** Raised beds edged with stained timbers, as plan boxes with the height of their soil. */
export const westBed = { west: -719.42, east: -706.35, north: -109.98, south: -108.86, rise: 0.42 };
/** Eight-sided bed behind the sign on the corner. The scan shows its outline. */
export const cornerBed = { x: -680.6, z: -100.9, r: 2.9, rise: 0.3 };
/** The bed under the flags runs from its timbers back to the porch wall. Its soil falls that way, clear of the basement windows. */
export const frontBed = { north: -105.8, south: -103.23, half: 3.52 };
export const frontSoil = (ground: Elevation, z: number) =>
  ground(memorial, -104.5) + 0.05 + 0.24 * Math.min(1, Math.max(0, (z - frontBed.north) / (frontBed.south - frontBed.north)));
export const inCornerBed = (x: number, z: number, grown = 0) => {
  const a = Math.abs(x - cornerBed.x), b = Math.abs(z - cornerBed.z), r = cornerBed.r + grown;
  return a < r && b < r && a + b < r * Math.SQRT2;
};
const corner = (r: number): Ring => Array.from({ length: 8 }, (_, i) => {
  const t = (i + 0.5) * Math.PI / 4, reach = r / Math.cos(Math.PI / 8);
  return { x: cornerBed.x + reach * Math.cos(t), z: cornerBed.z + reach * Math.sin(t) };
});
const post = (x: number, z: number, r: number): Ring => [{ x: x - r, z: z - r }, { x: x + r, z: z - r }, { x: x + r, z: z + r }, { x: x - r, z: z + r }];
const inBed = (x: number, z: number) => z < -108.8 || inCornerBed(x, z);
/** What stops a walker: the corner bed and every trunk outside a bed. */
export const plantedEdges: Ring[] = [corner(cornerBed.r + 0.1), ...trees.filter(({ x, z }) => !inBed(x, z)).map(({ x, z, height }) => post(x, z, 0.09 + height * 0.009))];

const lichen = [0xa39a86, 0x8f8876, 0xb4aa92, 0x8a8069, 0xa89a80], warm = [0xb08a67, 0xa47c5c, 0xbd9c78, 0x99775b];

/** A shadow pass must not undo the player's choice of detail. */
class PlayerDetail extends LOD {
  override update(camera: Camera) {
    if (camera instanceof PerspectiveCamera) super.update(camera);
  }
}
/** Two levels about a point. Shadows come from the light one, as in the campus forest. */
function levels(near: Layer, far: Layer, x: number, z: number, away: number) {
  const detail = new PlayerDetail(), full = near.group(), shade = far.group();
  for (const mesh of full.children) mesh.castShadow = false;
  for (const mesh of shade.children) mesh.layers.set(SHADE_LAYER);
  full.add(shade);
  detail.position.set(x, 10, z);
  for (const [level, from] of [[full, 0], [far.group(), away], [new Group(), 700]] as const) {
    level.position.copy(detail.position).negate();
    detail.addLevel(level, from, 0.05);
  }
  return detail;
}

/** The leaf draws of one level, its bark and its painted solids. */
function layer(seed: number) {
  const maple = foliage(seed), light = foliage(seed + 1), pine = foliage(seed + 2), blue = foliage(seed + 3), timber = timbers(), solid = solids();
  return { maple, light, pine, blue, timber, solid, group: () => new Group().add(...[
    maple.mesh("maple", "Maple and creeper leaves"), light.mesh("ash", "Hackberry, juniper and privet leaves"),
    pine.mesh("pine", "Aspen and dwarf spruce leaves"), blue.mesh("spruce", "Blue spruce and aspen leaves"), timber.mesh("Trunks and limbs"), solid.mesh("Pale bark, blades and stones"),
  ].filter(mesh => mesh.geometry.getAttribute("position").count)) };
}
type Layer = ReturnType<typeof layer>;
type Leaf = "maple" | "light" | "pine" | "blue";

export function plant(ground: Elevation) {
  const near = layer(1043), far = layer(1902);
  let count = 0;
  // Far away one spray in nine stands for its neighbors.
  const leaf = (kind: Leaf) => (spray: Spray, season: Season) => {
    near[kind].put(spray, season);
    if (count++ % 9 === 0) far[kind].put({ ...spray, size: spray.size * 2.3 }, season);
  };
  // Aspen leaves are silvery beneath, so one spray in four is drawn in a bluer green.
  const green = leaf("pine"), grey = leaf("blue");
  let turn = 0;
  const silver = (spray: Spray, [turned, warm, light]: Season) => turn++ % 4 < 1 ? grey(spray, [turned, warm + 0.5, light]) : green(spray, [turned, warm, light]);
  const wood: Wood = (path, radii, limb, paint) => {
    // Twigs thinner than a pencil are lost among the leaves.
    if (limb === 2 && radii[0] < 0.011) return;
    const sides = limb === 0 ? (radii[0] > 0.1 ? 9 : 6) : radii[0] > 0.035 ? 5 : 3;
    if (paint) near.solid.stem(path, radii, sides, paint);
    else near.timber.stem(path, radii, sides, limb ? [0.2, 0.6] : [0, 0.4]);
    if (limb) return;
    const some = path.map((_, i) => i).filter(i => i % 6 === 0 || i === path.length - 1);
    const [line, girth] = [some.map(i => path[i]), some.map(i => radii[i])];
    if (paint) far.solid.stem(line, girth, 3, () => paint(0, 0));
    else far.timber.stem(line, girth, 4, [0, 0.4]);
  };
  const core = (path: Vector3[], radii: number[], hex: number) => { for (const { solid } of [near, far]) solid.stem(path, radii, solid === near.solid ? 6 : 4, () => hex); };
  const soil = (x: number, z: number) => z < -108.8 ? ground(x, z) + westBed.rise : inCornerBed(x, z) ? ground(cornerBed.x, cornerBed.z) + cornerBed.rise : ground(x, z);
  trees.forEach((tree, i) => grow(tree, soil(tree.x, tree.z), 21 + i, tree.kind === "aspen" ? silver : leaf(tree.kind === "hackberry" ? "light" : "maple"), wood));
  evergreens.forEach((bush, i) => evergreen(bush, soil(bush.x, bush.z) - 0.03, 60 + i, leaf(({ column: "light", cone: "pine", mound: "blue" } as const)[bush.shape]), core));

  const roll = dice(517), both = [near.solid, far.solid];
  const rock = (x: number, y: number, z: number, size: readonly [number, number, number], hexes: readonly number[], detail = 1) => {
    const seed = Math.floor(roll() * 1e6);
    if (size[0] < 0.5) return near.solid.rock(x, y, z, size, hexes, seed, detail);
    for (const [i, solid] of both.entries()) solid.rock(x, y, z, size, hexes, seed, i ? 0 : detail);
  };
  const clump = (x: number, y: number, z: number, blades: number, length: number, hexes: readonly number[]) => {
    for (let i = 0; i < blades; i++) near.solid.blade(new Vector3(x + (roll() - 0.5) * 0.16, y, z + (roll() - 0.5) * 0.16), roll() * 2 * Math.PI, length * (0.65 + roll() * 0.5), 0.02 + roll() * 0.012, 0.35 + roll() * 0.5, hexes[Math.floor(roll() * hexes.length)]);
  };
  // Loose stones round the young lawn trees, as they were set in 2014.
  for (const tree of trees) if (tree.kind === "young") for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + roll() * 0.3, r = 0.42 + roll() * 0.07, x = tree.x + r * Math.cos(a), z = tree.z + r * Math.sin(a), size = 0.2 + roll() * 0.13;
    rock(x, ground(x, z) + 0.03, z, [size, size * 0.75, size * 0.85], warm);
  }

  // The bed under the flags: two weathered boulders, the pale dedication stone, flat stones and daylilies.
  const top = (z: number) => frontSoil(ground, z) - 0.02;
  rock(memorial - 1.75, top(-104.75) + 0.2, -104.75, [1.12, 0.92, 0.8], lichen, 2);
  rock(memorial + 1.95, top(-104.85) + 0.17, -104.85, [1.35, 0.6, 0.85], lichen, 2);
  rock(memorial - 1.1, top(-104.2) + 0.06, -104.2, [0.52, 0.27, 0.36], warm);
  for (const x of [-0.45, -0.1, 0.35, 0.66]) rock(memorial + x, top(-104.4) + 0.02, -104.4 - roll() * 0.2, [0.34, 0.2, 0.26], warm);
  const lily = [0x56752f, 0x6d8b3a, 0x4a6829, 0x7f9443], sun = 0xe2a92c;
  for (const [x, z] of [[-3.05, -103.9], [-2.1, -103.75], [-0.8, -103.85], [0.95, -103.8], [2.3, -103.8], [3.1, -103.95], [-3.1, -105.2], [3.15, -105.1]]) {
    clump(memorial + x, top(z), z, 34, 0.46, lily);
    if (x > 2) for (let i = 0; i < 2; i++) near.solid.rock(memorial + x + roll() * 0.24 - 0.1, top(z) + 0.4 + roll() * 0.08, z + roll() * 0.15, [0.075, 0.05, 0.075], [sun], 7 + i, 0);
  }
  // Striped grass and stones at the foot of the junipers and the aspens.
  for (const x of [-709.6, -709.2, -708.75, -715.4]) clump(x, soil(x, -109.1), -109.12, 40, 0.5, [0x8f9f45, 0xa9b25a, 0x748a3a, 0xb9bb6c]);
  rock(-707.35, soil(-707.3, -109) + 0.2, -109.05, [0.26, 0.66, 0.2], warm);
  // A sandstone slab stands on end behind the sign, among low shrubs.
  const slab = soil(cornerBed.x, cornerBed.z);
  for (const [i, solid] of both.entries()) solid.rock(-682.4, slab + 0.95, -102.2, [0.95, 2.7, 0.42], [0x9c7a64, 0x927059, 0xa88870], 88, i ? 1 : 3, 0.72);
  for (const [x, z] of [[-678.6, -100.5], [-680.9, -98.7], [-682.9, -100.1]]) clump(x, slab, z, 34, 0.5, lily);
  const bush = (x: number, y: number, z: number, r: number, h: number, sprays: number, season: Season) => {
    for (let i = 0; i < sprays; i++) {
      const a = roll() * 2 * Math.PI, t = Math.acos(roll()), out = new Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
      const at = new Vector3(x, y, z).add(out.clone().multiply(new Vector3(r, h, r)).multiplyScalar(0.45 + 0.5 * roll()));
      leaf("light")({ at, along: out.clone().add(new Vector3(roll() - 0.5, roll() * 0.8, roll() - 0.5)), out, size: 0.26 + roll() * 0.1, cell: 12 + Math.floor(roll() * 2), open: 0.4 + 0.6 * roll(), sway: 0.3 }, season);
    }
  };
  bush(-678.3, slab - 0.05, -101.3, 0.6, 0.85, 110, [0.03, 0.15, 1.15]);
  for (let i = 0; i < 26; i++) near.solid.rock(-678.3 + (roll() - 0.5) * 1.1, slab + 0.62 + roll() * 0.3, -101.3 + (roll() - 0.5) * 1.1, [0.06, 0.03, 0.06], [sun, 0xd9b53a], 30 + i, 0);
  bush(-678.9, slab - 0.05, -102.5, 0.55, 0.7, 80, [0.1, 0, 1]);
  bush(-681.7, slab - 0.05, -98.75, 0.6, 0.95, 95, [0.03, 0, 0.95]);
  // The rose behind the middle flagstaff.
  bush(memorial - 0.1, top(-105.1), -105.1, 0.52, 0.95, 90, [0.12, 0.2, 1.1]);

  creeper(leaf("maple"), roll);
  const [west, ...yard] = fence;
  for (const line of yard) hedge(ground, line, near, far, roll);
  // The fence goes on past the annexes, too far from the yard to share its levels.
  const side = layer(1021), distant = layer(1015);
  hedge(ground, west, side, distant, roll);
  return new Group().add(levels(near, far, memorial, -101, 58), levels(side, distant, (west[0] + west[2]) / 2, -95, 48));
}

/** Virginia creeper on the stone parapet, up the inner piers, along the beam and over the stair walls. Late September has turned some of it. */
function creeper(leaf: (spray: Spray, season: Season) => void, roll: () => number) {
  const wall = porch.front - 0.03, foot = 9.25;
  /** The two groups of basement windows. */
  const glass = (x: number, y: number) => y < 10.08 && Math.min(Math.abs(x + 694.2), Math.abs(x + 690.95)) < 1.1;
  const cover = (x0: number, x1: number, high: number, low: number, z: number, thick: number, keep: (x: number, y: number) => number) => {
    for (let i = 0; i < (x1 - x0) * (high - low) * 62; i++) {
      const x = x0 + roll() * (x1 - x0), y = low + roll() * (high - low);
      if (roll() > keep(x, y)) continue;
      const out = new Vector3((roll() - 0.5) * 0.5, 0.12, 1).normalize();
      leaf({ at: new Vector3(x, y + 0.1, z + roll() * thick), along: new Vector3(roll() - 0.5, -0.55 - roll() * 0.5, 0.25), out, size: 0.2 + roll() * 0.13, cell: 4 + Math.floor(roll() * 2), open: 0.45 + roll() * 0.55, sway: 0.12 },
        [0.12 + 0.55 * Math.max(0, Math.sin(x * 1.7 + 0.6)) * roll(), 0.06, 0.86]);
    }
  };
  // It hangs in uneven swags and stops short of the windows.
  const hem = (x: number) => 10.24 + 0.14 * Math.sin(x * 2.3) + 0.1 * Math.sin(x * 5.1 + 1);
  cover(porch.center - 3.9, porch.center + 3.9, 10.8, foot, wall, 0.12, (x, y) => glass(x, y - 0.12) ? 0 : y > hem(x) ? 0.95 : 0.5);
  // A fringe along the beam hangs lower beside the piers and leaves the house number clear.
  const fringe = (x: number) => 12.78 - 0.1 * Math.sin(x * 3.1) - 0.08 * Math.sin(x * 7.3) - 0.35 * Math.max(0, Math.abs(x - porch.center) - 3) ** 2;
  cover(porch.center - 4.3, porch.center + 4.2, 13.2, 12.2, porch.front, 0.12, (x, y) => Math.abs(x + 692.25) < 0.5 && y < 13.24 ? 0 : y > fringe(x) ? 0.8 : 0);
  for (const side of [-1, 1]) {
    const x = porch.center + side * porch.pier;
    cover(x - 0.42, x + 0.42, 11.12, foot, wall + 0.03, 0.14, (u, y) => side < 0 ? 0.95 : 0.72 - 0.3 * Math.sin(u * 6 + y * 3));
    cover(x - 0.35, x + 0.35, 12.75, 11.1, wall - 0.05, 0.13, (u, y) => side < 0 ? 0.9 : 0.75 - 0.3 * Math.sin(u * 5 + y * 2.4));
    // Over the end of the stair wall and down its face toward the bed.
    for (let i = 0; i < 110; i++) {
      const z = porch.front + roll() * (side < 0 ? 1.4 : 0.8), drop = roll() ** 1.5 * 0.8;
      leaf({ at: new Vector3(porch.center + side * (porch.side - porch.wall - 0.16 + roll() * 0.2 - drop * 0.12), porch.wallTop + 0.08 - drop, z), along: new Vector3(-side * 0.5, -0.5, roll() - 0.5), out: new Vector3(-side, 0.6, 0.3).normalize(), size: 0.2 + roll() * 0.12, cell: 4 + Math.floor(roll() * 2), open: 0.5 + roll() * 0.5, sway: 0.1 }, [0.15 + roll() * 0.25, 0.05, 0.88]);
    }
  }
}

/** Privet behind the rails: leafy to the knee, then open enough to see the lawn between bare stems. */
function hedge(ground: Elevation, [x0, z0, x1, z1]: typeof fence[number], near: Layer, far: Layer, roll: () => number) {
  const north = x0 === x1, a = north ? z1 : x0, b = north ? z0 - 0.9 : x1, length = b - a;
  const place = (s: number, across: number, y: number) => north ? new Vector3(x0 - 0.54 - across, y, s) : new Vector3(s, y, z0 - 0.55 - across);
  const foot = (s: number) => { const p = place(s, 0, 0); return ground(p.x, p.z); };
  const crest = (s: number) => 1.2 + 0.05 * Math.sin(s * 1.9) + 0.05 * Math.sin(s * 4.3 + 1);
  const steps = Math.round(length / 0.9), sprays = Math.round(length * 125);
  for (let i = 0; i < steps; i++) {
    const s = a + length * i / steps, t = a + length * (i + 1) / steps;
    // An uneven green heart keeps the lawn behind from shining through the top. It closes short of both ends.
    if (i && i < steps - 1) {
      const heart = (u: number, k: number) => k < 2 || k > steps - 2 ? 0.005 : 0.08 + 0.03 * Math.sin(u * 5.3);
      for (const { solid } of [near, far]) solid.stem([place(s, 0, foot(s) + 0.96), place(t, 0, foot(t) + 0.96)], [heart(s, i), heart(t, i + 1)], solid === near.solid ? 4 : 3, () => 0x33451f);
    }
    for (let k = 0; k < 3; k++) {
      const u = s + roll() * (t - s), across = (roll() - 0.5) * 0.34;
      near.solid.stem([place(u, across, foot(u) - 0.02), place(u + (roll() - 0.5) * 0.4, across, foot(u) + 0.8)], [0.012, 0.007], 3, () => 0x5a5140);
    }
  }
  for (let i = 0; i < sprays; i++) {
    const s = a + roll() * length, crown = i % 7 < 3, side = i % 2 ? 1 : -1, high = roll() ** 0.75;
    // Two leafy sides and a rounded top. Bays let the lawn show through toward the foot.
    if (!crown && high < 0.45 && Math.sin(s * 2.7) + Math.sin(s * 6.1 + 2) > 0.7) continue;
    const across = crown ? (roll() - 0.5) * 0.6 : side * (0.24 + 0.1 * roll() + 0.04 * Math.sin(s * 5));
    const top = crest(s) - 0.35 * across * across - 0.1, y = foot(s) + (crown ? top - roll() * 0.08 : 0.24 + (top - 0.3) * high);
    const out = place(0, crown ? across : side, crown ? 0.9 : 0.25 + 0.4 * high).sub(place(0, 0, 0)).normalize();
    const spray = { at: place(s, across, y), along: out.clone().multiplyScalar(0.8).add(new Vector3(1.3 * (roll() - 0.5), 0.2 + roll() * 0.7, 1.3 * (roll() - 0.5))), out, size: 0.24 + roll() * 0.13, cell: Math.floor(roll() * 4), open: crown ? 0.85 + 0.15 * roll() : 0.5 + 0.4 * high, sway: 0.15 };
    const season: Season = [0, (roll() - 0.5) * 0.3, 0.9 + 0.2 * roll()];
    near.light.put(spray, season);
    if (i % 8 === 0) far.light.put({ ...spray, size: spray.size * 2.2 }, season);
  }
}

/** Joins the scene with the first frame. The rides list every solid before that, and leaves are not something to land on. */
export function planting(ground: Elevation): Props {
  const group = new Group();
  group.name = "Sigma Nu planting";
  let planted = false;
  return {
    group, cull: "none", low: plantedEdges,
    animate() {
      if (planted) return;
      planted = true;
      group.add(plant(ground));
    },
  };
}
