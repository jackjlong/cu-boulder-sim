import { beside, block, box, facing, glassDoors, hallSite, railing, row, type Mass, type Part } from "../kit/index.ts";
import { deck, dresser, duct, frame, pane, run, stack, stone, tiles } from "./parts/engineering.ts";

// Integrated Teaching and Learning Laboratory, 1997, with the glazed arm to the Civil Wing. Outline: survey relation/9826676.
// Roofs: laser scan, 2020. East and south sides: the aerial of 2019, camera solved to 0.5 m. The west and north walls are
// partly hidden: GUESS.

const floor = -14.35;
const up = (y: number) => y - floor;
const roof = -6.22;
const own = dresser(floor);
const { dress } = own;
const upper = { glass: 2.1, foot: 2.95, stone: [0.4, 2.95] as const }, lower = { glass: 2.4, foot: 3.3, stone: [0.35, 3.3] as const };

const masses: Mass[] = [
  ...([[201.4, 208.6, 205.2, -0.03], [192.3, 199.6, 196.1, 0], [183.3, 190.6, 186.8, 0.08]] as const).map(([n, s, z, y], i): Mass => ({
    name: `roof shed ${i + 1}`, outline: box(769, 782, n, s), foot: -6.6, roof: tiles([775.4, y, z, 26.3, 180]),
    faces: [{ on: "n", rows: [pane(floor, ["n", n, 770, 781], -1.6, 1.1, 6)] }],
  })),
  { name: "deck beside the sheds", outline: box(763.5, 781.6, 183.6, 207.9), foot: -6.6, roof: deck(-4.6) },
  { name: "lift head", outline: box(765.8, 768.8, 193.2, 198.8), foot: -5, roof: deck(-3.16) },
  {
    name: "laboratory", outline: [[763.5, 183], [790.92, 183], [790.92, 214.4], [782.6, 214.4], [782.6, 212.9], [768.9, 212.9], [768.9, 208.7], [763.5, 208.7]], roof: deck(roof),
    faces: [
      { on: 1, rows: [
        ...dress(["e", 790.92, 183, 214.4], [-7.35], [184.2, 185.72, 187.24, 188.76, 190.28, 194.75, 196.27, ...run(200.6, 5)], upper),
        ...dress(["e", 790.92, 183, 214.4], [-11], [184.2, 188.76, 190.28, 200.6, 202.12, 206.68], lower),
      ] },
      { on: 0, rows: [...dress(["n", 183, 781.1, 790.92], [-7.35], [785.2, 786.72], upper), ...dress(["n", 183, 781.1, 790.92], [-11], [785.2, 786.72], lower)] },
      { on: 7, rows: [...dress(["w", 763.5, 184, 208.7], [-7.35], [189, 190.52, 198, 199.52, 205.4, 206.92], upper), ...dress(["w", 763.5, 184, 208.7], [-11], [189, 190.52, 198, 199.52, 205.4, 206.92], lower)] },
      { on: 6, rows: [pane(floor, ["s", 208.7, 764.2, 768.2], -9.6, -6.6, 3)] },
      { on: 2, rows: [stone(floor, ["s", 214.4, 783, 790.5], -10.3, -7), stone(floor, ["s", 214.4, 783, 790.5], -15, -10.7)] },
      { on: 4, rows: [
        ...[-9.1, -12.1, -18].flatMap((y, i) => [771.2, 774.5, 777.8].map((x) => pane(floor, ["s", 212.9, x - 0.9, x + 2.1], y + 0.45, y + (i === 2 ? 2.5 : 2.55), 2))),
        ...[771.2, 774.5].map((x) => pane(floor, ["s", 212.9, x - 0.9, x + 2.1], -14.7, -12.6, 2)),
        // The survey puts the entrance here. The front beside it stands in a deep area, so a slab leads across.
        row(up(-14.3), beside([780.75, 212.9]), glassDoors({ w: 1.9, h: 2.1, deep: 0.12, surround: null, doors: { leaf: 2.05 } })),
      ] },
    ],
  },
  {
    name: "under the light well", outline: box(763.5, 769.1, 208.4, 212.9), roof: deck(-10.05),
    faces: [{ on: "s", rows: ([[-14.7, -12.6], [-17.55, -15.5]] as const).flatMap(([low, high]) => [763.8, 766.5].map((x) => pane(floor, ["s", 212.9, x, x + 2.3], low, high, 2))) }],
  },
  {
    // Aerial: glass on both floors between concrete bands.
    name: "arm to the Civil Wing", outline: box(731.5, 781.5, 176.95, 183.2), roof: deck(roof),
    faces: (["n", "s"] as const).map((way) => {
      const z = way === "n" ? 176.95 : 183.2, xs = run(735.9, 9, 5.35).filter((x) => x < (way === "s" ? 762 : 774));
      return { on: way, rows: xs.flatMap((x) => [pane(floor, [way, z, x - 2.4, x + 2.4], -9.8, -7.2, 3), pane(floor, [way, z, x - 2.4, x + 2.4], -13.9, -10.9, 3)]) };
    }),
  },
];

const bridge: Part = ({ sink, step }) => {
  block(sink, "concrete", facing(780.6, 0, 217.8, 180), [-1.8, 1.8], [-14.75, -14.28], [-4.9, 0], { back: true });
  step([[778.8, 212.9], [782.4, 212.9], [782.4, 217.8], [778.8, 217.8]], () => -14.28);
};

export const itll = hallSite(
  {
    name: "Integrated Teaching and Learning Laboratory", floor, walls: "boards", masses,
    parts: [
      own.hoods, bridge, railing({ path: [[778.9, -14.28, 213], [778.9, -14.28, 217.7], [780, -14.28, 217.7]] }), // above the deep area
      frame(["s", 214.4, 762.4, 782.6], 1.5, 7, -19, [roof, -9.1, -12.1, -15.1]),
      frame(["w", 761.6, 184, 214.4], 1.85, 7, -18, [-6.7, -10.3]),
      duct(784, 785.8, 199.5, 201, roof, roof + 1.1), duct(783.4, 784.6, 202, 205, roof, roof + 0.7), stack(785, 198.6, roof, -3.4, 0.42),
      duct(784.2, 786, 186.6, 188.4, roof, roof + 1.2), duct(786.6, 787.6, 186.2, 187.2, roof, roof + 0.9), stack(785.4, 207.5, roof, -5, 0.45),
    ],
  },
  { footprints: [-9826676] },
);
