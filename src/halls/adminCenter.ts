import {
  arched, chimney, even, flat, gable, hallSite, hip, pier, punched, row, scanned, steps, woodDoors,
  type Mass, type Opening, type Row,
} from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { halfTimber, paint, turned } from "./parts/west.ts";

// University Admin Center: a brick house in the Tudor manner with half timber, steep roofs and a flat middle.
// Outline: survey way/46371926. Roofs: laser scan, May 2020. It stands turned 37 degrees, so this file has its own axes:
// `u` along Broadway to the south-east and `v` towards Broadway, in metres from its north corner.
// Broadway side: photograph "Office of the Chancellor", camera solved to about 0.3 m. The other sides are a guess in its manner.

const { at, part, bearing, us, vs, plane } = turned([229.24, 488.54], 36.87);
const floor = 6.1, up = (y: number) => y - floor;
const N = bearing(0), S = bearing(2), W = bearing(3);
const wall = blocks({ high: 0.085, long: 0.27, gap: 0.013, rough: 0.12, vary: 0.2, joint: [0.24, 0.2, 0.16], mix: [{ color: [0.22, 0.115, 0.075], share: 5 }, { color: [0.16, 0.1, 0.07], share: 3 }, { color: [0.28, 0.17, 0.1], share: 2 }] });
const plaster = paint(0.72, 0.71, 0.67), beam = paint(0.085, 0.06, 0.045), roofing = { cover: "shingle", edge: beam, soffit: beam, gutter: "dark", caps: "shingle" } as const;

const sash = { finish: beam, frame: 0.07, bar: 0.03, lights: [4, 3] } as const;
const casement = (w: number, h: number, lights: [number, number] = [4, 3]): Opening => punched({ w, h, deep: 0.1, surround: { finish: beam, wide: 0.12, out: 0.05 }, sash: { ...sash, lights } });
const inBrick = (w: number, h: number, lights: [number, number] = [4, 4]): Opening => punched({ w, h, deep: 0.16, surround: null, sill: { finish: "sandstone", high: 0.12, out: 0.05 }, sash: { ...sash, lights } });
const low = (place: Row["at"]) => row(up(7.05), place, inBrick(1.2, 1.75));
const high = (place: Row["at"]) => row(up(10.15), place, casement(1.3, 1.45));

const slope = 49.8, ridge = 15.95, mid = 23.4;
const big = [plane(mid - 2, ridge - 2 * Math.tan((slope * Math.PI) / 180), 12, slope, 3), plane(mid + 2, ridge - 2, 12, 45, 1)];

/** Scan: three dormers with hipped roofs, eaves at 14.1. */
const dormer = (u: number): Mass => ({ name: "dormer", outline: part(u - 0.85, u + 0.85, 14, 16.35), foot: 11.6, walls: "shingle", roof: hip({ eave: 14.05, pitch: 38, over: 0.22, ...roofing, gutter: null }), faces: [{ on: 2, rows: [row(up(12.85), even(1), casement(1.25, 0.95, [6, 2]))] }] });

const half = (posts: number[], y0: number, y1: number) => posts.map((u) => [u, y0, y1] as const);

