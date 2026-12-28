import type { P3 } from "../collider.ts";
import type { Flat, Hole } from "../build.ts";
import type { Skin } from "../skins.ts";

// Levels and lines of the Recreation Center's arrival, in world metres. x is east, y up, z south.
// Outer walls, doors and windows are those of src/halls/recCenter.ts: survey way/46275951, the 2020 laser scan and one solved photograph.
// Inside, "photo" means read by proportion from the architect's 2014 pictures, with a standing eye as the scale: about 0.5 m near the
// desk and 1 to 2 m farther off. "Guess" is marked wherever nothing shows the real thing. docs/REC_CENTER.md lists both.

/** Main floor, level with the plaza (scan). */
export const F = -4.4;
/** Lower floor: level with the pool court outside (panorama), 3.55 m down. */
export const L1 = -7.95;
/** Upper floor. Follows from the sills of the two rows of windows. */
export const L3 = 0;
/** Main ceiling. The door's arch rises 3.43 m, and the photo has the ceiling just over it. */
export const C = F + 3.5;
/** Lower lip of the white band round the opening overhead (photo). */
export const LIP = F + 2.8;
export const TOP = 3.55;
/** Middle of the entrance and its glass, from the outside model. */
export const DOOR = { x: 106.7, z: -98.27, half: 2.275, leaf: 2.2, spring: 3.02, top: 3.4 } as const;

/** Inner faces of the rooms: west, east, north, south. */
export const STRIP = { w: 87.45, e: 102.7, n: -105.9, s: -101.6 } as const;
export const HALL = { w: 87.55, e: 115.55, n: -135.4, s: -106.65 } as const;
export const EAST = 113.65;
/** The wall behind the desk. Photo: 5 m west of the desk's edge. */
export const BACK = { x: 105.2, n: -113.6, s: -104 } as const;
export const DESK = { x: 104.9, z: -108.9, r: 5 } as const;
export const GATES = -108.1;
/** The way north: straight up the window side, with the climbing wall at its end (photo). */
export const SPINE = { w: 111.75, e: HALL.e, n: -149.3, s: HALL.n, top: F + 3 } as const;
export const LOUNGE = { w: 111.25, e: 124.4, n: -184.7, s: SPINE.n, top: F + 3.3 } as const;
/** The survey's north tongue, 12.7 m by 30 m. Climbing reaches 38 ft: floor to roof here is 11.85 m. */
export const CLIMB = { w: 111.25, e: 123.25, n: -214.25, s: LOUNGE.n, top: 3.9 } as const;
export const LOWER = { w: 101.5, e: 113.2, n: -131, s: -113.7, top: F - 0.65 } as const;

// The upper gym is the outside model's "north gymnasium": 65.2 m by 30.4 m, eaves at 3.1, flat roof at 6.35 (survey and scan). Two of
// the architect's photographs show it. gym.ts lists what they give and what is a guess.
/** Inner faces of the gym, the outer faces they stand in, and the white block at its west end. */
export const GYM = { w: 124.1, e: 186.1, n: -215.9, s: -186.5, top: 5.9, outer: { w: 121.4, e: 186.6, n: -216.4 }, block: { e: 125.75, s: -197.2 } } as const;
/** Three courts of 84 by 50 ft side by side, each on the middle of a window bay. The hall's size leaves no other fit for that number.
 * Three wood courts: the 2014 opening report. That all three are here is a guess, but the photo shows goals one behind the other. */
