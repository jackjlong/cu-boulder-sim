// Everything a hall file needs. See README.md in this folder.

export { hallSite, HallModel, hallPlan, hallOutlines, handover, type HallSite } from "./site.ts";
export type { At, Band, Base, FaceSpec, HallPlan, Mass, On, Part, Row } from "./hall.ts";
export { arched, beside, curtain, even, every, glassDoors, loggia, louvred, middle, paired, panel, portal, punched, ribbon, row, serviceDoor, storefront, tall, triple, vent, woodDoors } from "./kinds.ts";
export type { Columns, Doors, Fill, Opening, Room, Sash, Sill, Surround } from "./openings.ts";
export { balcony, chimney, columns, cupola, dormer, from, lamp, pier, plant, railing, ramp, steps, vents, wall } from "./parts.ts";
export { arc, box, rect, type Pt } from "./plan.ts";
export { flat, gable, hip, open, scanned, shed, type Edges, type Roof, type ScanPlane } from "./roof.ts";
export { asphaltShingles, blocks, clapboard, fieldstone, paintedRail, paintedWood, stucco, wallShingles, type Blocks, type Finish, type Paint } from "./finish.ts";
export { block, facing, Frame, Sink, turnedShaft, type Vec } from "./mesh.ts";
