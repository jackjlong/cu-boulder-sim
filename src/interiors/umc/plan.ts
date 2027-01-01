// The UMC's first floor at full size, in world metres. x is east, y up, z south.
// Evidence and links: docs/research/umc-norlin.md. Each group says how its numbers were found:
//   SURVEY    the building outline, the mapped doors or the 2020 laser scan
//   MODEL     a level or an opening of the exterior in halls/umc.ts
//   ESTIMATE  scaled from CU's schematic first-floor plan, good to about 5 m
//   GUESS     nothing shows it. Replace it when a photograph does

/** SURVEY and MODEL: the middle of the north doors, the first floor, and the second floor at the south terrace doors. */
export const X = -80.665,
  Y = 2.72,
  UP = 7.42;
/** MODEL: the open porch in halls/umc.ts, between its side walls, from its front to the wall that holds the doors. */
export const PORCH = { west: -82.775, east: -78.125, front: 170.87, back: 175.87, high: 9.9 } as const;
/** SURVEY: the ground from the edge of the plan to the porch, and its floor as drawn, 3 cm above the ground. The last rise is the edge of the atrium slab. */
export const PORCH_FLOOR = [[169.6, 2.221], [PORCH.front, 2.375], [172.1, 2.495], [PORCH.back, 2.685], [176.08, Y]] as const;

/** GUESS: ordinary ceilings on the first floor. The scan's low roof leaves room for them. */
export const HIGH = 3.74;
export const top = Y + HIGH;

/** SURVEY: the scan's tall spine, less its walls. GUESS: the ceiling, just under the scanned eaves, and the lower porch lobby. */
export const ATRIUM = { west: X - 4.76, east: X + 4.76, north: 176.35, lobby: 177.9, south: 222.2, lobbyTop: 9.9, top: 20.9 } as const;
/** SURVEY: the roof light the scan found on the spine. */
export const ROOF_LIGHT = { west: -82.3, east: -78.4, north: 191.5, south: 215, top: 22.6 } as const;

/** ESTIMATE: the run from z 203 to 214, against the east wall. GUESS: the width, the landing and the size of the steps. */
export const STAIR = { west: -79.9, east: ATRIUM.east, foot: 203, head: 214, steps: 15, run: 0.305, rise: (UP - Y) / 30 } as const;
/** The landing between its two flights. */
export const LANDING = { y: Y + 15 * STAIR.rise, north: STAIR.foot + 14 * STAIR.run, south: STAIR.head - 14 * STAIR.run } as const;

/** ESTIMATE: centred near z 191, about 4 m wide. GUESS: the closed east end. The real one goes on to East Dining. */
export const CORRIDOR = { west: ATRIUM.east, east: -24.4, north: 189.1, south: 193.1, top: Y + 3.2 } as const;
/** ESTIMATE: 42 m long. The plan suggests about 13 m of depth, but the model's north windows and the corridor leave 11.7. */
export const NORTH = { west: -68, east: -26, north: 177.2, south: 188.9 } as const;
/** GUESS: where North Dining opens to the corridor. */
export const NORTH_DOORS = [-62.7, -38.7] as const;
export const DOOR_HALF = 1.6;
/** ESTIMATE: x -52 to -26, from z 194. GUESS: the counters close it at z 208.65. The plan's outline reaches 224, taken here
 * as the kitchen behind them. */
export const GRILL = { west: -51.8, east: -26.2, north: 193.7, south: 208.65 } as const;
/** GUESS: three arches between the corridor and the grill. */
export const ARCHES = { at: [-47, -39, -31], half: 1.75, spring: 2.05, rise: 0.5 } as const;

/** Where a run of three counters stands: the middle of its front edge. It faces north. */
export interface CounterPlace {
  x: number;
  z: number;
}
export const COUNTER: CounterPlace = { x: -39, z: 206 };
/** From the middle of one counter to the next, and from the front edge back to the staff. */
export const COUNTER_STEP = 3.12,
  STAFF = 1.5;

/** The booths along the west wall of North Dining. The last one is nearest the door and stays free for the tray. */
export const BOOTH_X = NORTH.west + 1.68;
export const booths = [179.2, 182.6, 186] as const;
export const seatGap = 0.69;
/** Tables line up with the windows behind the north arcade, 4.8 m apart (MODEL). */
export const windowX = (i: number) => -65.1 + 4.8 * i;
export const ROWS = [180.9, 185.6] as const;
export const AISLE = 183.2;
