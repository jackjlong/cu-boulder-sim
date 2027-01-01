// The bowl of Folsom Field in plain numbers, from the May 2020 laser scan and the June 2025 drone photograph.
// No drawing here, so tests, the crowd and the collision can all use it. Heights are world heights in metres.

export type P2 = readonly [x: number, z: number];
export type P3 = readonly [x: number, y: number, z: number];

/** Both sidelines run north and south. The south end turns about one point. */
export const centre = { x: 336.3, z: -45 };
/** Where game day begins: x, z, yaw and pitch. Straight on lies the way in by gate 4 and down to the front row. */
export const outsideGate4 = [centre.x, 60, 0, 0.12] as const;
/** Playing field, from the scan and the drone photograph. End lines are 9.14 m beyond the goal lines. */
export const pitch = { west: 312.16, east: 360.93, north: -141.06, south: -31.34, goalNorth: -131.92, goalSouth: -40.48 };
export const midfield = { x: (pitch.west + pitch.east) / 2, z: -86.2 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rad = Math.PI / 180;

/** The turf is crowned: 18 cm lower at the sidelines, then it dips to the foot of the wall. */
export function turfAt(x: number) {
  const d = Math.abs(x - centre.x);
  return -20.09 - 0.0062 * d - 0.02 * Math.max(0, d - 26);
}

/**
 * A place along the bowl. From -90 to 90 it is the angle round the south end in degrees, east positive.
 * Beyond that it is metres up the straight, so 100 is ten metres north of the turn on the east side.
 */
export type Along = number;
export const upEast = (z: number): Along => 90 + centre.z - z;
export const upWest = (z: number): Along => -upEast(z);
const zAt = (u: Along) => centre.z - Math.max(0, Math.abs(u) - 90);

/** How far the rows bow out from the sideline on the straights. */
const bow = (u: Along) => (Math.abs(u) <= 90 ? 0 : Math.max(0, 3.78 - 0.00105 * (zAt(u) + 105) ** 2));
const swell = (r: number) => 1 + 0.24 * clamp((r - 41) / 14, 0, 1.45);
/** Distance from the long axis of the field, for a row that has radius `r` round the south end. */
export const reach = (u: Along, r: number) => r + bow(u) * swell(r);
/** The same the other way round. */
export function radiusAt(u: Along, s: number) {
  let r = s;
  for (let i = 0; i < 12; i++) r = s - bow(u) * swell(r);
  return r;
}
/** Plan position at a distance from the axis. */
export function spotAt(u: Along, s: number): P2 {
  if (Math.abs(u) > 90) return [centre.x + Math.sign(u) * s, zAt(u)];
  return [centre.x + s * Math.sin(u * rad), centre.z + s * Math.cos(u * rad)];
}
export const spot = (u: Along, r: number): P2 => spotAt(u, reach(u, r));
/** Direction away from the field. */
export const outward = (u: Along): P2 =>
  Math.abs(u) > 90 ? [Math.sign(u), 0] : [Math.sin(u * rad), Math.cos(u * rad)];
/** Yaw of someone who faces the field. */
export const facing = (u: Along) => {
  const [x, z] = outward(u);
  return Math.atan2(x, z);
};
/** Metres along a row for one step of `Along`. */
export const metresPer = (u: Along, r: number) => (Math.abs(u) >= 90 ? 1 : r * rad);

export const shift = (u: Along, metres: number, r: number): Along => u + metres / metresPer(u, r);
/** Parts of a run that are clear of the gaps. */
export function clear(from: Along, to: Along, r: number, gaps: readonly Along[], half: number) {
  let spans: [Along, Along][] = [[from, to]];
  for (const g of gaps) {
    const [a, b] = [shift(g, -half, r), shift(g, half, r)];
    spans = spans.flatMap(([p, q]): [Along, Along][] => (b <= p || a >= q ? [[p, q]] : ([[p, a], [b, q]] as [Along, Along][]).filter(([m, n]) => n - m > 0.05)));
  }
  return spans;
}

/** Cut a run into chords short enough to look round. */
export function chords(from: Along, to: Along, turn = 3.3, straight = 9) {
  const out = [from];
  for (const [a, b, step] of [[-400, -90, straight], [-90, 90, turn], [90, 400, straight]] as const) {
    const lo = Math.max(from, a);
    const hi = Math.min(to, b);
    if (hi - lo < 1e-6) continue;
    const n = Math.max(1, Math.ceil((hi - lo) / step - 1e-6));
    for (let i = 1; i <= n; i++) out.push(lo + ((hi - lo) * i) / n);
  }
  return out;
}

// ---- Lower tier -------------------------------------------------------

/** Rows are numbered from the first one that runs round the south end. The straights have more in front, below 0. */
export const lower = { first: -14, rows: 32, tread: 0.66, start: 37.3, foot: -16.72 };
export const lowerR = (i: number) => lower.start + i * lower.tread;
const lowerRise = (i: number) => {
  const r = lowerR(i);
  return lower.tread * (i <= 0 ? 0.345 : r < 48.5 ? 0.4225 : r < 55.3 ? 0.441 : 0.458);
};
const lowerHeights = (() => {
  const y = new Map<number, number>([[0, lower.foot]]);
  for (let i = 1; i <= 40; i++) y.set(i, y.get(i - 1)! + lowerRise(i));
  for (let i = -1; i >= lower.first; i--) y.set(i, Math.max(-19.85, y.get(i + 1)! - lowerRise(i)));
  return y;
})();
export const lowerY = (i: number) => lowerHeights.get(i)!;

/** Field wall on the straights, and the walk behind it. */
export const fieldWall = { s: 30.4, top: -19.2, walk: -19.85, back: 31.9 };
/** Level walk in front of the first row round the south end, on its own wall. */
export const southWalk = { wall: 34.35, r: 35.3, y: -16.76, half: 79 };
/** The front rows of the straights run on past the turn to the end of that walk. There a stair by the field wall leads down
 * to the turf. From the scan and the drone photograph. `s` is the distance from the long axis. */
export const corner = { row: -8, end: -37.4, landing: -36.1, foot: -33.3, s0: fieldWall.s + 0.16, s1: 32.68, steps: 9 };
export const cornerEnd = (s: number) => (s < southWalk.wall - 0.01 ? corner.end : centre.z + s / Math.tan(southWalk.half * rad));
/** The walk between the tiers. */
export const crossWalk = { y: -7.66, r0: 58.42, r1: 62.9 };

export const westEnd = upWest(-167.5);
export const eastEnd = upEast(-139.6);
/** The suites stand on the back rows of the west side. */
export const suites = { north: -112.8, south: -54.9, face: 59.35 };
export const overSuites = (u: Along) => u < 0 && Math.abs(u) > 90 && zAt(u) > suites.north && zAt(u) < suites.south;
/** Rows here climb two steps more, to the paving beside Balch. */
export const highWest = (u: Along) => u < 0 && zAt(u) < suites.north + 0.01;
export const westPaving = -7.1;
/** Low stone building behind the north rows on the west. */
export const westBack = { x0: 262.2, x1: 273.7, z0: -143.3, z1: -128 };

/** Nearest and furthest the benches go, as distances from the axis. The steps themselves go on to the field wall. */
export function lowerLimits(u: Along, steps = false): [near: number, far: number] {
  let near = steps ? fieldWall.s + 0.16 : Math.abs(u) > 90 ? fieldWall.back : 0;
  const z = zAt(u);
  // North of the ramp the west stand is cut back on a slant.
  if (u < 0 && z < -149.5) near = centre.x - 303.6 + 0.324 * Math.max(0, -156 - z);
  return [near, overSuites(u) ? suites.face : Infinity];
}
/** Top of the field wall on the straights. Toward both ends the rows meet the wall higher up. */
export function wallTop(u: Along) {
  const i = (radiusAt(u, corner.s0) - lower.start) / lower.tread;
  if (i <= lower.first) return fieldWall.top;
  const k = Math.floor(i);
  return Math.max(fieldWall.top, lowerY(k) + (lowerY(k + 1) - lowerY(k)) * (i - k) + 0.2);
}
export const firstRow = (u: Along) => (Math.abs(u) > 90 ? lower.first : 0);

export type Section = {
  /** As painted on the ribbon board and the gates. The west straight starts at 101 and the upper tier at 203. */
  number: number;
  from: Along;
  to: Along;
  /** Colour of the planks. */
  gold: boolean;
};
const lowerJoints: [Along, boolean][] = [
  [westEnd, false], [upWest(-152), true], [upWest(-135.6), false], [upWest(-119), true], [upWest(-102.4), false],
  [upWest(-85.6), true], [upWest(-69), false], [upWest(-52), true], [-79.6, false], [-53, true], [-26.5, false],
  [0, true], [26.5, false], [53, true], [79.6, false], [upEast(-52), true], [upEast(-69), false],
  [upEast(-85.6), true], [upEast(-102.4), false], [upEast(-119), true], [eastEnd, false],
];
const sectionsOf = (joints: [Along, boolean][], first: number): Section[] =>
  joints.slice(1).map(([to], i) => ({ number: first + i, from: joints[i][0], to, gold: joints[i][1] }));
export const lowerSections = sectionsOf(lowerJoints, 101);
/** Stairs through the rows. Round the south end there is one in the middle of every section as well. */
export const lowerAisles: Along[] = [
  ...lowerJoints.slice(1, -1).map(([u]) => u), -65.9, -39.6, -13.3, 13.3, 39.6, 65.9,
].sort((a, b) => a - b);
export const aisleWidth = 1.22;

// ---- Upper tier -------------------------------------------------------

export const upper = { tread: 0.686, rise: 0.321, start: 62.9, foot: -5.7, south: 20, east: 32 };
export const upperR = (i: number) => upper.start + i * upper.tread;
export const upperY = (i: number) => upper.foot + i * upper.rise;
/** The east stand climbs twelve rows higher than the south end, from this angle on. */
export const shoulder = 59.6;
export const upperWest = -78;
export const upperNorth = upEast(-129.5);
export const upperRows = (u: Along) => (u < shoulder ? upper.south : upper.east);
const upperJoints: [Along, boolean][] = [
  [upperWest, false], [-72, true], [-59, false], [-45.9, true], [-32.8, false], [-19.7, true], [-6.5, true],
  [6.5, true], [19.7, false], [32.8, true], [45.9, false], [59, true], [72, false], [upEast(-41), true],
  [upEast(-57.5), false], [upEast(-74), true], [upEast(-91), false], [upEast(-108), true], [upperNorth, false],
];
export const upperSections = sectionsOf(upperJoints, 203);
/** Ways through from the concourse. */
export const portals: Along[] = [
  -79.5 + 3, -52.8, -26.5, 0, 26.5, 52.8, 79.5, upEast(-50.5), upEast(-67.8), upEast(-85), upEast(-102.3), upEast(-119.7),
];
/** Sections a way through leads to. `lower` are the ones on its left and right as you walk to the field, `upper` the ones nearer to it than to the
 * next portal. The upper numbers can be read on the rim in photographs from the field. The lower numbers are an estimate. */
export function portalSections(u: Along) {
  const i = portals.indexOf(u);
  if (i < 0) throw new Error("No portal at " + u);
  const from = i ? (portals[i - 1] + u) / 2 : -Infinity, to = i + 1 < portals.length ? (u + portals[i + 1]) / 2 : Infinity;
  const middle = (s: Section) => (s.from + s.to) / 2;
  // The joint between two sections nearest to the portal.
  const right = lowerSections.slice(1).reduce((a, b) => (Math.abs(b.from - u) < Math.abs(a.from - u) ? b : a));
  return { lower: [right.number - 1, right.number] as const, upper: upperSections.filter((s) => middle(s) >= from && middle(s) < to).map((s) => s.number) };
}
/** A portal is cut out of the first rows, and the row above it is its lintel. */
export const portal = { half: 1.25, rows: 4, head: -5.05 };
export const upperAisles: Along[] = [
  ...upperJoints.slice(1, -1).map(([u]) => u), -27.6 - 1.4, -53.6 - 1.4, 27.6 + 1.4, 53.6 + 1.4,
].sort((a, b) => a - b);
/** Steel stairs along the front of the upper tier: the foot, and the head beside an aisle. */
export const flights: { foot: Along; head: Along }[] = [
  { foot: -66, head: -72 }, { foot: -53.4 - 1.1, head: -59 }, { foot: -40.6, head: -45.9 }, { foot: -28.2, head: -32.8 },
  { foot: 28.2, head: 32.8 }, { foot: 40.6, head: 45.9 }, { foot: 54.5, head: 59 }, { foot: 66, head: 72 },
  { foot: upEast(-36.8), head: upEast(-41) }, { foot: upEast(-52.9), head: upEast(-57.5) },
  { foot: upEast(-69.4), head: upEast(-74) }, { foot: upEast(-86.6), head: upEast(-91) },
  { foot: upEast(-103.8), head: upEast(-108) },
];

/** Steel stair from the walk between the tiers to the first row of the upper one. */
export const flightPlan = { r0: 61.3, r1: 62.7, landing: 0.7 };

/** Club chairs on their own steps above the last row of the east stand. */
export const club = { from: shoulder, wall: 85.45, top: 6.9, rows: 5, start: 86, tread: 1, foot: 6.81, rise: 0.47, front: 88.95 };

// ---- Around the bowl --------------------------------------------------

/** Floor of the concourse under the upper tier. Its east part ends this far before the wall by the south tower, where the street comes up through the floor. */
export const concourse = { y: -7.72, r0: 63.2, short: 1.45 };
/** Its columns in the east, two at each angle, clear of the portals. */
export const eastColumns: Along[] = [];
for (let u = shoulder + 4; u < upperNorth - 1; u += Math.abs(u) > 90 ? 7.6 : 6.4) if (![72.4, 79.5, 95.5, 112.8, 130, 147.3, 164.7].some((g) => Math.abs(g - u) < 1.6)) eastColumns.push(u);

/** Corners of the open ground floor under the club, where iron fences close it: by the south tower, and from the north tower to the end of the rows. */
export const undercroft = { south: [422.9, 0.2] as P2, tower: [436.2, -132.7] as P2, north: [427.4, -129.5] as P2 };

/** Every seat in the ground, one call a seat. `yaw` is the way the person looks: 0 is north. `y` is the floor under the feet. */
export type Seat = { x: number; y: number; z: number; yaw: number; section: number; row: number; kind: "bench" | "chair" };

/** Room for one person on a bench. */
const PLACE = 0.457;

/** All seats, in order along each row. About 43,000, so read them once and keep what you need. */
export function* seats(pitchM = PLACE): Generator<Seat> {
  const blocked = (u: Along, r: number, gaps: readonly Along[], half: number) =>
    gaps.some((g) => Math.abs(g - u) * metresPer(u, r) < half + 0.2);
  for (const section of lowerSections)
    for (let i = lower.first; i < lower.rows; i++)
      yield* along(section, lowerR(i) + 0.5, lowerY(i), i - lower.first + 1, (u, r) => {
        const [near, far] = lowerLimits(u);
        const s = reach(u, r);
        return i >= firstRow(u) && s - 0.5 > near && s + 0.2 < far && !blocked(u, r, lowerAisles, aisleWidth / 2);
      });
  // The front rows past the turn.
  for (const side of [-1, 1])
    for (let i = corner.row + 1; i < 0; i++) {
      const s = lowerR(i) + 0.5;
      const section = lowerSections.find(({ from, to }) => side * 90 > from && side * 90 < to)!;
      for (let z = centre.z + pitchM / 2; z < cornerEnd(s) - 0.4; z += pitchM)
        yield { x: centre.x + side * s, y: lowerY(i), z, yaw: side * (Math.PI / 2), section: section.number, row: i - lower.first + 1, kind: "bench" };
    }
  for (const section of upperSections)
    for (let i = 0; i < upper.east; i++)
      yield* along(section, upperR(i) + 0.52, upperY(i), i + 1, (u, r) =>
        i < upperRows(u) && !blocked(u, r, upperAisles, aisleWidth / 2) && (i >= portal.rows || !blocked(u, r, portals, portal.half + 0.1)));

  function* along(section: Section, r: number, y: number, row: number, open: (u: Along, r: number) => boolean): Generator<Seat> {
    const { number, from, to } = section;
    for (let u = from; u < to; ) {
      const step = pitchM / metresPer(u, r);
      const at = u + step / 2;
      u += step;
      if (at > to || !open(at, r)) continue;
      const [x, z] = spot(at, r);
      yield { x, y, z, yaw: facing(at), section: number, row, kind: "bench" };
    }
  }
  for (const seat of chairs()) yield seat;
}

/** The same seats packed as x, y, z, yaw for each one, which is what `createStand` in `src/people/stand.ts` takes. */
export function seatPlaces(): Float32Array {
  const out: number[] = [];
  for (const { x, y, z, yaw } of seats()) out.push(x, y, z, yaw);
  return new Float32Array(out);
}

// ---- Chairs in front of Dal Ward, below Champions and in the east club --

/** Dal Ward's stand: a bank of chairs in the middle and terraces with counters on both sides. */
export const dalStand = {
  west: 312.8, east: 360, north: -168.6, south: -147, walk: -13.98,
  bank: { z0: -148.9, z1: -163.4, y0: -18.86, y1: -14.12, rows: 15, blocks: [[325.6, 335.1], [337.1, 347.6]] as const },
  terraces: {
    blocks: [[313, 323.2], [349.6, 359.8]] as const,
    steps: [
      { z0: -162, z1: -168.6, y: -13.98 }, { z0: -158, z1: -162, y: -15.49 }, { z0: -154.4, z1: -158, y: -16.73 },
      { z0: -151, z1: -154.4, y: -17.92 }, { z0: -147.2, z1: -151, y: -19.1 },
    ],
  },
};

/** Six steps from the west ramp up to the lowest terrace of Dal Ward's stand. A guess: no photograph shows how fans get there. */
export const dalSteps = { x0: 311.5, x1: 312.8, landing: [-147.3, -148.9], foot: -150.7, top: -19.1, low: -20.1, count: 5 } as const;

/** Fan of rows below Champions Center, between a low arc by the field and a high one by the building. */
export const fan = {
  low: [[369.6, -148.4], [372.6, -145.9], [375.2, -143.4], [377.1, -140.4]] as P2[],
  high: [[374, -168.3], [386, -163.2], [393.8, -152.7], [398.3, -140.4]] as P2[],
  y0: -14.9, y1: -6.6, rows: 12, aisles: [0, 0.34, 0.67, 1],
};
export function fanSpot(t: number, s: number): P2 {
  const on = (line: P2[]): P2 => {
    // Even steps along the line.
    const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    let left = clamp(s, 0, 1) * lengths.reduce((a, b) => a + b);
    let i = 0;
    while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
    const k = left / lengths[i];
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
  };
  const [a, b] = [on(fan.low), on(fan.high)];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
export const fanY = (i: number) => fan.y0 + ((fan.y1 - fan.y0) * i) / fan.rows;

/** Terrace between the top of those rows and Champions, as pairs of points on both edges. */
const champions: P2[] = [[377.28, -178.11], [392.48, -170.44], [403.15, -161.15], [406.81, -146.44], [406.9, -143.1]];
const besideChampions = (t: number): P2 => {
  const k = Math.min(3, Math.floor(t * 4)), f = t * 4 - k;
  const [a, b] = [champions[k], champions[k + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};
export const terrace: [P2, P2][] = Array.from({ length: 19 }, (_, i) => [fanSpot(1, i / 18), i < 18 ? besideChampions(i / 18) : [400.4, -143.1]]);
/** Level floor between the walk of the tiers and that terrace, with steps up to it, and a wide stair down to the street. The levels
 * are from the scan. The steps up to the terrace are a guess, because the scan only shows the two levels. */
export const link = {
  floor: [[402, -143.1], [414.5, -143.1], [414.5, -138], [404.7, -138], [404.7, -129.9], [398, -129.9], [398, -139.3], [402, -139.3]] as P2[],
  /** Corner of the terrace beyond the end of the rows. */
  corner: [[398.3, -140.4], [398.3, -139.3], [400.4, -139.3], [400.4, -143.1]] as P2[],
  steps: { x0: 400.4, x1: 402, z0: -139.3, z1: -142.3, count: 6 },
  stair: { x0: 404.7, x1: 407.8, x2: 409.5, x3: 413, z0: -130, z1: -133.3, mid: -9.4, foot: -11.25 },
};

export function* chairs(): Generator<Seat> {
  const { bank, terraces } = dalStand;
  const deep = (bank.z0 - bank.z1) / bank.rows;
  for (let i = 0; i < bank.rows; i++)
    for (const [b, [x0, x1]] of bank.blocks.entries())
      for (let x = x0 + 0.27; x < x1 - 0.2; x += 0.54)
        yield { x, y: bankY(i), z: bank.z0 - (i + 0.62) * deep, yaw: Math.PI, section: 122 + b, row: i + 1, kind: "chair" };
  for (const [b, [x0, x1]] of terraces.blocks.entries())
    for (const [i, { z0, y }] of terraces.steps.entries())
      for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.75)
        yield { x, y, z: z0 - 1.15, yaw: Math.PI, section: b ? 124 : 121, row: terraces.steps.length - i, kind: "chair" };
  for (let i = 0; i < fan.rows; i++) {
    const t = (i + 0.6) / fan.rows;
    for (let k = 0; k + 1 < fan.aisles.length; k++) {
      const [a, b] = [fanSpot(t, fan.aisles[k]), fanSpot(t, fan.aisles[k + 1])];
      const n = Math.floor((Math.hypot(b[0] - a[0], b[1] - a[1]) - 1.5) / 0.54);
      for (let j = 0; j < n; j++) {
        const s = fan.aisles[k] + ((fan.aisles[k + 1] - fan.aisles[k]) * (j - (n - 1) / 2)) / (n * 1.18) + (fan.aisles[k + 1] - fan.aisles[k]) / 2;
        const [x, z] = fanSpot(t, s);
        const [ax, az] = fanSpot(0, s);
        const [bx, bz] = fanSpot(1, s);
        yield { x, y: fanY(i), z, yaw: Math.atan2(bx - ax, bz - az), section: 125 + k, row: i + 1, kind: "chair" };
      }
    }
  }
  for (let i = 0; i < club.rows; i++) {
    const r = club.start + (i + 0.6) * club.tread;
    for (let u = club.from + 1; u < upperNorth - 0.6; u += 0.56 / metresPer(u, r)) {
      if (clubAisles.some((a) => Math.abs(a - u) * metresPer(u, r) < 0.8)) continue;
      const [x, z] = spot(u, r);
      yield { x, y: club.foot + i * club.rise, z, yaw: facing(u), section: 301, row: i + 1, kind: "chair" };
    }
  }
}
export const bankY = (i: number) => {
  const { bank } = dalStand;
  return bank.y0 + ((bank.y1 - bank.y0) * i) / (bank.rows - 1);
};
export const clubAisles: Along[] = [66, 76, 86, ...[-52, -62, -72, -82, -92, -102, -112, -122].map(upEast)];
