import { cameraPosition, dot, float, floor, fract, Fn, If, interleavedGradientNoise, luminance, materialReference, mix, mx_noise_float, positionWorld, reflect, screenCoordinate, select, sin, smoothstep, vec2, vec3, vertexColor } from "three/tsl";
import { cellHash, near, tilted, wallFrame, type F, type Frame, type V2, type V3 } from "./frame.ts";
import { Vector3, type Node } from "three/webgpu";
import { SurfaceMaterial, carried1, carried3, carry, shared, tint, type Look } from "./material.ts";
import { topOver } from "./shelter.ts";
import { groundGlow, night, skyline, zenith } from "./sky.ts";
import { frameTick } from "./softShadow.ts";

export type GlassOptions = {
  /** Room behind the window in metres. `floor` is the world height of any one floor level. */
  room?: { wide: number; high: number; deep: number; floor: number };
  /** Light that gets through, 0 to 1 for red, green and blue. */
  through?: [number, number, number];
  /** Share of light mirrored when seen straight on. Coated double glazing is about 0.12. */
  mirror?: number;
  /** The panes store their place in the window, as those of the building kit do, so each window gets a room, a blind or
   * curtains of its own size. See `glazing` in src/kit/openings.ts. */
  fitted?: boolean;
  /** A bedroom with curtains and lamps, in place of an office. */
  home?: boolean;
};

/** Window glass: a mirror of the sky and tree line that strengthens at a glance, over a dim furnished room. */
export function glass({ room, through, mirror, fitted = false, home = false, ...look }: Look & GlassOptions = {}) {
  const { wide, high, deep, floor } = room ?? { wide: 3.1, high: 3.9, deep: home ? 4.2 : 5.5, floor: 0.25 };
  const sash = !!look.map;
  const material = new SurfaceMaterial("glass", { name: "window-glass", color: 0x43566c, ...look }, shared("glass", [sash, fitted], () => glassNodes(sash, fitted)));
  return carry(material, "glass", {
    room: new Vector3(wide, high, deep), floor, home: home ? 1 : 0,
    through: new Vector3(...(through ?? (home ? [0.66, 0.69, 0.67] : [0.62, 0.70, 0.66]))), mirror: mirror ?? (home ? 0.1 : 0.13),
  });
}

/**
 * Red holds two things for each pane: how much of it is glass and not frame, in steps of 16, and the number of its window
 * from 0 to 15 in between. Odd windows are lit at night. Plain panes store the 200 of an untouched finish, which reads as all glass.
 */
const stored = () => floor(vertexColor().r.mul(255).add(0.5)).toVar() as F;
export const glassPart = () => floor(stored().div(16)).mul(16).add(8).div(200) as F;

/** Size of the window a pane belongs to, and where in it a pixel lies. Green and blue run from 0 to 1 across it and up it. */
function fit(f: Frame) {
  const across = vertexColor().g.mul(255 / 200).toVar() as F, up = vertexColor().b.mul(255 / 200).toVar() as F;
  // Metres for each step from 0 to 1, from how fast both change over the screen.
  const measure = (v: F, dx: F, dy: F) => {
    const x = v.dFdx().toVar(), y = v.dFdy().toVar(), steep = x.mul(x).add(y.mul(y)).toVar();
    return { steep, size: dx.mul(x).add(dy.mul(y)).div(steep.max(1e-16)).abs().clamp(0.2, 60).toVar() as F };
  };
  const wide = measure(across, f.dx.x as F, f.dy.x as F), high = measure(up, f.dx.y as F, f.dy.y as F);
  const own = fract(stored().div(16)).mul(16).toVar() as F;
  return { known: wide.steep.min(high.steep).greaterThan(1e-14), wide: wide.size, high: high.size, across, up, kind: floor(own.div(2)).toVar() as F, lit: fract(own.div(2)).mul(2).toVar() as F };
}

/**
 * What a porch or an eave does to a mirrored ray. x is 1 where the ray meets its ceiling and not the sky, y is 1 for a window
 * under a roof. The height picture that dims the fill light knows the top of each roof, and a ceiling lies a little below.
 */
