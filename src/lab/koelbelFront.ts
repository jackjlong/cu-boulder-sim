import { Color, Group, InstancedMesh, Mesh, MeshStandardMaterial, type Material } from "three/webgpu";
import { createKoelbel } from "../koelbel.ts";
import { palette } from "../look.ts";
import { tile } from "../surfaces/roof.ts";
import { glass } from "../surfaces/glass.ts";
import { limestone } from "../surfaces/limestone.ts";
import { metal } from "../surfaces/metal.ts";
import { campusMix, koelbelMix, sandstone, stonePanels } from "../surfaces/stone.ts";

/** The game's own Koelbel, unchanged in shape, wearing the new surfaces. */
export function koelbelFront(ground: (x: number, z: number) => number) {
  // createKoelbel borrows its finishes from the core campus by mesh name.
  const lenders = new Group();
  for (const name of ["sandstone-walls", "terracotta-roofs", "limestone-trim"]) {
    const material = new MeshStandardMaterial({ color: 0xffffff });
    material.name = name;
    const mesh = new Mesh(undefined, material);
    mesh.name = name;
    lenders.add(mesh);
  }
  const building = createKoelbel(ground, lenders);

  const front = sandstone({ mix: koelbelMix });
  const wing = sandstone({ mix: campusMix });
  const dome = tile({ around: { x: 631.92, y: 14.11, z: 355.7, radius: 3.72 } });
  const trim = limestone();
  const swaps = new Map<Material, Material>();
  const byColour = new Map<string, Material>([
    [new Color(0xbdb3a3).getHexString(), limestone({ color: 0xbfb5a2 })],
    [new Color(palette.glass).getHexString(), glass()],
    [new Color(palette.ink).getHexString(), metal()],
    [new Color(0x33291f).getHexString(), metal({ color: 0x4a3228, roughness: 0.55, metalness: 0.1 })],
    [new Color(0x55565a).getHexString(), limestone({ color: 0x5f605f })],
    [new Color(0xcfa884).getHexString(), limestone({ color: 0xe3bd8d })],
    [new Color(0x7a4335).getHexString(), stonePanels()],
  ]);
  const roofs: Mesh[] = [];
  building.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const old = child.material as MeshStandardMaterial;
    if (child.name === "koelbel-roof") roofs.push(child);
    let next = swaps.get(old);
    if (!next) {
      if (old.name === "sandstone-walls") next = old.color.b > 0.9 ? front : wing;
      else if (old.name === "limestone-trim") next = trim;
      else if (old.name === "terracotta-roofs") next = tile();
      else next = old.map ? old : byColour.get(old.color.getHexString());
      if (!next) throw new Error("No surface for " + (old.name || old.color.getHexString()));
      swaps.set(old, next);
    }
    child.material = next;
    if (child instanceof InstancedMesh) child.frustumCulled = false;
  });
  // The last roof mesh is the shell of the dome.
  roofs.at(-1)!.material = dome;
  return building;
}
