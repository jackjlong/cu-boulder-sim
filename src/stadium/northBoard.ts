import { Group, Mesh, PlaneGeometry } from "three";
import { deckMark } from "./deckMark.ts";
import { finishes } from "./finish.ts";
import { Kit } from "./kit.ts";
import type { P3 } from "./plan.ts";
import { screenMesh, screens, Signs, type } from "./screens.ts";

/** The 2026 board on Dal Ward's roof with its speakers and poles, scaled from the two gables in 2026-endzone-letters. */
export const northBoard = { x0: 328.4, x1: 344.1, y0: -1.6, y1: 9.95, z: -169.9 };

export function dalWardExtras() {
  const group = new Group();
  group.name = "north-board";
  const kit = new Kit();
  const { x0, x1, y0, y1, z } = northBoard;
  const mid = (x0 + x1) / 2, w = x1 - x0;
  kit.box("black", mid, z - 0.35, y0 - 0.1, y1 + 0.1, w + 0.2, 0.7, 0, "tb");
  for (const x of [331.6, 334.4, 337.9, 340.8]) {
    const top = x === 334.4 || x === 337.9 ? 18.1 : 16.3;
    kit.bar("steel", [x, -3.5, z - 0.85], [x, y1, z - 0.85], 0.26, 0.3);
    kit.bar("steel", [x, y1, z - 0.75], [x, top, z - 0.75], 0.09, 0.09, 8);
    kit.bar("steel", [x, 5.5, z - 0.9], [x, -1.2, z - 5.2], 0.18);
    for (const y of [0.4, 3.6, 6.8]) kit.bar("steel", [331.6, y, z - 0.85], [340.8, y, z - 0.85], 0.14);
  }
  // Speakers hang at both sides.
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 - 1.2 : x1 + 1.2;
    for (let i = 0; i < 7; i++) kit.box("black", x, z - 0.2, 3.4 + i * 0.88, 4.22 + i * 0.88, 1.55, 1.1, 0, "tb");
    kit.box("steel", x, z - 0.4, 9.6, 9.85, 2.1, 0.5, 0, "tb");
    kit.box("black", x, z - 0.85, 3.4, 9.7, 0.3, 0.2, 0, "tb");
  }
  // Black strip along the foot of the roof, over the lettered one.
  kit.box("black", 336.5, -171.2, -3.5, -2, 26.2, 0.5, 0, "tb");
  const { north, welcome } = screens();
  group.add(screenMesh(north, [[x0, y0, z + 0.02], [x1, y0, z + 0.02]]));
  const strip: P3[] = [[323.4, -6.45, -170.5], [349.6, -6.45, -170.5]];
  group.add(screenMesh(welcome, strip));
  kit.box("black", 336.5, -170.56, -6.5, -4.85, 26.3, 0.1, 0, "tb");
  const mark = new Mesh(new PlaneGeometry(36, 36), deckMark());
  mark.rotation.set(-Math.PI / 2, -1.2, 0, "YXZ");
  mark.position.set(417, 8.6, -166.6);
  mark.receiveShadow = true;
  mark.name = "champions-roof-cu-mark";
  group.add(mark);
  const signs = new Signs("champions-signs", 1024);
  const text = signs.draw(7.6, 0.75, 1024, (g, sw, sh) => type(g, "CHAMPIONS CENTER", sw / 2, sh / 2, sh * 0.62, "#26231f", { font: "700 100px Georgia, serif", width: sw * 0.92 }));
  signs.hang(text, [[446.1, -13.6, -200.64], [438.5, -13.6, -200.64], [438.5, -12.85, -200.64], [446.1, -12.85, -200.64]]);
  signs.hang(text, [[447.99, -13.6, -190.9], [447.99, -13.6, -198.5], [447.99, -12.85, -198.5], [447.99, -12.85, -190.9]]);
  // On the gable toward the field.
  const pale = signs.draw(10, 0.95, 1024, (g, sw, sh) => type(g, "CHAMPIONS CENTER", sw / 2, sh / 2, sh * 0.62, "#e9e4d8", { font: "700 100px Arial, sans-serif", width: sw * 0.92 }));
  const a: [number, number] = [377.28, -178.11], b: [number, number] = [392.48, -170.44];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
  const at = (s: number, y: number): P3 => [a[0] + ((b[0] - a[0]) * s) / l + nx * 0.04, y, a[1] + ((b[1] - a[1]) * s) / l + nz * 0.04];
  signs.hang(pale, [at(3.5, 8.3), at(13.5, 8.3), at(13.5, 9.25), at(3.5, 9.25)]);
  signs.finish(group, { clear: true });
  group.add(kit.meshes(finishes(), "north-board"));
  return group;
}
