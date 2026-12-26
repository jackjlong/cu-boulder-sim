import type { At, Row } from "./hall.ts";
import type { Doors, Opening, Room, Sash, Surround } from "./openings.ts";

// Ready-made openings, and ways to place them. Every maker takes changes on top of its defaults, for example
// tall({ w: 1.2, h: 2.6, sash: { lights: [2, 4] } }).

type Changes = Partial<Omit<Opening, "fill">> & { fill?: Opening["fill"]; sash?: Omit<Sash, "kind"> };
const make = (base: Opening, { sash, ...changes }: Changes): Opening => {
  const o = { ...base, ...changes };
  if (base.surround && changes.surround) o.surround = { ...base.surround, ...changes.surround };
  if (sash) o.fill = { ...(o.fill?.kind === "sash" ? o.fill : { kind: "sash" as const }), ...sash };
  return o;
};
const stone: Surround = { finish: "limestone", wide: 0.2, out: 0.04 };

/** Tall classroom window with a moulded limestone surround, as on Koelbel. */
export const tall = (c: Changes = {}) =>
  make({ w: 1.25, h: 2.5, deep: 0.22, surround: { ...stone, wide: 0.24, head: 0.42, moulded: true }, sill: { high: 0.18 }, fill: { kind: "sash", lights: [2, 3] } }, c);
/** Small window in a thin stone frame, as in the dormitories. */
export const punched = (c: Changes = {}) =>
  make({ w: 0.95, h: 1.4, deep: 0.16, surround: { ...stone, wide: 0.13, out: 0.025 }, sill: { high: 0.12 }, fill: { kind: "sash", lights: [2, 2] } }, c);
/** Two lights with a stone bar between them. `w` is the whole width. */
export const paired = (c: Changes = {}) =>
  make({ w: 2.3, h: 2.1, deep: 0.2, cols: 2, stone: 0.18, surround: { ...stone, foot: true }, fill: { kind: "sash", lights: [2, 2] } }, c);
export const triple = (c: Changes = {}) => paired({ w: 3.4, cols: 3, ...c });
/** Round-headed window. */
export const arched = (c: Changes = {}) =>
  make({ w: 1.1, h: 2.4, head: "round", deep: 0.22, surround: { ...stone, wide: 0.22 }, sill: {}, fill: { kind: "sash", lights: [1, 1], hung: true } }, c);
/** A long band of glass with thin metal posts. */
export const ribbon = (c: Changes = {}) =>
  make({ w: 12, h: 1.5, deep: 0.14, cols: 8, stone: 0.07, stoneFinish: "metal", surround: null, sill: { high: 0.08, out: 0.04, horn: 0, finish: "metal" }, fill: { kind: "sash", frame: 0.04 } }, c);
/** Glass over several storeys with metal posts and rails. */
export const curtain = (c: Changes = {}) =>
  make({ w: 8, h: 8, deep: 0.12, cols: 5, rows: 4, stone: 0.08, stoneFinish: "metal", surround: null, fill: { kind: "sash", frame: 0.03 } }, c);
export const storefront = (c: Changes = {}) =>
  make({ w: 4, h: 3, deep: 0.25, cols: 3, stone: 0.07, stoneFinish: "metal", surround: null, fill: { kind: "sash", frame: 0.05, transom: 0.25 } }, c);
/** Slats in front of a dark space, for vents, cupolas and chimney tops. */
export const louvred = (c: Changes = {}) => make({ w: 1, h: 1.4, deep: 0.12, surround: null, fill: { kind: "louvre" } }, c);
/** An open hole into the dark. */
export const vent = (c: Changes = {}) => make({ w: 0.5, h: 1, deep: 0.3, surround: null, fill: { kind: "blind", finish: "dark" } }, c);
/** A sunk stone panel. */
export const panel = (c: Changes = {}) => make({ w: 1.4, h: 0.9, deep: 0.05, surround: null, fill: { kind: "blind", finish: "limestone", panel: true } }, c);

type DoorChanges = Omit<Changes, "sash"> & { doors?: Omit<Doors, "kind"> };
/** Metal and glass doors. `h` includes the glass above the leaves. */
export const glassDoors = ({ doors, ...c }: DoorChanges = {}) =>
  make({ w: 1.9, h: 2.9, deep: 0.3, surround: { ...stone, wide: 0.25 }, fill: { kind: "doors", style: "glazed", leaf: 2.25, ...doors } }, c);
/** Panelled wood doors. */
export const woodDoors = ({ doors, ...c }: DoorChanges = {}) =>
  make({ w: 1.8, h: 2.5, deep: 0.35, surround: { ...stone, wide: 0.28, moulded: true }, fill: { kind: "doors", style: "panelled", ...doors } }, c);
/** A single plain service door. */
export const serviceDoor = ({ doors, ...c }: DoorChanges = {}) =>
  make({ w: 1.0, h: 2.15, deep: 0.12, surround: null, fill: { kind: "doors", style: "flush", leaves: 1, ...doors } }, c);
/** A round stone arch into a porch, with doors at the back. */
export const portal = ({ doors, room, ...c }: DoorChanges & { room?: Partial<Room> } = {}) => {
  const w = c.w ?? 2.8, back = woodDoors({ surround: { wide: 0.35, stones: 11, out: 0.03 }, doors });
  return make(
    { w, h: 3.2, head: "round", surround: { ...stone, wide: 0.7, out: 0.06, stones: 13 }, fill: { kind: "room", deep: 1.6, back: [{ at: w / 2, put: back }], ...room } },
    c,
  );
};
/** A row of openings into a covered walk, on columns, or on piers when `columns` is null. `w` is one clear span. */
export const loggia = ({ deep = 3, room, ...c }: Changes & { deep?: number; room?: Partial<Room> } = {}) =>
  make({ w: 2.4, h: 3.2, bays: 3, pier: 0.6, columns: {}, surround: null, fill: { kind: "room", deep, ...room } }, c);

// Places along a side.

/** So many openings with equal gaps, counting half a gap at each end. */
export const even = (count: number, from = 0, to = 0): At => (length) =>
  Array.from({ length: count }, (_, i) => from + ((length - from - to) * (i + 0.5)) / count);
/** As many as fit at this spacing, centred. `ends` is kept clear at both ends. */
export const every = (spacing: number, ends = 1): At => (length) => {
  const count = Math.max(1, Math.floor((length - 2 * ends) / spacing + 1e-6) + 1);
  return Array.from({ length: count }, (_, i) => length / 2 + (i - (count - 1) / 2) * spacing);
};
/** Offsets from the middle of the side. */
export const middle = (...offsets: number[]): At => (length) => (offsets.length ? offsets : [0]).map((d) => length / 2 + d);
/** The points of the side nearest to these survey points. */
export const beside = (...points: (readonly [x: number, z: number])[]): At => (_, on) => points.map(([x, z]) => on(x, z));

export const row = (sill: Row["sill"], at: At, put: Opening): Row => ({ sill, at, put });
