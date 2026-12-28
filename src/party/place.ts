// Where the party stands, in campus metres. The lawn is west of the house, so the brick and the porch are behind the DJ.

/** The dance floor, [west, east, north, south]. */
export const floor = [-713.4, -706.7, -109.2, -98.2] as const;
/** The DJ's deck. The DJ looks west over the floor. */
export const booth = { x: -703.9, z: -103.7, deep: 2.3, wide: 3.2 } as const;
export const fire = { x: -716, z: -105.9 } as const;
/** Two posts with a beam between them that carries the lights. */
export const truss = { x: -702.9, z: [-106.5, -100.9], high: 3.9 } as const;
/** Poles of the string lights. */
export const poles = [[-718.6, -109.9], [-718.7, -103.4], [-718.4, -97.3], [-707.2, -97.3]] as const;
/** A stout table by the floor that somebody dances on. */
export const table = { x: -707.1, z: -106.7, high: 0.76 } as const;
export const middle = { x: -710, z: -103.7 } as const;
/** Heights of the two decks of the house where guests stand. */
export const DECK = 13.5, SIDE_DECK = 13.25, PORCH = 10.2;
/** Night falls within this many metres of the floor, and day returns a little farther out. */
export const NEAR = 75, FAR = 95;
/** The music is out of hearing here. */
export const HEARD = 130;
/** From the yard at night the house, the trees and the hedge hide whatever is farther than this many metres. */
const HIDDEN = 330;
export const hiddenPast = (x: number, y: number, z: number) => (x > -720 && x < -700.6 && z > -112 && z < -97 && y < 13 ? HIDDEN : Infinity);
export const onFloor = (x: number, z: number, by = 0) => x > floor[0] - by && x < floor[1] + by && z > floor[2] - by && z < floor[3] + by;