const porch = Fn(([ray, n]: [V3, V3]) => {
  const noise = fract(interleavedGradientNoise(screenCoordinate.xy).add(frameTick.mul(0.61803))).toVar();
  // Spread along the wall, so that the edge of a porch is soft. The picture blends roof into ground within one of its cells.
  const aside = vec3(n.z, 0, n.x.negate()).mul(noise.sub(0.5).mul(0.45));
  const from = positionWorld.add(n.mul(0.45)).add(aside).toVar(), flat = ray.xz.length().max(0.15);
  const covered = (q: V3, top: F) => smoothstep(0.3, 0.6, top.sub(from.y)).mul(smoothstep(260, 200, q.sub(cameraPosition).length()));
  const first = covered(from as V3, topOver(from.xz)).toVar(), cover = first.toVar(), met = float(0).toVar();
  If(first.greaterThan(0), () => {
    for (const reach of [0.3, 0.9, 1.7, 2.7, 3.9, 5.4]) {
      const q = from.add(ray.mul(noise.mul(0.4).add(0.8).mul(reach).div(flat))).toVar(), top = topOver(q.xz).toVar();
      // The roof has to reach from the window to here. Past its edge the ray is free.
      cover.mulAssign(covered(q as V3, top as F));
      met.assign(met.max(cover.mul(smoothstep(top.sub(1.05), top.sub(0.75), q.y))));
    }
  });
  // The room behind loses light gradually, so more places along the wall count for it than for the ray.
  const along = vec3(n.z, 0, n.x.negate()).mul(0.45);
  const shade = first.add(covered(from.add(along) as V3, topOver(from.xz.add(along.xz)))).add(covered(from.sub(along) as V3, topOver(from.xz.sub(along.xz)))).div(3);
  return vec2(met, shade);
}) as unknown as (ray: V3, n: V3) => V2;

