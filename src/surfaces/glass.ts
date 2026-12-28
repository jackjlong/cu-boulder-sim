import { cameraPosition, dot, float, floor, fract, luminance, materialReference, mix, mx_noise_float, positionWorld, reflect, select, smoothstep, vec2, vec3 } from "three/tsl";
import { cellHash, tilted, wallFrame, type F, type V2, type V3 } from "./frame.ts";
import { Vector3, type Node } from "three/webgpu";
import { SurfaceMaterial, carried1, carried3, carry, shared, tint, type Look } from "./material.ts";
import { night, skyline } from "./sky.ts";

export type GlassOptions = {
  /** Room behind the window in metres. `floor` is the world height of any one floor level. */
  room?: { wide: number; high: number; deep: number; floor: number };
  /** Light that gets through, 0 to 1 for red, green and blue. */
  through?: [number, number, number];
  /** Share of light mirrored when seen straight on. Coated double glazing is about 0.12. */
  mirror?: number;
};

/** Window glass: a mirror of the sky and tree line that strengthens at a glance, over a dim furnished room. */
export function glass({ room, through, mirror, ...look }: Look & GlassOptions = {}) {
  const { wide, high, deep, floor } = room ?? { wide: 3.1, high: 3.9, deep: 5.5, floor: 0.25 };
  const sash = !!look.map;
  const material = new SurfaceMaterial("glass", { name: "window-glass", color: 0x43566c, ...look }, shared("glass", sash, () => glassNodes(sash)));
  return carry(material, "glass", { room: new Vector3(wide, high, deep), floor, through: new Vector3(...(through ?? [0.62, 0.70, 0.66])), mirror: mirror ?? 0.13 });
}

function glassNodes(sash: boolean) {
  const size = carried3("glass.room"), level = carried1("glass.floor"), mirror = carried1("glass.mirror");
  const f = wallFrame();
  const view = positionWorld.sub(cameraPosition).normalize().toVar() as V3;

  // Large panes are never quite flat, so reflections bend a little from window to window.
  const bow = (salt: number) => mx_noise_float(f.uv.mul(0.55).add(salt)).mul(0.016).add(mx_noise_float(f.uv.mul(1.7).add(salt)).mul(0.004));
  const lean = vec2(bow(3), bow(31)) as V2;
  const normal = f.n.add(f.t.mul(lean.x)).add(f.b.mul(lean.y)).normalize();
  const facing = dot(view, normal).negate().clamp(0, 1);
  const fresnel = mirror.add(mirror.oneMinus().mul(float(1).sub(facing).pow(5)));
  const sky = skyline(reflect(view, normal) as V3);

  // Follow the ray into a box-shaped room and see which side it meets.
  const cell = vec2(f.uv.x.div(size.x), f.uv.y.sub(level).div(size.y)).toVar();
  const id = floor(cell).add(floor(dot(positionWorld, f.n)).mul(7)) as V2;
  const start = vec3(fract(cell).mul(size.xy), 0);
  const inward = vec3(dot(view, f.t), dot(view, f.b), dot(view, f.n).negate().max(0.02)).toVar();
  // Distance along the ray to the wall it faces in each direction.
  const away = (way: F, from: F, long: F) => select(way.greaterThan(0), long.sub(from), from.negate()).div(select(way.abs().lessThan(1e-4), float(1e-4), way));
  const reach = vec3(away(inward.x, start.x, size.x), away(inward.y, start.y, size.y), away(inward.z, start.z, size.z)).toVar();
  const t = reach.x.min(reach.y).min(reach.z).toVar();
  const hit = start.add(inward.mul(t)).toVar();
  const depth = hit.z.div(size.z);
  const onBack = reach.z.lessThanEqual(t.add(1e-4));
  const onLevel = reach.y.lessThanEqual(t.add(1e-4));
  const ceiling = onLevel.and(inward.y.greaterThan(0));
  const lampLine = smoothstep(0.62, 0.55, fract(hit.z.div(2.4)).sub(0.5).abs().mul(2)).mul(smoothstep(0.5, 0.42, hit.x.div(size.x).sub(0.5).abs()));
  // By day some lamps are on deep inside. At night whole classrooms are lit or dark, and now and then one room of them differs.
  const wing = cellHash(floor(id.mul(vec2(0.34, 1))) as V2, 8);
  const lampsOn = cellHash(id, 5).greaterThan(mix(float(0.45), select(wing.greaterThan(0.6), float(0.12), float(0.86)), night)).select(float(1), float(0)).toVar();
  const lampTone = mix(vec3(1), mix(vec3(1.0, 0.72, 0.42), vec3(0.95, 0.98, 0.88), smoothstep(0.35, 0.6, cellHash(floor(id.mul(vec2(0.34, 1))) as V2, 9))), night);
  const walls = mix(vec3(0.42, 0.40, 0.37), vec3(0.34, 0.25, 0.19), cellHash(id, 3));
  const furniture = smoothstep(0.16, 0.12, hit.y.div(size.y).sub(cellHash(floor(hit.x.mul(1.4)) as never, 6).mul(0.12)));
  const surface = select(
    ceiling,
    vec3(0.52).add(lampLine.mul(lampsOn).mul(5)),
    select(onLevel, vec3(0.10, 0.085, 0.07), mix(walls, vec3(0.07, 0.06, 0.055), select(onBack, furniture, float(0)))),
  );
  // Daylight fades with depth. Lamps hold a low level deep inside.
  const day = float(0.10).mul(depth.mul(-2.6).exp()).add(lampsOn.mul(0.020)).add(0.006);
  const inside = surface.mul(lampTone).mul(mix(day, lampsOn.mul(0.62).add(0.004), night));
  // Roller blinds hang part way down in some rooms.
  const drop = smoothstep(0.55, 0.95, cellHash(id, 4)).mul(0.75);
  const blind = fract(cell.y).greaterThan(float(1).sub(drop));
  const seen = select(blind, vec3(0.115, 0.11, 0.098).mul(lampTone).mul(mix(float(1), lampsOn.mul(2).add(0.05), night)), inside).mul(carried3("glass.through"));

  // Low-emission coatings give the mirror image a grey cast.
  const coated = mix(sky, vec3(luminance(sky)).mul(vec3(0.92, 1.03, 1.0)), 0.5);
  const emissiveNode = mix(seen, coated, fresnel);
  const rest = { roughnessNode: float(0.06), normalNode: tilted(f, lean) };
  // The image of the sky is worked out here, so the fill light must not add its own. The wood of a painted sash needs it.
  if (!sash) return { colorNode: vec3(0.004), emissiveNode, envNode: vec3(0), ...rest };
  // A painted sash shows glass where its picture is pale.
  const print = materialReference("map", "texture") as unknown as Node<"vec4">;
  const pane = smoothstep(0.16, 0.3, dot(print.rgb, vec3(0.333)));
  return { colorNode: print.rgb.mul(tint()).mul(pane.oneMinus()), emissiveNode: emissiveNode.mul(pane), ...rest };
}
