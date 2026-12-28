import { block, box, facing, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// The flat roof of Alpha Chi Omega and the light court in its middle, from the 2020 laser scan. Nobody photographed them,
// so the ducts keep their measured boxes and the court windows are a guess.

type Rect = { west: number; east: number; north: number; south: number };
const sides = ({ west, east, north, south }: Rect): { f: Frame; long: number }[] => [
  { f: facing((west + east) / 2, 0, north, 0), long: east - west }, { f: facing(east, 0, (north + south) / 2, 90), long: south - north },
  { f: facing((west + east) / 2, 0, south, 180), long: east - west }, { f: facing(west, 0, (north + south) / 2, 270), long: south - north },
];

/** Parapets, coping and gravel around the court. `deck` gives the height of the gravel, which falls to the east. */
export const flatRoof = (o: { outer: Rect; court: Rect; top: number; deck: (x: number) => number; walls: Finish; floor: number }): Part => ({ sink }) => {
  const { outer, court, top, deck, walls, floor } = o, thick = 0.3, high = 0.13, lip = 0.035;
  const slab = (r: Rect) => sink.face("gravel", box(r.west, r.east, r.north, r.south).map(([x, z]): Vec => [x, deck(x), z]), [0, 1, 0]);
  slab({ ...outer, south: court.north });
  slab({ ...outer, north: court.south });
  slab({ west: outer.west, east: court.west, north: court.north, south: court.south });
  slab({ west: court.east, east: outer.east, north: court.north, south: court.south });
  // Dark metal coping on both rims.
  for (const { f, long } of sides(outer)) {
    const h = long / 2;
    block(sink, "metal", f, [-h - lip, h + lip], [top - high, top], [-thick - lip, lip], { back: true });
    block(sink, walls, f, [thick - h, h - thick], [top - 1.2, top - high], [-thick, 0], { front: false, back: true, left: false, right: false, top: false, bottom: false });
  }
  for (const { f, long } of sides(court)) {
    // Its brick faces inward, and the kerb outward.
    const g = f.turned(180), h = long / 2;
    block(sink, "metal", f, [-h - thick, h + thick], [top - high, top], [-lip, thick + lip], { back: true });
    block(sink, walls, f, [-h - thick, h + thick], [top - 1.2, top - high], [0, thick], { left: true, right: true, top: false, bottom: false });
    sink.face(walls, [g.at(-h, floor, 0), g.at(h, floor, 0), g.at(h, top - high, 0), g.at(-h, top - high, 0)]);
    const n = Math.round(long / 2.6);
    for (let i = 0; i < n; i++) for (const v of [floor + 2.2, floor + 5]) {
      const u = -h + (long * (i + 0.5)) / n;
      block(sink, "paintedWood", g, [u - 0.72, u + 0.72], [v - 0.09, v + 1.29], [0, 0.03]);
      if (!sink.far) for (const s of [-1, 1]) sink.face("glass", [g.at(u + s * 0.33 - 0.29, v, 0.034), g.at(u + s * 0.33 + 0.29, v, 0.034), g.at(u + s * 0.33 + 0.29, v + 1.2, 0.034), g.at(u + s * 0.33 - 0.29, v + 1.2, 0.034)]);
    }
  }
  sink.face("concrete", box(court.west, court.east, court.north, court.south).map(([x, z]): Vec => [x, floor, z]), [0, 1, 0]);
};

/** Sheet-metal ducts on short legs. Each is [west, east, north, south, top, depth]. */
export const ducts = (boxes: readonly (readonly [number, number, number, number, number, number])[], deck: (x: number) => number): Part => ({ sink }) => {
  for (const [west, east, north, south, top, deep] of boxes) {
    const x = (west + east) / 2, z = (north + south) / 2, f = facing(x, 0, z, 180), h = (east - west) / 2, d = (south - north) / 2;
    block(sink, "steel", f, [-h, h], [top - deep, top], [-d, d], { back: true });
    if (sink.far) continue;
    legs(sink, [[west + 0.12, north + 0.12], [east - 0.12, north + 0.12], [east - 0.12, south - 0.12], [west + 0.12, south - 0.12]], deck, top - deep);
  }
};
function legs(sink: Sink, at: readonly Pt[], deck: (x: number) => number, top: number) {
  sink.quiet = true;
  for (const [x, z] of at) block(sink, "metal", facing(x, 0, z, 180), [-0.025, 0.025], [deck(x), top], [-0.025, 0.025], { back: true, top: false, bottom: false });
  sink.quiet = false;
}
