import { courts, deck, fenced, halfway, inner, midway } from "../../halls/parts/recCourts.ts";
import { Group } from "three";
import { Shapes } from "../collider.ts";
import type { Interior } from "../interior.ts";

// The exterior hall draws the courts. Keep this elevated floor separate from the
// lobby so the guide never draws a direct walk through the gym walls.
const { w, e, n, s } = fenced;
const crossing = s - 1.95; // Middle of the opening through the divider.
export const deckEntry = { x: courts[2] + 7.5, z: -168, yaw: 1.98, pitch: -0.04 };
export const lobbyEntry = { x: 106.7, z: -100, yaw: 0, pitch: 0 };

export function deckShapes() {
  const shapes = new Shapes();
  const edge = [[w, deck, n], [w, deck, s], [e, deck, s], [e, deck, n]] as const;
  shapes.face("floor", edge);
  shapes.fence("wall", [...edge, edge[0]], 3.6);
  for (const [a, b] of [[n, s - 2.6], [s - 1.3, s]])
    shapes.box("wall", inner - 0.1, inner + 0.1, deck, deck + 3.6, a, b);
  for (const x of courts) {
    shapes.fence("block", [[x - 6.4, deck, midway], [x + 6.4, deck, midway]], 1.07);
    for (const z of [midway - halfway, midway + halfway])
      shapes.fence("block", [[x - 3.35, deck, z], [x + 3.35, deck, z]], 0.914);
  }
  for (const x of [w + 0.3, inner + 0.3, e - 0.3])
    for (const z of [midway - 9, midway + 9])
      shapes.box("wall", x - 0.085, x + 0.085, deck, 10.6, z - 0.085, z + 0.085);
  return shapes;
}

export const roofCourts: Interior = {
  name: "Rec Center · Rooftop courts",
  entry: deck,
  plan: [[w - 0.2, e + 0.2, n - 0.2, s + 0.2]],
  shell: [], hollow: [], doors: [],
  // Show a way round the long tennis nets and through the gap on the radar.
  paths: [
    [[courts[0] - 7.5, deck, crossing], [deckEntry.x, deck, crossing]],
    ...courts.map((x) => [[x + 7.5, deck, crossing], [x + 7.5, deck, n + 1.6]] as const),
  ],
  *build() {
    return { group: new Group(), shapes: deckShapes() };
  },
};
