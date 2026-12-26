/** Outside face of the street wall round the south end, as a distance from the turning centre. The scan shows a true
 * circle here. The survey ring runs up to 2.5 m further out on the east, round the planting beds. */
export const WALL = 77.6;
export const rim = (_degrees: number) => WALL;
/** Heights on the street wall: ground, the ledge between the storeys, foot of the cornice, top. From the south
 * photograph, solved with the scan's wall top. */
export const wallY = { foot: -9.2, ground: -8.1, ledge: -4.75, cornice: 0.62, top: 2.2 };
/** Black beam that carries the ribbon boards round the rim. */
export const beam = { y0: 3.05, y1: 4.5, r0: 77.35, r1: 78.25 };
