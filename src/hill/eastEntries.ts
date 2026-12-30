import { beside, block, Frame, glassDoors, row, storefront, type Finish, type Part, type Pt } from "../kit/index.ts";
import { drawOpening } from "../kit/openings.ts";
import { claim, ringOf, step, type Place } from "./plan.ts";
import { red } from "./kit.ts";

type Entry = {
  z: number; width: number; depth: number; head: number;
  // Width lost on each side where the glass turns in towards the door.
  inset: number;
  sill: number; base: Finish; metal: Finish;
  door?: Finish; leaf?: number; grid?: boolean; pair?: boolean;
};

// All these shop fronts run along the closing edge, from south to north.
// Take both the collision notch and the turned panels from the actual wall angle.
export function recessed(place: Place, e: Entry) {
  const ring = ringOf(place), [x, z] = ring[0], [x1, z1] = ring[ring.length - 1];
  const mid = x + (x1 - x) * (e.z - z) / (z1 - z);
  const f = new Frame([mid, 0, e.z], z - z1, x1 - x);
  const mouth = e.width / 2, back = mouth - e.inset, d = e.depth;
  const point = (u: number, inset: number): Pt => {
    const [x, , z] = f.at(u, 0, -inset);
    return [x, z];
  };
  const edge = [point(mouth, 0), point(back, d), point(-back, d), point(-mouth, 0)];
  // Set a level threshold above the high corner of the sloping walk.
  const y = Math.max(...edge.map(step)) + 0.02, high = e.head - y;
  const leaf = e.leaf ?? 2 * back, side = back - leaf / 2;
  const lights = e.grid ? [2, 5] as const : [1, 1] as const;
  const door = glassDoors({
    w: leaf, h: high, deep: 0.07, surround: null,
    doors: { finish: e.door ?? e.metal, leaves: e.pair ? 2 : 1, leaf: 2.12 },
  });
  const sidelights = side > 0.1 ? [mouth - back + side / 2, mouth + back - side / 2] : [];
  const opening = row(y, beside([mid, e.z]), {
    w: e.width, h: high, fill: {
      kind: "room", deep: d, walls: e.base, floor: e.grid ? red : "concrete", ceiling: "whitePaint",
      back: [
        { at: mouth, put: door },
        ...sidelights.map(at => ({
          at, sill: e.sill - y, put: storefront({
            w: side, h: e.head - e.sill, cols: 1, deep: 0.06, fill: { kind: "sash", finish: e.metal, lights },
          }),
        })),
      ],
    },
  });
  const draw: Part = ({ sink, step }) => {
    const floor = y + 0.016;
    step(edge, () => floor, () => floor);
    if (sink.far) return;
    // Cover the masonry reveal with a continuous tread and soffit.
    block(sink, e.grid ? red : "concrete", f, [-mouth, mouth], [y - 0.16, floor], [-d, 0.022]);
    block(sink, "whitePaint", f, [-mouth, mouth], [e.head - 0.018, e.head], [-d, 0.008], { top: false });
    for (const u of [-mouth, mouth])
      block(sink, e.metal, f, [u - 0.036, u + 0.036], [e.sill, e.head], [-0.05, 0.033]);
    for (const [a, b] of [[edge[3], edge[2]], [edge[1], edge[0]]]) {
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      const frame = new Frame([a[0], 0, a[1]], -dz, dx);
      const face = { frame, length, left: 0, right: 0 };
      block(sink, e.base, frame, [0, length], [y, e.sill], [-0.05, 0.002]);
      block(sink, e.metal, frame, [0, length], [e.sill - 0.035, e.sill], [-0.05, 0.03]);
      drawOpening({ sink, face, wall: e.base }, storefront({
        w: length, h: e.head - e.sill, deep: 0.01, cols: 1,
        fill: { kind: "sash", finish: e.metal, lights: e.grid ? [3, 5] : [1, 1], frame: 0.045 },
      }), 0, e.sill);
    }
  };
  return { place, edge, opening, draw };
}

export function shopBounds(places: Place[], entries: ReturnType<typeof recessed>[]) {
  const bounds = claim(...places);
  places.forEach((place, i) => {
    const along = entries.filter(e => e.place === place).sort((a, b) => b.edge[0][1] - a.edge[0][1]);
    for (const { edge } of along) bounds.rings[i].push(...edge.map(([x, z]) => ({ x, z })));
  });
  return bounds;
}
