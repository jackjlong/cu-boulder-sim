import { chimney, even, glassDoors, hallSite, punched, row, scanned, steps, type Row } from "../kit/index.ts";
import { paint, turned } from "./parts/west.ts";

// University Admin Center Annex: a small house beside the Admin Center. Outline: survey way/207202686. Roofs: laser scan,
// May 2020 (a gable towards Broadway, a cross wing and a low slope behind). No photograph was found: walls, windows and
// door are a guess in the manner of the Admin Center. Own axes: `u` to the south-east, `v` to Broadway.

const { at, part, bearing, us, vs, plane } = turned([191.92, 493.02], 39.5);
const floor = 5.75, up = (y: number) => y - floor;
const trim = paint(0.62, 0.6, 0.54), roofing = { cover: "shingle", edge: trim, soffit: trim, gutter: trim, caps: "shingle" } as const;
const light = punched({ w: 1.0, h: 1.5, deep: 0.14, surround: null, lintel: { finish: "limestone", high: 0.2, horn: 0.12, out: 0.02 }, sill: { finish: "limestone", high: 0.12, horn: 0.08, out: 0.05 }, sash: { finish: trim, frame: 0.07, lights: [2, 2], hung: true } });
const rows = (place: Row["at"], top = true): Row[] => [row(up(6.6), place, light), ...(top ? [row(up(8.75), place, { ...light, h: 0.8, lintel: null })] : [])];

export const adminAnnex = hallSite(
  {
    name: "University Admin Center Annex",
    floor,
    walls: "brick",
    masses: [
      {
        name: "front wing", outline: part(0, 6.26, 0, 9.76), bands: [{ y: up(8.75), high: 0.16, out: 0.04 }], roof: scanned([plane(1.3, 10.78, 5, 38, 3), plane(4.3, 10.75, 5, 40, 1)], { over: 0.35, overRake: 0.3, ...roofing }),
        faces: [{ on: 2, rows: [...rows(us(9.76, 1.4, 3.9), false), row(up(9.2), us(9.76, 2.65), light)] }, { on: 0, rows: [...rows(us(0, 1.4, 3.9), false), row(up(9.2), us(0, 2.65), light)] }, { on: 3, rows: rows(vs(0, 1.8, 4.9, 8)) }],
      },
      {
        name: "cross wing", outline: part(6.0, 10.98, 0, 8.02), roof: scanned([plane(8, 10.95, 4.75, 24.5, 0), plane(8, 10.5, 7.3, 45, 2)], { over: 0.35, overRake: 0.3, ...roofing, flatAt: 12.2 }),
        faces: [{ on: 0, rows: [...rows(us(0, 9.4), false), row(0.02, us(0, 7.35), glassDoors({ w: 1.15, h: 2.2, deep: 0.2, surround: { wide: 0.14 }, doors: { finish: trim, leaves: 1 } }))] }, { on: 1, rows: [...rows(vs(10.98, 2.2, 5.6), false), row(up(8.75), vs(10.98, 3.9), { ...light, h: 0.8, lintel: null })] }, { on: 2, rows: [] }],
      },
      { name: "cross wing, into the front wing", outline: part(4.0, 6.1, 2.3, 7.95), foot: 8.6, roof: scanned([plane(8, 10.95, 4.75, 24.5, 0), plane(8, 10.5, 7.3, 45, 2)], { over: 0, overRake: 0, ...roofing, gutter: null }), faces: [] },
      { name: "low part", outline: part(6.2, 10.98, 7.9, 9.7), roof: scanned([plane(8, 8.85, 8.8, 12, 2)], { over: 0.3, overRake: 0.2, ...roofing }), faces: [{ on: 2, rows: [row(up(6.6), even(2), { ...light, h: 1.3 })] }] },
      chimney({ at: at(6.0, 6.2), size: [0.7, 0.7], turn: 39.5, foot: 10.5, top: 13.2, style: "plain", walls: "brick" }),
    ],
    parts: [steps({ at: at(7.35, 0), faces: bearing(0), wide: 1.8, top: floor, landing: 1.1, cheeks: null, rails: null })],
  },
  { footprints: ["University Admin Center Annex"] },
);