function glassNodes(sash: boolean, fitted: boolean) {
  const size = carried3("glass.room"), level = carried1("glass.floor"), mirror = carried1("glass.mirror"), through = carried3("glass.through");
  const home = carried1("glass.home").greaterThan(0.5);
  const f = wallFrame();
  const view = positionWorld.sub(cameraPosition).normalize().toVar() as V3;

  // Large panes are never quite flat, so reflections bend a little from window to window.
  const bow = (salt: number) => mx_noise_float(f.uv.mul(0.55).add(salt)).mul(0.016).add(mx_noise_float(f.uv.mul(1.7).add(salt)).mul(0.004));
  const lean = vec2(bow(3), bow(31)) as V2;
  const normal = f.n.add(f.t.mul(lean.x)).add(f.b.mul(lean.y)).normalize();
  const facing = dot(view, normal).negate().clamp(0, 1);
  const fresnel = mirror.add(mirror.oneMinus().mul(float(1).sub(facing).pow(5))).toVar();
  const ray = reflect(view, normal).toVar() as V3;
  const roof = porch(ray, f.n).toVar();
  // A ceiling is lit only by what the ground throws back.
  const sky = mix(skyline(ray), (groundGlow as unknown as V3).mul(0.2), roof.x);

  // Follow the ray into a box-shaped room and see which side it meets. Without a window to fit, rooms stand on a grid.
  const cell = vec2(f.uv.x.div(size.x), f.uv.y.sub(level).div(size.y)).toVar();
  const place = floor(cell).add(floor(dot(positionWorld, f.n)).mul(7)) as V2;
  const own = fitted ? fit(f) : undefined;
  const id = (own ? select(own.known, vec2(own.kind, own.lit.add(311)), place) : place).toVar() as V2;
  const beside = vec2(cellHash(id, 14), cellHash(id, 15)).mul(0.9).add(0.45);
  const room = (own ? select(own.known, vec3(own.wide.add(beside.x).add(beside.y), own.high.add(1.2), size.z), size) : size).toVar() as V3;
  const grid = vec3(fract(cell).mul(size.xy), 0);
  const start = own ? select(own.known, vec3(own.across.mul(own.wide).add(beside.x), own.up.mul(own.high).add(0.85), 0), grid) : grid;
  const inward = vec3(dot(view, f.t), dot(view, f.b), dot(view, f.n).negate().max(0.02)).toVar();
  // Distance along the ray to the wall it faces in each direction.
  const away = (way: F, from: F, long: F) => select(way.greaterThan(0), long.sub(from), from.negate()).div(select(way.abs().lessThan(1e-4), float(1e-4), way));
  const reach = vec3(away(inward.x, start.x, room.x), away(inward.y, start.y, room.y), away(inward.z, start.z, room.z)).toVar();
  const t = reach.x.min(reach.y).min(reach.z).toVar();
  const hit = start.add(inward.mul(t)).toVar();
  const depth = hit.z.div(room.z);
  const onBack = reach.z.lessThanEqual(t.add(1e-4));
  const onLevel = reach.y.lessThanEqual(t.add(1e-4));
  const ceiling = onLevel.and(inward.y.greaterThan(0));
  const strips = smoothstep(0.62, 0.55, fract(hit.z.div(2.4)).sub(0.5).abs().mul(2)).mul(smoothstep(0.5, 0.42, hit.x.div(room.x).sub(0.5).abs()));
  const bulb = smoothstep(0.24, 0.17, hit.xz.sub(room.xz.mul(vec2(0.5, 0.42))).length());
  const lampLine = home.select(bulb, strips);
  // By day some lamps are on deep inside. At night whole classrooms are lit or dark, and now and then one room of them differs.
  const wing = cellHash(floor(id.mul(vec2(0.34, 1))) as V2, 8);
  const byDay = cellHash(id, 5).greaterThan(home.select(float(0.72), float(0.45))).select(float(1), float(0));
  const byNight = cellHash(id, 5).greaterThan(select(wing.greaterThan(0.6), float(0.12), float(0.86))).select(float(1), float(0));
  const lampsOn = mix(byDay, own ? select(own.known, own.lit, byNight) : byNight, night).toVar();
  const warmth = home.select(cellHash(id, 9).mul(0.45), smoothstep(0.35, 0.6, cellHash(floor(id.mul(vec2(0.34, 1))) as V2, 9)));
  const lampTone = mix(vec3(1), mix(vec3(1.0, 0.72, 0.42), vec3(0.95, 0.98, 0.88), warmth), night);
  const walls = mix(vec3(0.42, 0.40, 0.37), vec3(0.34, 0.25, 0.19), cellHash(id, 3)).mul(onBack.select(float(1), float(0.8)));
  const furniture = smoothstep(0.16, 0.12, hit.y.div(room.y).sub(cellHash(floor(hit.x.mul(1.4)) as never, 6).mul(0.12)));
  // A door in the back wall, and a picture beside it.
  const within = (x: F, y: F, w: F | number, h: F | number) => smoothstep(0.02, 0, x.abs().sub(w)).mul(smoothstep(0.02, 0, y.abs().sub(h)));
  const door = within(hit.x.sub(room.x.mul(cellHash(id, 17).mul(0.6).add(0.2))) as F, hit.y as F, 0.42, 2.05);
  const picture = within(hit.x.sub(room.x.mul(cellHash(id, 18).mul(0.7).add(0.15))) as F, hit.y.sub(1.65) as F, 0.34, 0.25);
  const back = mix(mix(walls, vec3(0.2, 0.17, 0.14), picture.mul(0.7)), walls.mul(0.45), door);
  const surface = select(
    ceiling,
    vec3(0.52).add(lampLine.mul(lampsOn).mul(mix(home.select(float(0.7), float(2.2)), 5, night))),
    select(onLevel, vec3(0.10, 0.085, 0.07), select(onBack, mix(back, vec3(0.07, 0.06, 0.055), furniture), walls)),
  );
  // Daylight fades with depth, and less of it finds a way in under a porch. Lamps hold a low level deep inside.
  const open = roof.y.mul(0.55).oneMinus().toVar();
  const day = float(home.select(float(0.075), float(0.10))).mul(open).mul(depth.mul(-2.6).exp()).add(lampsOn.mul(0.020)).add(0.006);
  const inside = surface.mul(lampTone).mul(mix(day, lampsOn.mul(0.62).add(0.004), night));

  // Low-emission coatings give the mirror image a grey cast.
  const coated = mix(sky, vec3(luminance(sky)).mul(vec3(0.92, 1.03, 1.0)), home.select(float(0.25), float(0.5)));
  const rest = { roughnessNode: float(0.06), normalNode: tilted(f, lean) };
  if (!own) {
    // Roller blinds hang part way down in some rooms.
    const drop = smoothstep(0.55, 0.95, cellHash(id, 4)).mul(0.75);
    const blind = fract(cell.y).greaterThan(float(1).sub(drop));
    const seen = select(blind, vec3(0.115, 0.11, 0.098).mul(lampTone).mul(mix(open, lampsOn.mul(2).add(0.05), night)), inside).mul(through);
    const emissiveNode = mix(seen, coated, fresnel);
    // The image of the sky is worked out here, so the fill light must not add its own. The wood of a painted sash needs it.
    if (!sash) return { colorNode: vec3(0.004), emissiveNode, envNode: vec3(0), ...rest };
    // A painted sash shows glass where its picture is pale.
    const print = materialReference("map", "texture") as unknown as Node<"vec4">;
    const pane = smoothstep(0.16, 0.3, dot(print.rgb, vec3(0.333)));
    return { colorNode: print.rgb.mul(tint()).mul(pane.oneMinus()), emissiveNode: emissiveNode.mul(pane), ...rest };
  }

  // What hangs in the window: nothing, a blind part way down, or curtains drawn to the sides. Eight ways, picked by the window.
  const pick = (list: readonly number[]) => list.slice(0, -1).reduceRight((rest: F, v, i) => own.kind.lessThan(i + 0.5).select(float(v), rest) as F, float(list[list.length - 1]) as F);
  const drop = home.select(pick([0, 0, 0, 0.27, 0.5, 1, 0, 0.2]), pick([0, 0, 0, 0, 0.2, 0.36, 0.6, 0.86])).toVar();
  const drawn = home.select(pick([0, 0, 0, 0, 0, 0, 1, 1]), float(0));
  const pixel = f.pixel.max(0.001), steps = near(f, 0.012);
  // Cloth hangs a hand's breadth behind the glass, so it slides behind the frame as one walks past.
  const hung = (far: number) => vec2(own.across.mul(own.wide), own.up.mul(own.high)).add(inward.xy.div(inward.z).mul(far).clamp(-0.4, 0.4)).toVar();
  const p = hung(0.06), q = hung(0.11);
  const beyond = (x: F) => smoothstep(0, pixel, x.min(own.wide.sub(x)));
  const foot = own.high.mul(drop.oneMinus());
  const blind = smoothstep(foot.sub(pixel), foot.add(pixel), p.y).mul(beyond(p.x as F)).mul(drop.greaterThan(0.01).select(float(1), float(0))).toVar();
  const slat = fract(p.y.div(0.025));
  const slats = mix(float(0.95), smoothstep(0, 0.6, slat).mul(0.28).add(0.79).sub(smoothstep(0.86, 1, slat).mul(0.45)), steps).mul(smoothstep(0.014, 0.01, p.y.sub(foot).abs()).mul(0.2).oneMinus());
  const half = own.wide.mul(cellHash(id, 11).mul(0.1).add(0.15)).add(sin(q.y.mul(1.9).add(own.kind)).mul(0.02));
  const cloth = smoothstep(half.add(pixel), half.sub(pixel), q.x.min(own.wide.sub(q.x))).mul(beyond(q.x as F)).mul(drawn).toVar();
  const folds = sin(q.x.mul(2 * Math.PI / 0.085).add(sin(q.x.mul(23)).mul(0.9))).mul(near(f, 0.045)).mul(0.17).add(0.83);
  const dye = pick([0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 0.68, 0.5]);
  const blindTone = mix(vec3(0.78, 0.765, 0.72), vec3(0.70, 0.66, 0.57), cellHash(id, 12)).mul(slats);
  const hangs = mix(vec3(dye).mul(mix(vec3(1, 0.96, 0.88), vec3(0.86, 0.93, 1), cellHash(id, 13))).mul(folds), blindTone, blind).mul(through).toVar();
  const cover = blind.max(cloth).toVar();
  // Cloth takes the light of the sky from outside, and by night that of the lamp behind it. The sun is added like on any wall.
  const glow = mix(vec3(0.84, 0.88, 0.98).mul(zenith).mul(open), lampTone.mul(lampsOn.mul(0.3)).add(0.006), night);
  const seen = mix(inside.mul(through), hangs.mul(glow), cover);
  return { colorNode: hangs.mul(cover).mul(fresnel.oneMinus()).add(0.004), emissiveNode: mix(seen, coated, fresnel), envNode: vec3(0), ...rest };
}
