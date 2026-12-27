import { beside, box, even, hallSite, hip, louvred, punched, row, serviceDoor, steps } from "../kit/index.ts";

// Varsity Lake Pump Station: a small house by the lake under trees. Outline: survey. The scan sees only the south edge of
// the roof, at 3.0 to 3.7. Its stone, tiled roof, door and windows are a guess.

const floor = 0.4, up = (y: number) => y - floor;
const stone = { finish: "limestone", wide: 0.18, out: 0.04 } as const;
const light = punched({ w: 0.95, h: 1.1, deep: 0.25, surround: stone, sash: { finish: "dark", frame: 0.06, lights: [2, 2] } });

export const pumpStation = hallSite(
  {
    name: "Varsity Lake Pump Station", floor, walls: "sandstone",
    masses: [{
      name: "house", outline: [[-341.8, -167.0], [-336.14, -167.13], [-335.96, -159.59], [-341.62, -159.45]], bases: [{ to: 0.25, finish: "sandstoneRose", out: 0.07 }],
      roof: hip({ eave: 3.0, pitch: 25, over: 0.4, cover: "tile", edge: "wood", soffit: "wood", gutter: "copper", caps: "clay" }),
      faces: [
        { on: "s", rows: [row(0.02, beside([-338.8, -159.5]), serviceDoor({ w: 1.8, h: 2.2, surround: stone }))] },
        { on: ["e", "w"], rows: [row(up(1.45), even(2), light)] }, { on: "n", rows: [row(up(1.55), even(1), louvred({ w: 1.5, h: 0.9, surround: stone }))] },
      ],
    }],
    parts: [steps({ at: [-338.8, -159.52], faces: "s", wide: 2.4, top: floor, landing: 1, cheeks: null, rails: null })],
  },
  { footprints: ["Varsity Lake Pump Station"] },
);
