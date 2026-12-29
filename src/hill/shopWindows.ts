import { Group, Mesh, PlaneGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { beside, block, facing, paintedRail, row, storefront, type Finish, type Frame, type Part, type Vec } from "../kit/index.ts";
import { glass } from "../surfaces/index.ts";

// A shallow furnished display behind a run of plate glass. The hall
// keeps the solid street wall for walking, with a cheaper pane from afar.
export type Bay = {
  x: number; from: number; to: number; base: number; top: number; lights: number;
};

export function windowHole({ x, from, to, base, top, lights }: Bay) {
  const size = { w: to - from, h: top - base, cols: 1 };
  return { ...row(base, beside([x, (from + to) / 2]), storefront({ ...size, deep: 0.17, fill: { kind: "void" } })),
    far: storefront({ ...size, fill: { kind: "sash", finish: "black", glass: "glassOffice", lights: [lights, 1] } }) };
}

/** Share one reflecting surface across the row. The furniture behind
 * the panes replaces the generic rooms normally visible in campus glass. */
export function plateGlass(windows: Bay[]) {
  const panes = windows.map(({ x, from, to, base, top }) => new PlaneGeometry(to - from, top - base)
    .rotateY(Math.PI / 2).translate(x - 0.096, (top + base) / 2, (from + to) / 2));
  const material = glass({ through: [0, 0, 0], mirror: 0.25, transparent: true, depthWrite: false, opacity: 0.47 });
  const mesh = new Mesh(mergeGeometries(panes), material);
  mesh.name = "shop-plate-glass";
  return new Group().add(mesh);
}

export const blackFrame = paintedRail(0x222225);
export function dividedGlass(bay: Bay, sill: number, finish: Finish, bar = 0.052): Part {
  return ({ sink }) => {
    if (sink.far) return;
    const { x, from, to, base, top, lights } = bay;
    const f = facing(x, 0, to, 90), w = to - from;
    for (let i = 0; i <= lights; i++) {
      const u = w * i / lights, r = i && i < lights ? bar / 2 : 0.055;
      block(sink, finish, f, [u - r, u + r], [base, top], [-0.194, 0.018], { back: true });
    }
    block(sink, finish, f, [-0.03, w + 0.03], [base - 0.026, sill], [-0.272, 0.035], { back: true });
    block(sink, finish, f, [-0.03, w + 0.03], [top - 0.079, top + 0.018], [-0.188, 0.029], { back: true });
  };
}

/** Top light, metal shoe, latch and tube pull on one or two leaves. */
export function shopDoor(bay: Bay, leaf: number, finish: Finish = blackFrame): Part {
  const frame = dividedGlass(bay, bay.base + 0.141, finish);
  return site => {
    frame(site);
    const { sink } = site;
    if (sink.far) return;
    const { x, from, to, base } = bay, f = facing(x, base, to, 90), w = to - from;
    block(sink, finish, f, [0, w], [leaf - 0.045, leaf + 0.052], [-0.17, 0.015], { back: true });
    for (const u of [0.077, w - 0.077])
      block(sink, finish, f, [u - 0.032, u + 0.032], [0.063, leaf], [-0.18, -0.009], { back: true });
    for (const u of bay.lights === 2 ? [w / 2 - 0.091, w / 2 + 0.091] : [w - 0.094]) {
      for (const y of [0.815, 1.266])
        block(sink, "steel", f, [u - 0.016, u + 0.016], [y, y + 0.029], [-0.024, 0.096], { back: true });
      block(sink, "steel", f, [u - 0.016, u + 0.016], [0.815, 1.294], [0.08, 0.114], { back: true });
      block(sink, "steel", f, [u - 0.013, u + 0.023], [0.731, 0.788], [-0.02, 0.032]);
    }
  };
}

/** Returns the back, floor, ceiling and jambs across one or more openings. */
export function shopRoom(f: Frame, span: number, h: number, deep: number, floor: Finish, walls: Finish, ceiling: Finish,
  recess?: { from: number; to: number; depth: number }): Part {
  return ({ sink, ground }) => {
    if (sink.far) return;
    const r = span / 2;
    block(sink, walls, f, [-r, r], [-0.06, h + 0.05], [-deep - 0.09, -deep]);
    for (const u of [-r, r])
      block(sink, walls, f, [u - 0.045, u + 0.045], [-0.094, h + 0.064], [-deep, -0.132], { back: true });
    // Fit the display to the slope without grading the surrounding walk.
    const point = (u: number, d: number): Vec => {
      const [x, y, z] = f.at(u, 0, -d);
      return [x, Math.max(y + 0.096, ground(x, z) + 0.128), z];
    };
    const cuts = [-r, -r / 2, 0, r / 2, r];
    if (recess) cuts.push(recess.from, recess.to);
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      if (b - a < 0.001) continue;
      const d = 0.156 + (recess && a >= recess.from && b <= recess.to ? recess.depth : 0);
      const p = point(a, d), q = point(b, d);
      sink.face(floor, [p, q, point(b, deep), point(a, deep)], [0, 1, 0]);
      sink.face(floor, [p, q, f.at(b, -0.042, -d), f.at(a, -0.042, -d)], f.out);
    }
    block(sink, ceiling, f, [-r, r], [h, h + 0.068], [-deep, -0.146]);
  };
}
