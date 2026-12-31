// Local east/south coordinates derived from © OpenStreetMap contributors,
// ways 46197729 and 46198142. Deck width, profiles and water datum estimated.
export const lakeOutline: number[][] = [
  [-262.89, -115.89],
  [-262.49, -116.95],
  [-258.32, -127.98],
  [-251.41, -137.78],
  [-318.4, -148.31],
  [-325.14, -148.79],
  [-331.12, -148.44],
  [-336.84, -147.14],
  [-339.39, -142.35],
  [-339.39, -137.78],
  [-323.82, -134.14],
  [-320.45, -129.97],
  [-312.27, -126.26],
  [-306.37, -116.99],
  [-303.91, -113.01],
  [-301.37, -105.39],
  [-299.08, -95.36],
  [-291.29, -84.41],
  [-285.99, -81.51],
  [-282.13, -86.68],
  [-284.65, -94.45],
  [-283.98, -102.81],
  [-283.87, -104.05],
  [-281.7, -105.63],
  [-277.32, -108.81],
  [-274.67, -110.7],
  [-269.31, -114.52],
  [-264.6, -115.52],
];
// Photographs from the north walk show a straight stone wall there, from the northeast corner to the iris bed.
export const damLine = lakeOutline.slice(3, 6);
/** Top of its flat coping. The turf behind lies between 0.1 and 0.25, so the slabs stand just proud of it. */
export const copingTop = 0.21;
export const bridgeEnds = [lakeOutline[14], lakeOutline[22]];
export const bridgeAngle = Math.atan2(8.96, 20.04);
// The scan has the water at 0.0 and the deck rising from 2.24 in the west to 2.52 in the east.
export const waterLevel = 0;
const c = Math.cos(bridgeAngle),
  s = Math.sin(bridgeAngle);
export const bridgePoint = (u: number, v: number) => ({
  x: -293.89 + c * u - s * v,
  z: -108.53 + s * u + c * v,
});
export const bridgeAlong = (x: number, z: number) => c * (x + 293.89) + s * (z + 108.53);
export const bridgeAcross = (x: number, z: number) => c * (z + 108.53) - s * (x + 293.89);
type Elevation = (x: number, z: number) => number;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function smooth(t: number) {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
}

// Clip the basin in two at the inner parapets to leave a continuous walk.
function basin(side: number) {
  const ring = [];
  for (let i = 0, j = lakeOutline.length - 1; i < lakeOutline.length; j = i++) {
    const [x, z] = lakeOutline[i],
      [a, b] = lakeOutline[j];
    const d0 = side * bridgeAcross(a, b) - 1.42,
      d1 = side * bridgeAcross(x, z) - 1.42;
    if (d0 > 0 !== d1 > 0) {
      const f = d0 / (d0 - d1);
      ring.push({ x: a + (x - a) * f, z: b + (z - b) * f });
    }
    if (d1 > 0) ring.push({ x, z });
  }
  return ring;
}
export const lakeRings = [
  basin(1),
  basin(-1),
  ...[-1, 1].map((side) => [
    bridgePoint(-14, 1.42 * side),
    bridgePoint(14, 1.42 * side),
    bridgePoint(14, 1.93 * side),
    bridgePoint(-14, 1.93 * side),
  ]),
];

export function shoreDistance(x: number, z: number) {
  if (x < -358 || x > -233 || z < -167 || z > -63) return Infinity;
  let inside = false,
    best = Infinity;
  for (let i = 0, j = lakeOutline.length - 1; i < lakeOutline.length; j = i++) {
    const [a, b] = lakeOutline[j],
      [u, v] = lakeOutline[i];
    const dx = u - a,
      dz = v - b;
    if (b > z !== v > z && x < a + (dx * (z - b)) / dz) inside = !inside;
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2);
  }
  return (inside ? -1 : 1) * Math.sqrt(best);
}

export function excludesTree(x: number, z: number) {
  return shoreDistance(x, z) < 1.5 || (Math.abs(bridgeAlong(x, z)) < 19 && Math.abs(bridgeAcross(x, z)) < 3.3);
}

export const deck = (u: number) => 2.38 + 0.01 * u;
export function lakeTerrain(base: Elevation): Elevation {
  return (x, z) => {
    const y = base(x, z),
      d = shoreDistance(x, z);
    if (d >= 12) return y;
    const u = bridgeAlong(x, z),
      v = Math.abs(bridgeAcross(x, z));
    // The scan stops at the water. Dig the bed below it, and keep the shore just above it. Past the first 3 m the shore
    // eases back to the scan, because the land falls 5 m on the north side.
    const shore = Math.max(y, waterLevel + 0.05 + Math.min(d, 2) * 0.06);
    const grade = d < 0 ? Math.min(y, waterLevel - 0.1 + Math.max(-0.8, d * 0.25)) : shore + (y - shore) * smooth((d - 3) / 5);
    // Raise abutments gently. Extend a level patch past each end so
    // the terrain's triangles and the walking surface meet at the sill.
    const edge = Math.max(v - 2.8, Math.abs(u) - 17, 11.6 - Math.abs(u));
    const target = deck(u) - 0.013;
    return grade + (target - grade) * (1 - smooth(edge / 5));
  };
}
export function bridgeWalk(base: Elevation): Elevation {
  return (x, z) => {
    const u = bridgeAlong(x, z);
    if (Math.abs(u) <= 14.3 && Math.abs(bridgeAcross(x, z)) < 1.94) return deck(u);
    return base(x, z);
  };
}

/** Distance from the face line of the north wall, above 0 on land. Null past its ends or over 1.2 m away. */
export function damOffset(x: number, z: number) {
  if (z > -136 || z < -151 || x > -251 || x < -326) return null;
  for (let i = 1; i < damLine.length; i++) {
    const [a, b] = damLine[i - 1],
      [u, v] = damLine[i];
    const length = Math.hypot(u - a, v - b);
    const t = ((x - a) * (u - a) + (z - b) * (v - b)) / length;
    const d = ((u - a) * (z - b) - (v - b) * (x - a)) / length;
    if (t >= 0 && t <= length && Math.abs(d) < 1.2) return d;
  }
  return null;
}
/** The bridge deck, and the coping of the north wall for feet that come close to the water. */
export function lakeWalk(base: Elevation): Elevation {
  const bridge = bridgeWalk(base);
  return (x, z) => {
    const d = damOffset(x, z);
    return d !== null && d > -0.16 && d < 0.6 ? copingTop : bridge(x, z);
  };
}

// The coarse turf raster misses the deck edges and the taper of the concrete aprons.
// Allow for half a grass sample on either side of the paving.
export function onBridgePaving(x: number, z: number) {
  if (x < -314 || x > -274) return false;
  const u = Math.abs(bridgeAlong(x, z));
  return u <= 19.2 && Math.abs(bridgeAcross(x, z)) < 2.2 - Math.max(0, u - 14.5) * (2 - 0.88) / 4.5;
}

export function paintBridgeAprons(ctx: CanvasRenderingContext2D) {
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (const [u, v] of [
      [13, -2],
      [14.5, -2],
      [19, -0.88],
      [19, 0.88],
      [14.5, 2],
      [13, 2],
    ]) {
      const { x, z } = bridgePoint(u * side, v);
      ctx.lineTo(x, z);
    }
    ctx.closePath();
    ctx.fill();
  }
}
