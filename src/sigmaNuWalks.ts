// Pleasant Street runs east (+x) with the chapter house on the north (-z).
// The hedge break and memorial are located from the 2020 3DEP returns.
// The fork between the sidewalk and the two stair feet is estimated.
export const gate = -692.15, memorial = -692.27;
export const westDoor = { x: -700.5, y: 8.64, z: -115.09, wide: 0.98, head: 10.69 };
export const gateView = { x: -692.75, z: -96.28, yaw: -0.165, pitch: 0.32 };
export const pavingRise = 0.025;
export const sidewalk = -94.7, stairs = -104.35;
const fork = [
  // z, centre of the entrance, inner and outer distances from that centre
  [sidewalk, gate, 0, 1.02],
  [-96.25, gate, 0, 1.02],
  [-96.8, gate, 0, 1.38],
  [-97.45, -692.2, 0, 2.64],
  [-98.3, memorial, 0.78, 4.42],
  [-99.1, -692.34, 2.45, 5.57],
  [-100.05, -692.34, 3.88, 6.05],
  [-100.9, -692.34, 4.29, 6.11],
  [-102.85, -692.34, 4.29, 6.11],
  [stairs, -692.34, 3.98, 6.42],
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
