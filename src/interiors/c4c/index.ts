import { sit, stand, talk } from "../../people/postures.ts";
import type { Extra } from "../../people/extras.ts";
import { glassLeaf } from "../../leeds/interior/common.ts";
import { assemble } from "../assemble.ts";
import { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import type { DoorSpec } from "../doors.ts";
import { createOpener } from "../hollow.ts";
import type { Interior, Rooms, Space } from "../interior.ts";
import { atrium, middle, southWays } from "./atrium.ts";
import { galleryHollow } from "./detail.ts";
import { slices } from "./face.ts";
import { hostDoors, lobby } from "./lobby.ts";
import { market, rounds, windows } from "./market.ts";
import { ATRIUM as A, CLEAR, clerestory, DRUM, entry, grid, HALL_E, HALL_N, HALL_S, HALL_W, INNER, MARKET as M, NORTH, PASS, S, STAIR, TOP, X, Y } from "./plan.ts";

export { grid };

// The soffit, glass and serving shelves hide several layers of light probes.
// The kitchen front is inside even where a probe lands in a cabinet.
export function enclosed(x: number, y: number, z: number) {
  return y > Y && y < TOP && x > A.e && x < M.nook && z > M.n && z < M.n + 2;
}
/** Where the map puts a visitor: past both pairs of doors, looking at the rotunda. */
export const c4cEntry = { x: X, z: 452.6, yaw: Math.PI, pitch: 0.06 };

const leaf = glassLeaf(S.bronze, S.steel, 2.27, 0.085);
const doors: readonly { spec: DoorSpec; leaf: typeof leaf }[] = [
  ...entry.map((x) => ({ spec: { x, y: Y, z: 447.2, way: "z", width: CLEAR, leaves: 2, ...(x === X && { name: "C4C north entrance", place: "Center for Community (C4C)" }) } satisfies DoorSpec, leaf })),
  ...entry.map((x) => ({ spec: { x, y: Y, z: INNER, way: "z", width: CLEAR, leaves: 2 } satisfies DoorSpec, leaf })),
  ...hostDoors.map((x) => ({ spec: { x, y: Y, z: 464.45, way: "z", width: 1.88, leaves: 2 } satisfies DoorSpec, leaf: glassLeaf(S.timber, S.steel, 2.32, 0.1) })),
];

export function* collect(b: Builder) {
  yield* lobby(b);
  yield;
  yield* atrium(b);
  yield;
  yield* market(b);
}

const low = Y - 0.12;
/** The hall that draws the outside. */
export const HALL = "center-for-community";
/** Rooms, then every opening through the outer walls. The outside model fills the building with its own walls and floors. */
export const spaces: readonly Space[] = [
  [HALL_W - 0.1, HALL_E + 0.1, low, TOP + 0.08, 447.32, HALL_S + 0.1],
  [STAIR.w - 0.05, STAIR.e + 0.05, Y - STAIR.deep - 0.1, Y, STAIR.n - 0.05, STAIR.s + 0.05],
  [X - DRUM.r - 0.45, X + DRUM.r + 0.45, low, DRUM.top + 0.1, DRUM.z - DRUM.r - 0.45, DRUM.back + 0.1],
  [PASS.w - 0.1, PASS.e + 0.1, low, TOP, DRUM.back, PASS.s + 0.1],
  [A.w - 0.35, A.e + 0.35, low, 10.85, A.n - 0.3, A.s + 0.35],
  [A.w - 0.05, A.e + 0.05, A.flat, A.eave + 0.05, A.lift - 0.1, A.back + 0.05],
  ...galleryHollow,
  // Under the slopes, in steps, so that the roof itself stays whole.
  ...[1, 2, 3, 4].map((i): Space => [A.w + i * 0.88, A.e - i * 0.88, A.eave, A.eave + i * 0.32, A.lift - 0.1, A.back + 0.05]),
  [M.w - 0.1, M.e + 0.02, low, TOP + 0.08, M.n - 0.05, M.s + 0.1],
  [M.nook - 0.05, M.e + 0.02, low, TOP + 0.08, M.far - 0.1, M.n],
  ...entry.map((x): Space => [x - 0.775, x + 0.775, low, Y + 3.1, 446.9, 447.4]),
  [491.8, 493.2, low, Y + 2.95, 446.9, 447.4],
  ...clerestory.at.map((x): Space => [x - clerestory.w / 2, x + clerestory.w / 2, clerestory.sill, clerestory.head, A.back, 482.6]),
  ...windows.flatMap((gap) => slices(gap).map(([z0, z1, y0, y1]): Space => [M.e, M.face + 0.2, y0, y1, z0, z1])),
];

const at = (x: number, z: number): P3 => [x, Y, z];

export const c4c: Interior = {
  name: "Center for Community",
  parts: [
    { name: "C4C · Atrium", plan: [A.w, A.e, A.n, A.s] },
    { name: "C4C · Dining Center", plan: [M.w, M.e, M.far, M.s] },
  ],
  entry: Y,
  doors: doors.map(({ spec }) => spec),
  // The outside is a kit hall, which `shell` cannot cut. See hollow.ts.
  shell: [],
  hollow: [],
  plan: [
    ...entry.map((x) => [x - 0.74, x + 0.74, 446.4, HALL_N + 0.1] as const),
    [HALL_W, HALL_E, HALL_N, HALL_S],
    [X - DRUM.r, X + DRUM.r, HALL_S - 0.1, DRUM.back + 0.1],
    [PASS.w, PASS.e, DRUM.back, PASS.s + 0.1],
    [A.w - 0.42, A.e + 0.42, A.n, A.s + 0.42],
    [M.w, M.e, M.n, M.s],
    [M.nook, M.e, M.far, M.n + 0.1],
  ],
  dug: [
    [HALL_W, HALL_E, 447.1, HALL_S],
    [X - DRUM.r, X + DRUM.r, HALL_S, A.n],
    [M.w, M.e, M.far, M.s],
  ],
  paths: [
    [at(X, 446.3), at(X, 459.6)],
    [at(499.5, 446.3), at(499.5, 453.6), at(X, 453.6), at(505.5, 453.6), at(505.5, 446.3)],
    // Either side of the host's stand and through its doors.
    [at(X, 459.6), at(hostDoors[0], 459.6), at(hostDoors[0], 467.4), at(X, 467.4)],
    [at(X, 459.6), at(hostDoors[1], 459.6), at(hostDoors[1], 467.4), at(X, 467.4)],
    [at(X, 467.4), at(X, middle)],
    // East to the windows on the court, round the sushi bar, and back past the amber wall.
    [at(X, middle), at(521.9, middle), at(526.9, middle)],
    [at(521.9, middle), at(521.9, 486.1), at(506.3, 486.1), at(506.3, 484.1), at(southWays[1], 483.4)],
    [at(southWays[1], 483.4), at(southWays[1], middle)],
    [at(southWays[0], 483.4), at(southWays[0], middle)],
    [at(southWays[1], 483.4), at(southWays[0], 483.4), at(496.2, 483.4), at(496.2, middle), at(X, middle)],
    // The lobby: the counter, the desk and the lifts.
    [at(X, 453.6), at(508.3, 454.9)],
    [at(X, 459.6), at(495.2, 459.6), at(495.2, 455.4)],
  ],
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const people: Extra[] = [];
    // Pairs at the window tables talk in turn.
    for (const [row, seed] of [[0, 2210], [2, 415], [4, 77], [5, 1630]])
      for (const end of [-1, 1]) {
        const [x, z] = rounds[row];
        people.push({ x, y: Y, z: z + end * 0.7, yaw: end > 0 ? 0 : Math.PI, seed: seed + end * 7, pose: (t) => sit(t, { height: 0.45, doing: row === 5 ? "phone" : "talk" }) });
      }
    // Behind the host's stand, CU on the Run, the salad counter and the sushi bar.
    people.push({ x: X, y: Y, z: 462.1, yaw: 0, seed: 903, pose: (t) => stand(t, { look: 0.2 * Math.sin(t * 0.5) }) });
    people.push({ x: 511.7, y: Y, z: 449.9, yaw: Math.PI, seed: 1412, pose: (t) => talk(t, { lively: 0.4 }) });
    people.push({ x: 509.6, y: Y, z: 482.6, yaw: Math.PI, seed: 288, pose: (t) => stand(t, { hip: -1 }) });
    people.push({ x: 516.55, y: Y, z: 480.25, yaw: -0.607, seed: 3051, pose: (t) => stand(t, { look: 0.15 * Math.sin(t * 0.6) }) });
    const crowd = createExtras(people, { shadows: false });
    let rooms: Rooms | undefined;
    const open = createOpener(() => rooms?.group.parent ?? null, [HALL], spaces);
    rooms = yield* assemble({
      builder,
      grid,
      doors,
      light: {
        light: new URL("./tex/c4c-light.webp", import.meta.url).href,
        grid: new URL("./tex/c4c-grid.webp", import.meta.url).href,
        mirrors: new URL("./tex/c4c-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [crowd.group],
      show: open,
      animate(_seconds, dt, feet) {
        // Nobody outside the building can make them out.
        if (feet.x < HALL_W - 8 || feet.x > M.e + 14 || feet.z < NORTH - 14 || feet.z > M.s + 8) return;
        crowd.update(dt);
      },
    });
    return rooms;
  },
};
