import { BoxGeometry, CylinderGeometry, Group, Mesh, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { leedsBenches, leedsBollards, leedsLamps } from "./leedsGround.ts";
import type { Elevation, Props } from "./site.ts";
import { metal, plain } from "./surfaces/index.ts";

/** Benches, bollards, lamp posts and the parking sign along the drive south of Koelbel. */
export function leedsStreet(elevationAt: Elevation): Props {
  const group = new Group();
  group.name = "leeds-street";
  const dark: BufferGeometry[] = [],
    white: BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);
  const place = (parts: BufferGeometry[], x: number, z: number, turn: number, into = dark) => {
    for (const part of parts) into.push(part.rotateY(turn).translate(x, elevationAt(x, z), z));
  };
  for (const [x, z, turn] of leedsBenches) {
    const slats = Array.from({ length: 6 }, (_, i) => box(1.85, 0.025, 0.055, 0, 0.44, -0.2 + i * 0.08));
    const back = Array.from({ length: 17 }, (_, i) => box(0.035, 0.4, 0.02, -0.88 + i * 0.11, 0.68, -0.26));
    const ends = [-0.92, 0.92].flatMap((s) => [
      box(0.05, 0.62, 0.06, s, 0.31, 0.22),
      box(0.05, 0.9, 0.06, s, 0.45, -0.26),
      box(0.05, 0.04, 0.54, s, 0.63, -0.02),
      box(0.05, 0.04, 0.48, s, 0.41, -0.02),
    ]);
    place([...slats, ...back, ...ends, box(1.85, 0.05, 0.04, 0, 0.88, -0.26)], x, z, turn);
  }
  for (const [x, z] of leedsBollards)
    place([new CylinderGeometry(0.085, 0.085, 1.16, 20).translate(0, 0.42, 0), new CylinderGeometry(0.06, 0.085, 0.03, 20).translate(0, 1.015, 0)], x, z, 0);
  for (const [x, z] of leedsLamps) {
    place([
      new CylinderGeometry(0.055, 0.075, 4.6, 12).translate(0, 2.3, 0),
      new CylinderGeometry(0.14, 0.16, 0.3, 16).translate(0, 0.1, 0),
      box(0.62, 0.07, 0.07, 0.26, 4.52, 0),
      new CylinderGeometry(0.25, 0.29, 0.13, 24).translate(0.66, 4.52, 0),
    ], x, z, 0.4);
    place([new CylinderGeometry(0.21, 0.21, 0.02, 24).translate(0.66, 4.448, 0)], x, z, 0.4, white);
  }
  place([box(0.05, 2.1, 0.05, 0, 1.05, 0)], 621.4, 390.4, 0);
  place([box(0.3, 0.42, 0.02, 0, 1.86, 0.04), box(0.3, 0.3, 0.02, 0, 1.46, 0.04)], 621.4, 390.4, 0, white);

  for (const [parts, material] of [
    [dark, metal({ color: 0x1b1c1d, roughness: 0.5, metalness: 0.2 })],
    [white, plain({ color: 0xe4e4e0 })],
  ] as const) {
    const mesh = new Mesh(mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part))), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const square = (x: number, z: number, w: number, d = w) => [
    { x: x - w, z: z - d }, { x: x + w, z: z - d }, { x: x + w, z: z + d }, { x: x - w, z: z + d },
  ];
  return {
    group,
    low: [
      ...leedsBenches.map(([x, z]) => square(x, z, 0.95, 0.3)),
      ...leedsBollards.map(([x, z]) => square(x, z, 0.09)),
      ...leedsLamps.map(([x, z]) => square(x, z, 0.09)),
    ],
  };
}
