import { DoubleSide, Group, Mesh, MeshBasicMaterial, type Object3D } from "three";
import { BufferAttribute, BufferGeometry } from "three";
import { SHADE_LAYER } from "../surfaces/trees/forest.ts";
import { ART_SIZE, Builder, geometryOf } from "./build.ts";
import type { P3 } from "./collider.ts";
import { createDoor, type DoorSpec } from "./doors.ts";
import type { Rooms } from "./interior.ts";
import { artMaterial, RoomLight, roomMaterials, useGrid, type GridBox } from "./surface.ts";

/** How far behind walls and ceilings their second shadow caster stands, in metres. */
const SKIN = 0.2;

/** What a building's own code hands over once its surfaces are collected. */
export interface Plans {
  builder: Builder;
  grid: GridBox;
  /** Pictures from the baker. */
  light: { light: string; grid: string; mirrors: string };
  doors?: readonly { spec: DoorSpec; leaf(b: Builder, width: number): void }[];
  /** Sections that can be seen from a point. Without it, all are drawn. */
  sees?: (x: number, y: number, z: number) => ReadonlySet<string> | undefined;
  /** Called with the eye before each frame. */
  show?: Rooms["show"];
  animate?: Rooms["animate"];
  /** Extra moving things, such as people. */
  extras?: readonly Object3D[];
}

/** Turn collected surfaces into meshes: a handful of draws for each part of the building. */
export function* assemble({ builder, grid, light, doors = [], sees, show, animate, extras = [] }: Plans): Generator<void, Rooms> {
  const group = new Group();
  // Doors are drawn like furniture, but each leaf keeps its own mesh.
  const leaves = doors.map(({ spec, leaf }) => {
    const own = builder.enter("door", [0, 1, 0, 1, 0, 1]);
    builder.sections.pop();
    return { spec, own, draw: (width: number) => leaf(builder, width) };
  });
  const drawn = new Map<number, (typeof leaves)[number]["own"]>();
  leaves.forEach(({ spec, own, draw }, i) => {
    builder.resume(own);
    draw(spec.width / (spec.leaves ?? 1));
    drawn.set(i, own);
  });
  builder.pack();
  yield;
  const room = new RoomLight(grid);
  room.load(light).catch((cause: unknown) => console.warn("Room light is missing", cause));
  const materials = roomMaterials(builder.skins, room, builder.sections);
  const parts = new Map<string, Object3D[]>();
  const shade: number[] = [];
  let art: ReturnType<typeof artMaterial> | undefined;
  if (builder.arts.length) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = ART_SIZE;
    const ctx = canvas.getContext("2d")!;
    for (const { x, y, wide, high, draw } of builder.arts) {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, wide, high);
      ctx.clip();
      draw(ctx, wide, high);
      ctx.restore();
    }
    art = artMaterial(canvas);
  }
  yield;
  for (const [i, section] of builder.sections.entries()) {
    const own: Object3D[] = parts.get(section.name) ?? [];
    parts.set(section.name, own);
    const put = (soup: typeof section.lit, material: Mesh["material"], uv: boolean) => {
      if (!soup.position.length) return;
      const mesh = new Mesh(geometryOf(soup, uv), material);
      mesh.receiveShadow = true;
      mesh.name = section.name;
      group.add(mesh);
      own.push(mesh);
      return mesh;
    };
    for (const v of section.lit.position) shade.push(v);
    for (const v of section.loose.position) shade.push(v);
    put(section.lit, materials.lit[i], true);
    put(section.loose, materials.loose, false);
    yield;
    const glass = put(section.glass, materials.pane, false);
    if (glass) {
      glass.renderOrder = 2;
      glass.receiveShadow = false;
    }
    if (art) put(section.art, art, true);
    yield;
  }
  // The sun's shadow starts a little behind its caster, so light crept in where walls and ceilings meet. A second skin
  // behind each of them closes that gap, and reaches past its edges to overlap the next one. Windows keep their holes in
  // it. Floors need none.
  for (const { first, count, section, u, v } of builder.charts) {
    const { position, normal } = section.lit;
    if (normal[first * 3 + 1] > 0.5) continue;
    const along = (way: P3, i: number) => position[i] * way[0] + position[i + 1] * way[1] + position[i + 2] * way[2];
    const ends = [u, v].map((way) => {
      let [low, high] = [Infinity, -Infinity];
      for (let i = first * 3; i < (first + count) * 3; i += 3) {
        low = Math.min(low, along(way, i));
        high = Math.max(high, along(way, i));
      }
      return { way, low, high };
    });
    for (let i = first * 3; i < (first + count) * 3; i += 3) {
      const push = ends.map(({ way, low, high }) => {
        const at = along(way, i);
        return at < low + 1e-3 ? -SKIN : at > high - 1e-3 ? SKIN : 0;
      });
      for (let k = 0; k < 3; k++) shade.push(position[i + k] - normal[i + k] * SKIN + u[k] * push[0] + v[k] * push[1]);
    }
  }
  // One simple shape throws all the shadows. Only the sun sees it.
  const caster = new BufferGeometry();
  caster.setAttribute("position", new BufferAttribute(new Float32Array(shade), 3));
  const dark = new Mesh(caster, new MeshBasicMaterial({ side: DoubleSide }));
  dark.layers.set(SHADE_LAYER);
  dark.castShadow = true;
  dark.name = "room-shade";
  group.add(dark);

  const moving = leaves.map(({ spec }, i) =>
    createDoor(spec, () => {
      const leaf = new Group();
      const own = drawn.get(i)!;
      const body = new Mesh(geometryOf(own.loose, false), materials.loose);
      body.receiveShadow = body.castShadow = true;
      leaf.add(body);
      if (own.glass.position.length) {
        const pane = new Mesh(geometryOf(own.glass, false), materials.pane);
        pane.renderOrder = 2;
        leaf.add(pane);
      }
      return leaf;
    }),
  );
  for (const door of moving) group.add(door.group);
  for (const extra of extras) group.add(extra);
  group.name = "rooms";
  return {
    group,
    shapes: builder.shapes,
    light: () => useGrid(room),
    show(x, y, z) {
      show?.(x, y, z);
      const seen = sees?.(x, y, z);
      for (const [name, meshes] of parts) for (const mesh of meshes) mesh.visible = !seen || seen.has(name);
    },
    animate(seconds, dt, feet, locked) {
      for (const door of moving) door.update(feet, dt, locked);
      animate?.(seconds, dt, feet, locked);
    },
  };
}