export const adminCenter = hallSite(
  {
    name: "University Admin Center",
    floor,
    walls: wall,
    masses: [
      // Left wing: a storey of brick, then half timber up into the gable.
      {
        name: "north-west wing, brick", outline: part(0.28, 9.4, 0, 18.73), roof: flat({ y: 9.1, parapet: 0 }),
        faces: [{ on: 2, rows: [row(up(6.35), us(18.73, 6.1), inBrick(1.25, 1.95)), row(up(6.6), us(18.73, 1.6, 3.85), inBrick(0.65, 1.5, [2, 4]))] }, { on: 3, rows: [low(vs(0.28, 12.4, 17.4))] }, { on: 0, rows: [low(us(0, 2, 5, 8))] }],
      },
      {
        name: "north-west wing", outline: part(0.2, 9.48, -0.08, 18.81), foot: 9.0, walls: plaster, soffit: beam, roof: gable({ along: S, eave: 11.95, ridge: 17.1, over: 0.55, overRake: 0.35, ...roofing }),
        faces: [
          { on: 2, rows: [row(up(9.95), us(18.81, 3.0, 5.95), casement(1.1, 1.45)), row(up(12.65), us(18.81, 4.9), casement(1.15, 1.5))] }, { on: 0, rows: [row(up(10.15), us(-0.08, 2.4, 7.2), casement(1.25, 1.55)), row(up(12.95), us(-0.08, 4.8), casement(1.5, 1.5))] },
          { on: 3, rows: [high(vs(0.2, 12.1, 17.5))] },
        ],
      },
      { name: "north corner", outline: part(9.35, 10.66, 0, 6.81), roof: flat({ y: 12.3, parapet: 0.12, coping: "metal" }), faces: [{ on: 1, rows: [low(vs(10.66, 1.8, 4.9)), row(up(10.0), vs(10.66, 1.8, 4.9), inBrick(1.2, 1.5))] }] },
      // Scan: a stout gabled tower and a lower gable on the north-west side, over a lean-to.
      { name: "stair tower", outline: part(-2.46, 1.9, 1.08, 5.5), roof: gable({ along: N, eave: 15.55, ridge: 18.2, over: 0.2, overRake: 0.2, ...roofing }), faces: [{ on: 3, rows: [low(vs(-2.46, 3.2)), row(up(10.2), vs(-2.46, 3.2), inBrick(1.2, 1.5)), row(up(13.2), vs(-2.46, 3.2), inBrick(1.2, 1.3, [4, 2]))] }] },
      { name: "side gable", outline: part(-2.3, 4.5, 4.6, 11.0), foot: 8.5, walls: plaster, roof: gable({ along: W, eave: 12.3, ridge: 15.9, over: 0.35, overRake: 0.3, ...roofing }), faces: [{ on: 3, rows: [row(up(10.85), vs(-2.3, 6.6, 9.2), casement(1.2, 1.3)), row(up(13.2), vs(-2.3, 7.8), casement(1.2, 1.2, [4, 2]))] }] },
      { name: "lean-to", outline: part(-4.7, 0.4, 4.23, 10.82), roof: scanned([plane(-2.5, 9.85, 7.5, 16, 3)], { over: 0.3, overRake: 0.2, ...roofing }), faces: [{ on: 3, rows: [low(vs(-4.7, 5.8, 9.2))] }, { on: [0, 2], rows: [low(even(1))] }] },
      // Middle: a flat roof behind, and towards Broadway one steep slope with three dormers.
      {
        name: "middle, back", outline: part(9.3, 19.2, 6.81, 13.4), roof: scanned([plane(14, 15.05, 10, 7, 0)], { over: 0.1, overRake: 0, cover: "gravel", caps: null, gutter: "metal" }),
        faces: [{ on: 0, rows: [low(us(6.81, 12.4, 17.3)), row([up(9.95), up(12.75)], us(6.81, 12.4, 14.9, 17.3), inBrick(1.2, 1.5)), row(0.02, us(6.81, 14.9), woodDoors({ w: 1.1, h: 2.2, surround: { finish: "sandstone", wide: 0.18 }, doors: { finish: beam, leaves: 1 } }))] }],
      },
      // Scan: that flat roof and the front slope run on into both wings.
      { name: "flat roof into the left wing", outline: part(6.4, 9.4, 1.0, 13.4), foot: 11, roof: scanned([plane(8, 14.85, 7, 7, 0)], { over: 0, overRake: 0, cover: "gravel", caps: null, gutter: null }), faces: [] },
      { name: "flat roof into the right wing", outline: part(19.1, 22.9, 6.9, 13.4), foot: 11, roof: scanned([plane(14, 15.05, 10, 7, 0)], { over: 0, overRake: 0, cover: "gravel", caps: null, gutter: null }), faces: [] },
      ...[[5.4, 9.4], [19.1, 23.4]].map(([a, b]): Mass => ({ name: "front slope into the wing", outline: part(a, b, 13.3, 16.6), foot: 11, walls: "shingle", roof: scanned([plane(14, 14.4, 15.2, 55, 2)], { over: 0, overRake: 0, ...roofing, caps: null, gutter: null }), faces: [] })),
      { name: "back slope", outline: part(6.6, 23.0, 12.2, 13.36), foot: 14.4, walls: "shingle", roof: scanned([plane(14, 17.05, 13.3, 68, 0)], { over: 0, overRake: 0, ...roofing, caps: null, gutter: null }), faces: [] },
      { name: "middle, brick", outline: part(9.3, 19.2, 13.3, 16.95), roof: flat({ y: 9.1, parapet: 0 }), faces: [{ on: 2, rows: [row(up(7.55), us(16.95, 10.5), inBrick(1.2, 1.25, [4, 2])), row(0.02, us(16.95, 14.15), woodDoors({ w: 1.15, h: 2.2, deep: 0.3, surround: { finish: "sandstone", wide: 0.34, head: 0.34 }, doors: { finish: beam, leaves: 1 } }))] }] },
      {
        name: "middle, half timber", outline: part(9.3, 19.2, 13.25, 17.02), foot: 9.0, walls: plaster, soffit: beam, roof: scanned([plane(14, 14.4, 15.2, 55, 2)], { over: 0.4, overRake: 0, ...roofing, caps: null, spouts: [[2, 4.5]] }),
        faces: [{ on: 2, rows: [row(up(10.1), us(17.02, 13.9, 17.2), casement(1.35, 1.35))] }],
      },
      ...[10.6, 14.2, 17.7].map(dormer),
      // Right wing: a brick gable whose left slope runs down low.
      {
        name: "south-east wing", outline: part(19.07, 27.42, 5.33, 19.22), roof: scanned(big, { over: 0.4, overRake: 0.25, ...roofing }),
        faces: [
          { on: 2, rows: [row(up(6.95), us(19.22, 23.6), arched({ w: 1.95, h: 4.85, rise: 0.18, cols: 3, rows: [2.2, 1.45, 1.2], stone: 0.12, stoneFinish: beam, deep: 0.2, surround: { finish: "sandstone", wide: 0.4, out: 0.05, stones: 9 }, head: "segment", sash: { ...sash, lights: [2, 3] }}))] },
          { on: 1, rows: [low(vs(27.42, 7.6, 10.6, 13.6, 16.6)), row(up(9.6), vs(27.42, 7.6, 10.6, 13.6, 16.6), inBrick(1.2, 1.2, [4, 2]))] },
          { on: 0, rows: [low(us(5.33, 20.7, 26.2))] },
        ],
      },
      { name: "low slope", outline: part(16.77, 19.2, 16.9, 19.22), roof: scanned([big[0]], { over: 0.35, overRake: 0.2, ...roofing }), faces: [] },
      { name: "chapel porch", outline: part(17.75, 20.9, 19.1, 20.0), roof: gable({ along: S, eave: 8.75, ridge: 10.45, over: 0.22, overRake: 0.22, ...roofing, gutter: null }), faces: [{ on: 2, rows: [row(up(6.6), us(20.0, 19.75), arched({ w: 1.1, h: 1.8, deep: 0.25, surround: { finish: "sandstone", wide: 0.42, out: 0.04, stones: 11 }, sash: { ...sash, lights: [3, 4] } }))] }] },
      // The hood over the door, on two brackets of timber.
      { name: "door hood", outline: part(13.15, 15.15, 16.95, 18.3), foot: 8.62, soffit: beam, walls: beam, roof: gable({ along: S, eave: 8.78, ridge: 10.0, over: 0.25, overRake: 0.12, ...roofing, gutter: null, thick: 0.12 }), faces: [] },
      chimney({ at: at(23.8, 5.45), size: [3.2, 1.3], turn: 36.87, foot: 8, top: 17.9, style: "plain", walls: wall }), chimney({ at: at(1.1, 14.75), size: [1.3, 2.6], turn: 36.87, foot: 10, top: 17.75, style: "plain", walls: wall }),
    ],
    parts: [
      halfTimber({ at: at(4.84, 18.81), faces: S, finish: beam, rails: [[9.12, -4.6, 4.6], [11.8, -4.6, 4.6], [14.5, -2.3, 2.3]], posts: [...half([-4.5, -3.5, -2.5, -1.15, 0.0, 0.42, 1.8, 3.3, 4.5], 9.1, 11.8), ...half([-2.9, -1.6, -0.65, 0.77, 1.9, 2.9], 11.8, 13.6), ...half([-0.9, 0.9], 14.5, 15.9)], braces: [[0.95, 11.9, 1.75, 14.4], [-1.7, 11.9, -2.3, 14.0], [-1.9, 14.6, -0.95, 15.7], [1.9, 14.6, 0.95, 15.7], [3.4, 9.2, 4.2, 11.7]] }),
      halfTimber({ at: at(4.84, -0.08), faces: N, finish: beam, rails: [[9.12, -4.6, 4.6], [11.8, -4.6, 4.6], [14.5, -2.3, 2.3]], posts: [...half([-4.5, -3.3, -1.5, 0, 1.5, 3.3, 4.5], 9.1, 11.8), ...half([-2.9, -1.1, 1.1, 2.9], 11.8, 13.6), ...half([-0.9, 0.9], 14.5, 15.9)] }),
      halfTimber({ at: at(-2.3, 7.8), faces: W, finish: beam, rails: [[10.4, -3.2, 3.2], [12.6, -2.9, 2.9]], posts: half([-3.1, -2.2, -0.4, 0.4, 2.2, 3.1], 10.4, 12.6) }),
      halfTimber({ at: at(14.25, 17.02), faces: S, finish: beam, rails: [[9.12, -4.9, 4.9], [11.72, -4.9, 4.9]], posts: half([-4.2, -3.3, -2.4, -1.65, 0.55, 1.35, 2.05, 3.85, 4.5], 9.1, 11.7), braces: [[4.8, 9.3, 4.2, 11.6]] }),
      ...[13.25, 15.05].map((u) => pier({ at: [at(u, 18.15)], size: 0.16, foot: 7.0, top: 8.66, finish: beam, turn: 36.87 })), ...[13.25, 15.05].map((u) => pier({ at: [at(u, 18.1)], size: 0.55, foot: 5.6, top: 7.05, finish: "sandstone", turn: 36.87 })),
      steps({ at: at(14.9, 6.81), faces: N, wide: 1.8, top: floor, landing: 1, cheeks: null, rails: null }), steps({ at: at(14.15, 16.95), faces: S, wide: 1.3, top: floor, landing: 1.4, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["University Admin Center"] },
);