export const COURT = { x: [135, 154.6, 174.2], between: [144.8, 164.4], z: -201.2, half: 7.62, long: 12.8, brace: 2.45 } as const;
/** Face of the backboard, inside the end line. */
export const BOARD_IN = 1.22;
/** The glass bays keep the middles of the outside model's windows, 4.9 m apart. `cut` clears the old openings and their stone heads. */
export const GLASS = { x: Array.from({ length: 12 }, (_, i) => 184 - 4.9 * i), half: 2.05, high: F + 6.3, cut: 2.68 } as const;
/** Between the lounge and the gym, in the surveyed link. Its own size is a guess. */
export const ANTE = { w: 124.7, e: 130.7, n: -185.7, s: -165, top: 2.4 } as const;
/** Left stair and right hallway at the gym. Positions and lengths are estimates. */
export const CROSS = { n: -185.35, s: -181.65, e: 150.4, top: F + 3.2 } as const;
export const UP = { x: 124.35, z: -182.65, wide: 2.2, steps: 25, run: 0.3, west: 114.3 } as const;
export const WAY = {
  hall: [CROSS.n, CROSS.s, F, CROSS.top] as Hole,
  stair: [-184.2, -181.1, F, ANTE.top - 0.2] as Hole,
  lounge: [-170, -166.9, F, F + 3] as Hole,
  screen: [-180.9, -170.3, F + 0.45, ANTE.top - 0.4] as Hole,
  gym: [124.9, 130.5, F, F + 6.2] as Hole,
};
// Estimated soffit opening, above the glass and stair and rising to the cardio ceiling.
export const COVE = {
  depth: 6.5,
  mid: -176.85,
  radius: 6.95,
};
/** The concrete column between the open way and the glass. */
export const GATE = { w: 127.2, e: 127.8 } as const;
/** Lounge floor opening toward the climbing wall. Size and place are estimates from the architect's lounge view. */
export const LOUNGE_WELL = { w: 117.2, e: 122.2, n: -180.3, s: -176.4 } as const;

/** The stair down: 21 steps, its top edge at the front of the opening (photo: 2.6 m wide, beside the corridor). */
export const STAIR = { x: 111.3, wide: 2.6, top: -114, steps: 21, run: 0.3 } as const;

/** Middle and width of each real window on the main floor. */
export const ARCADE = [89.07, 92.07, 95.12, 98.17, 101.17];
export const BAYS = Array.from({ length: 7 }, (_, i) => -108.84 - 4 * i);
export const POOLSIDE = [-133.58, -129.7, -125.83, -121.92];
export const CLIFF = [-190.6, -195.6, -200.6, -205.6, -210.6];

/** A soft curve through points, as a run of short straight pieces. */
export function curve(points: readonly Flat[], pieces = 6): Flat[] {
  const out: Flat[] = [];
  for (let i = 1; i < points.length; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 2)], points[i - 1], points[i], points[Math.min(points.length - 1, i + 1)]];
    for (let k = 0; k < pieces; k++) {
      const t = k / pieces;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as unknown as Flat);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
/** The opening in the main floor, from the west side of the stair's head round to its east side (photo; its north end is a guess). */
export const WELL: readonly Flat[] = curve([[108.4, -114], [105.7, -115.1], [104.1, -117.6], [103.9, -120.6], [104.8, -124], [107, -126.7], [109.8, -127.9], [111.9, -127.4], [112.6, -125.4]]);
/** The opening overhead, from the window wall round to the window wall again (photo). */
export const SKY: readonly Flat[] = curve([[HALL.e, -109.3], [112.5, -109.2], [109.3, -110.2], [107.6, -112.4], [107.5, -115], [108.4, -118], [109.8, -121.5], [111.2, -125.5], [112.6, -128.4], [114.2, -129.9], [HALL.e, -130.2]]);
/** The desk's front edge from its south end to its north end. */
export const deskLine = (radius: number, from = 72, to = -55, pieces = 26): Flat[] =>
  Array.from({ length: pieces + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / pieces) * Math.PI) / 180;
    return [DESK.x + radius * Math.cos(a), DESK.z + radius * Math.sin(a)];
  });
export const at = (line: readonly Flat[], y: number): P3[] => line.map(([x, z]) => [x, y, z]);

