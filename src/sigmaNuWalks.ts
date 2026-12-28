// Pleasant Street runs east (+x) with the chapter house on the north (-z).
// The hedge break and memorial are located from the 2020 3DEP returns.
// The fork between the sidewalk and the two stair feet is estimated.
export const gate = -692.15, memorial = -692.27;
export const westDoor = { x: -700.5, y: 8.64, z: -115.09, wide: 0.98, head: 10.69 };
export const gateView = { x: -692.75, z: -96.28, yaw: -0.165, pitch: 0.32 };
export const pavingRise = 0.025;
export const sidewalk = -94.7, stairs = -104.35;
/** Where the front of the house meets the garden, from the 2020 scan and the chapter's photographs. `side` is the middle of
 * each stair and `wall` the middle of a stair's own side walls, both measured out from `center`. */
export const porch = { center: -692.2, front: -105.76, side: 5.9, wall: 1.42, wallTop: 10, sill: 11, pier: 4.32 };
/** The rail fence as straight runs: past the annexes, along the west lawn, from the gate to the corner, and up 11th Street.
 * The scan and the 2008 photographs show one more way in, beside the west lawn. */
export const fence = [
  [-764.6, -95.08, -712.35, -95.08],
  [-710.7, -95.08, gate - 1.13, -95.08],
  [gate + 1.13, -95.08, -673.48, -95.08],
  [-673.48, -95.08, -673.48, -129.1],
] as const;
const fork = [
  // z, centre of the entrance, inner and outer distances from that centre
  [sidewalk, gate, 0, 1.02],
  [-96.25, gate, 0, 1.02],
  [-96.8, gate, 0, 1.38],
  [-97.45, -692.2, 0, 2.64],
  [-98.3, memorial, 0.78, 4.6],
  [-99.1, porch.center, 2.55, 5.9],
  [-100.05, porch.center, 4.05, 6.55],
  [-100.9, porch.center, 4.5, 6.85],
  [-102.85, porch.center, 4.6, 7.0],
  [stairs, porch.center, 4.25, 7.06],
];

export function walkEdges(z: number) {
  let i = 1;
  while (i < fork.length - 1 && z < fork[i][0]) i++;
  const [from, center, inner, outer] = fork[i - 1], [to, c, a, b] = fork[i];
  const t = (z - from) / (to - from);
  return { center: center + t * (c - center), inner: inner + t * (a - inner), outer: outer + t * (b - outer) };
}

export function onChapterWalk(x: number, z: number) {
  if (z > sidewalk || z < stairs || Math.abs(x - gate) > 7) return false;
  const { center, inner, outer } = walkEdges(z);
  const d = Math.abs(x - center);
  return d >= inner && d <= outer;
}

export function chapterPaving(x: number, z: number) {
  if (x < -700 || x > -685 || z > sidewalk || z < -106.7) return false;
  return onChapterWalk(x, z) || (Math.abs(x - memorial) < 3.62 && z < -103.1)
    || (Math.abs(x - memorial) < 1.55 && Math.abs(z + 100.78) < 0.94);
}
