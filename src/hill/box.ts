/** The part of University Hill that src/hill/ draws, in campus metres. Its sides lie on whole squares of the campus net,
 * which leaves these squares out. */
export const hillBox = { x0: -896, z0: -320, x1: -448, z1: 192 };
/** West of this line the houses, trees and walks are drawn here too. Between the two, campus had them already. */
export const HILL_EDGE = -505;
export const inHill = (x: number, z: number, by = 0) => x > hillBox.x0 - by && x < hillBox.x1 + by && z > hillBox.z0 - by && z < hillBox.z1 + by;

/** Where people can go there: from University Avenue to Pennsylvania Avenue, as far as 10th Street. */
export const hillWalk = { left: -781, top: -209, bottom: 5 };

/** The part of the walkable land that `hillWalk` adds to a map whose west side is `edge`. */
export const onHillWalk = (x: number, z: number, edge = HILL_EDGE) => x < edge && x >= hillWalk.left && z >= hillWalk.top && z <= hillWalk.bottom;

/** The lot of the party house on Pleasant Street, [west, east, north, south]. docs/research/party-house.md has the sources. */
export type Box = readonly [west: number, east: number, north: number, south: number];
export const lot: Box = [-719.8, -674, -140, -95.3];
export const court: Box = [-719.2, -704.6, -127, -112];
export const sand: Box = [-733.7, -720.6, -135, -115.2];
export const lotParking: Box = [-703.6, -690, -139.6, -127.6];
/** Concrete walks of the lot: two ends and a width. */
export const lotWalks: readonly (readonly [number, number, number, number, number])[] = [
  [-698.05, -103.6, -698.35, -94.5, 1.7], [-686.1, -103.6, -682.7, -94.5, 1.6], [-699, -103.1, -703.5, -106.9, 1.4], [-706.6, -104.6, -699, -103.3, 1.3],
];
