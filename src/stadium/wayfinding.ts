import type { Group } from "three";
import { wallGates } from "./gates.ts";
import type { Kit } from "./kit.ts";
import { facing, outward, portals, portalSections, shoulder, spotAt, upper, type Along, type P3 } from "./plan.ts";
import { WALL } from "./rim.ts";
import { Signs, type } from "./screens.ts";

// Signs in the south concourse, where gates 3, 4 and 5 come in: sections over the ways to the seats, and the gate over each way out.
// An estimate. No photograph we have shows the real ones, so they take the black, gold and white of the gate signs on the street.
// They hang above head height and stop nobody.

/** Distances are from the turning centre, to the face with the lettering. */
export const portalSign = { r: 66.5, y0: -5.1, y1: -4.52, wide: 3 };
export const exitSign = { r: WALL - 0.72, y0: -4.92, y1: -4.42, wide: 2.4 };
/** The way through at the shoulder and those beyond it belong to the east concourse. */
export const signedPortals = portals.filter((u) => u < shoulder);

const [dark, gold, pale] = ["#141518", "#cfb87c", "#f3f1ea"];
const font = "700 100px Arial, sans-serif";

/** A point on a flat sign: `s` metres toward the east end of the bowl. */
const on = (u: Along, r: number, s: number, y: number): P3 => {
  const [x, z] = spotAt(u, r), [ox, oz] = outward(u);
  return [x + oz * s, y, z - ox * s];
};

/** Black boxes behind the lettering, and the rods that hold the ones over the portals. */
export function signFrames(kit: Kit) {
  const box = (u: Along, r: number, { y0, y1, wide }: typeof portalSign) => {
    const [x, z] = spotAt(u, r);
    kit.box("black", x, z, y0 - 0.03, y1 + 0.03, wide + 0.06, 0.07, facing(u));
  };
  const { r, y1, wide } = portalSign;
  const soffit = upper.foot + ((r - 0.045 - upper.start) * upper.rise) / upper.tread - 0.42;
  for (const u of signedPortals) {
    box(u, r - 0.045, portalSign);
    for (const s of [-wide / 3, wide / 3]) kit.bar("frame", on(u, r - 0.045, s, y1), on(u, r - 0.045, s, soffit + 0.02), 0.04);
  }
  for (const { u } of wallGates) box(u, exitSign.r + 0.045, exitSign);
}

export function concourseSigns(group: Group) {
  const signs = new Signs("concourse-signs", 1024);
  for (const u of signedPortals) {
    const { r, y0, y1, wide } = portalSign, { lower, upper: above } = portalSections(u);
    const picture = signs.draw(wide, y1 - y0, 480, (g, w, h) => {
      g.fillStyle = dark;
      g.fillRect(0, 0, w, h);
      for (const [side, number] of [[-1, lower[0]], [1, lower[1]]] as const) {
        const x = (part: number) => w / 2 + side * w * part;
        type(g, String(number), x(0.31), h / 2, h * 0.5, pale, { font });
        // The arrow points along the walk between the tiers.
        g.fillStyle = gold;
        g.beginPath();
        g.moveTo(x(0.48), h / 2);
        g.lineTo(x(0.44), h * 0.3);
        g.lineTo(x(0.44), h * 0.7);
        g.fill();
        g.fillRect(x(0.175) - 1, h * 0.16, 2, h * 0.68);
      }
      type(g, "UPPER", w / 2, h * 0.3, h * 0.16, gold, { font });
      type(g, above.length > 1 ? `${above[0]}–${above.at(-1)}` : String(above[0]), w / 2, h * 0.65, h * 0.28, pale, { font });
    });
    const half = wide / 2;
    signs.hang(picture, [on(u, r, -half, y0), on(u, r, half, y0), on(u, r, half, y1), on(u, r, -half, y1)]);
  }
  for (const { u, name } of wallGates) {
    const { r, y0, y1, wide } = exitSign, half = wide / 2;
    const picture = signs.draw(wide, y1 - y0, 480, (g, w, h) => {
      g.fillStyle = dark;
      g.fillRect(0, 0, w, h);
      type(g, "EXIT", w * 0.24, h / 2, h * 0.42, gold, { font });
      type(g, "GATE " + name, w * 0.69, h / 2, h * 0.42, pale, { font });
      g.fillStyle = gold;
      g.fillRect(w * 0.43 - 1, h * 0.16, 2, h * 0.68);
    });
    // Read from inside, so its left end is the east one.
    signs.hang(picture, [on(u, r, half, y0), on(u, r, -half, y0), on(u, r, -half, y1), on(u, r, half, y1)]);
  }
  const { material } = signs.finish(group);
  // Like the walls here, they carry the light of the tubes themselves.
  material.emissive.set(0xffffff);
  material.emissiveMap = signs.map;
  material.emissiveIntensity = 0.3;
}
