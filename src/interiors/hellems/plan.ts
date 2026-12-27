// Lines of the Hellems commons in world metres: x is east, y up, z south. Rebuilt 2023 to 2025, open since January 2026.
//
// SOLVED: read off CU's construction photo IMG_0679 (December 2025). Its camera was solved on the three south windows, whose
// places come from the scan and the court photograph in src/halls/hellems.ts. 11 window corners fit to 3.8 pixels of 2212.
// Good to about 0.2 m near the south wall and 0.3 m elsewhere.
// SCAN: from the roof planes of 2020 in data/processed. The roof was relaid, not reshaped.
// PHOTO: seen in a photograph, size judged beside something known.
// DESIGN: seen in the architect's pictures, drawn before the hall was finished. Used for shape only, and a photograph wins over it.
// GUESS: nothing public shows it. No floor plan of the rebuilt hall was found.

/** Middle of the main door, and the door's floor. SCAN, as outside. */
export const X = -162.57;
export const DOOR = 6.85;
/** Floor of the commons. SOLVED at 6.21. The ground beside the porch doors lies at 6.05 to 6.35. */
export const FLOOR = 6.2;
/** Ceiling slab, underside of the deep beams, and the floor above. SOLVED 9.5 to 9.8 for the beams. PHOTO for the rest. */
export const SLAB = 10.1;
export const BEAM = 9.6;
export const UPPER = 10.65;
/** Slab of the third level, over the gallery north of the opening. PHOTO. */
export const THIRD = 14.2;

/** Inner faces of the long walls. East is SOLVED at -155.85, and west mirrors it. */
export const WEST = -169.2;
export const EAST = -155.85;
/** South wall. Its middle stands back a little around the windows. SOLVED. */
export const SOUTH = 137.15;
export const NICHE = 137.45;
export const windows = [-165.13, -162.53, -159.93] as const;
/** Porch doors in both long walls. SOLVED on the east side. Two of the west ones are in a photo of April 2026. */
export const porches = [128.6, 131.5, 134.3] as const;

/** The opening between the floors: west, east, north, south. East and south edges SOLVED, the others from the pier beside them. */
export const VOID = [-165.6, -159.4, 123, 126.6] as const;
/** Concrete columns, 0.45 m square. The first three are SOLVED. The fourth mirrors the first. */
export const columns = [[-165.3, 122.25], [-161.4, 126.75], [-161.15, 132.3], [-159.65, 122.25]] as const;

/** Entry hall inside the main door. GUESS: its size, and four steps that make up the 0.65 m between door and commons. */
export const ENTRY = { west: X - 3.05, east: X + 3.05, north: 110.35, south: 116.4, top: 112.4, run: 0.34, steps: 4 } as const;
/** Terrazzo cross hall. PHOTO: terrazzo, and arches on stone pilasters. GUESS: that they stand here, and what is behind them. */
export const HALL = { north: 116.8, south: 122.5, arch: 118.5, ends: [-173.6, -151.45] } as const;

/** The gable over the opening. SCAN, less 0.28 m for the roof itself. */
const east = (x: number) => 17.081 - 0.4115 * (x + 158.94) - 0.28;
const west = (x: number) => 17.22 + 0.4088 * (x + 165.61) - 0.28;
export const roofAt = (x: number) => Math.min(east(x), west(x));
export const RIDGE = (17.081 - 0.4115 * 158.94 - 17.22 - 0.4088 * 165.61) / (0.4115 + 0.4088);
/** Skylights: a pair over the opening and a pair behind the truss. PHOTO: number and order. Sizes are judged. */
export const skylights = [124.8, 130.2] as const;
export const SKYLIGHT = { from: 0.55, to: 1.65, half: 0.8 } as const;