/** Skins of this building. Colors are read from the photographs by eye. */
export const R = {
  white: { color: 0xe9e6de },
  band: { color: 0xf0eee9, rough: 0.7 },
  tile: { color: 0xeceae5, joint: [1.2, 1.2, 0.016], seam: 0.72, rough: 0.95 },
  clay: { color: 0x8b5b49, joint: [0.6, 0.15, 0.005], seam: 1.35, vary: 0.13, fiber: 0.12, rough: 0.34, polish: 0.05 },
  cream: { color: 0xcbbca0, joint: [0.6, 0.15, 0.005], seam: 0.7, vary: 0.08, fiber: 0.1, rough: 0.34, polish: 0.05 },
  plank: { color: 0x9b8b7b, joint: [1.2, 0.2, 0.002, 0.37], seam: 0.8, vary: 0.14, wood: 0.3, rough: 0.3, polish: 0.06 },
  blond: { color: 0xc8b48c, joint: [1.2, 0.2, 0.002, 0.37], seam: 0.85, vary: 0.08, wood: 0.3, rough: 0.3, polish: 0.05 },
  rubber: { color: 0x6f675b, fiber: 0.7, rough: 0.95 },
  panel: { color: 0xc59a5d, wood: -0.45, joint: [1.4, 1.45, 0.007], seam: 0.45, rough: 0.45 },
  bamboo: { color: 0xd2ab6c, wood: -0.5, rough: 0.42 },
  barn: { color: 0x72492c, wood: 0.95, joint: [1.5, 0.14, 0.005, 0.37], seam: 0.35, vary: 0.42, rough: 0.8 },
  counter: { color: 0x57534e, fiber: 0.16, rough: 0.22 },
  black: { color: 0x1d1d1f, rough: 0.7 },
  gold: { color: 0xd9aa1e, rough: 0.6 },
  mustard: { color: 0xc58a22, rough: 0.75 },
  orange: { color: 0xc8602b, rough: 0.7 },
  bars: { color: 0x9a9890, rough: 0.42, metal: 0.4 },
  column: { color: 0x8f908c, rough: 0.35, metal: 0.45 },
  mirror: { color: 0x8a9496, rough: 0.06, polish: 0.55 },
  shade: { color: 0xf2dc92, glow: 0.62, fiber: 0.1 },
  machine: { color: 0x2b2d30, rough: 0.5 },
  silver: { color: 0xa9adb0, rough: 0.35, metal: 0.55 },
  ply: { color: 0xc08a50, wood: -0.5, rough: 0.42 },
  taupe: { color: 0x958b7e, rough: 0.55 },
  tan: { color: 0xb98d55, rough: 0.6 },
  cushion: { color: 0x1c1c20, fiber: 0.25, rough: 0.8 },
  rust: { color: 0xb8662a, fiber: 0.3, rough: 0.9 },
  // The gym (photo): glossy maple with thin black lines, white steel, grey pads and doors.
  maple: { color: 0xcda26c, joint: [1.6, 0.057, 0.001, 0.37], seam: 0.85, vary: 0.07, wood: -0.25, turned: true, rough: 0.2, polish: 0.09 },
  deck: { color: 0xe4dfd2, joint: [40, 0.2, 0.05], seam: 0.8, rough: 0.8 },
  pads: { color: 0x8b8e90, joint: [0.6, 9, 0.012], seam: 0.6, rough: 0.7 },
  doorGrey: { color: 0x7d8488, rough: 0.55 },
  lineBlue: { color: 0x86adc4, rough: 0.35 },
  ball: { color: 0xb5622c, rough: 0.75 },
  goalRed: { color: 0xc33a22, rough: 0.5 },
  // Climbing: cast concrete in three tones, the red rock corner, and the holds.
  rockA: { color: 0x8d8679, fiber: 0.75, rough: 0.95 },
  rockB: { color: 0x716b61, fiber: 0.75, rough: 0.95 },
  rockC: { color: 0x57534d, fiber: 0.75, rough: 0.95 },
  red: { color: 0x96604a, fiber: 0.95, rough: 0.95, vary: 0.2 },
  mats: { color: 0x74777a, joint: [2.4, 1.5, 0.02], seam: 0.55, fiber: 0.12, rough: 0.6 },
  concrete: { color: 0x8b867d, fiber: 0.5, rough: 0.9 },
  holdRed: { color: 0xc2272a, rough: 0.55 },
  holdYellow: { color: 0xe4b41f, rough: 0.55 },
  holdGreen: { color: 0x3c9a3f, rough: 0.55 },
  holdBlue: { color: 0x2b69ae, rough: 0.55 },
  holdOrange: { color: 0xd9661f, rough: 0.55 },
  holdPurple: { color: 0x6b4690, rough: 0.55 },
  rope: { color: 0xc9c2a8, rough: 0.9 },
} satisfies Record<string, Skin>;
