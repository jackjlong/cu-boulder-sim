import { CylinderGeometry, Group, LOD, Mesh, PerspectiveCamera, PlaneGeometry, type Camera, type Material } from "three";
import { lettering } from "../masonry.ts";
import type { Elevation, Site } from "../site.ts";
import { buildGrounds, gradeLeeds, walkLeeds } from "./grounds.ts";
import { Kit } from "./kit.ts";
import { buildKoelbel } from "./koelbel.ts";
import { gameFinishes, type Finishes } from "./materials.ts";
import { axis } from "./openings.ts";
import { buildRustandy, tower } from "./rustandy.ts";
import { buildWing } from "./wing.ts";

// Leeds School of Business: the Koelbel Building of 1970 and 2007, and the Rustandy Building of 2021.

export const koelbelId = 136249436;
export const rustandyId = 1000962570;

/** Full detail within this many metres of the middle of the building. */
const NEAR = 185;

/** Shows the light copy from far away. Shadow cameras leave the choice alone. */
class Distant extends LOD {
  override update(camera: Camera) {
    if (camera instanceof PerspectiveCamera) super.update(camera);
  }
}
/** A light copy needs materials of its own, or merging would join it to the full model. */
const copies = (finishes: Finishes): Finishes => {
  const made = new Map<Material, Material>();
  return Object.fromEntries(
    Object.entries(finishes).map(([name, material]) => {
      if (!made.has(material)) made.set(material, material.clone());
      return [name, made.get(material)!];
    }),
  );
};
function distant(name: string, x: number, z: number, near: Group, far: Group) {
  const lod = new Distant();
  lod.name = name + "-detail";
  lod.position.set(x, 0, z);
  for (const group of [near, far]) group.position.set(-x, 0, -z);
  lod.addLevel(near, 0);
  lod.addLevel(far, NEAR, 0.06);
  far.visible = false;
  const group = new Group();
  group.name = name;
  group.add(lod);
  return group;
}

export function createLeeds(finishes: Finishes = gameFinishes()) {
  const [near, far] = [true, false].map((fine) => {
    const k = new Kit(fine);
    buildKoelbel(k);
    buildWing(k);
    buildRustandy(k);
    return { triangles: k.triangles, group: k.finish(fine ? "leeds-near" : "leeds-far", fine ? finishes : copies(finishes)) };
  });
  names(near.group);
  const group = distant("leeds-koelbel", axis, 325, near.group, far.group);
  group.userData.triangles = [near.triangles, far.triangles];
  return group;
}

/** The two carved and mounted names. */
function names(group: Group) {
  const carved = new Mesh(new CylinderGeometry(4.232, 4.232, 0.6, 32, 1, true, -0.42, 0.84).translate(axis, -0.52, 376.6), lettering("KOELBEL", "#6d6152", null, 768, 104));
  group.add(carved);
  const ink = lettering("RUSTANDY", "#1d1b1a", null, 1024, 118, 92);
  for (const s of [-1, 1]) {
    const sign = new Mesh(new PlaneGeometry(4.4, 0.55), ink);
    sign.rotation.y = (s * Math.PI) / 2;
    sign.position.set(s < 0 ? tower.x0 - 0.1 : tower.x1 + 0.1, -6.24, 270.8);
    group.add(sign);
  }
  for (const mesh of group.children.slice(-3)) {
    mesh.name = "leeds-name";
    mesh.renderOrder = 1;
    mesh.receiveShadow = true;
  }
}

export function createLeedsGrounds(ground: Elevation, finishes: Finishes = gameFinishes()) {
  const near = new Kit(true);
  const { low, high } = buildGrounds(near, ground);
  const far = new Kit(false);
  buildGrounds(far, ground);
  const triangles = [near.triangles, far.triangles];
  const group = distant("leeds-grounds", 603, 310, near.finish("leeds-grounds-near", finishes), far.finish("leeds-grounds-far", copies(finishes)));
  group.userData.triangles = triangles;
  return { group, low, high };
}

export const leedsSite: Site = {
  name: "Leeds School of Business",
  footprints: [koelbelId, rustandyId],
  grade: gradeLeeds,
  walk: walkLeeds,
  // The south steps, the west court and terrace, and the passage under the bridge.
  clear: [
    [627.26, 636.46, 376, 404],
    [588, 612, 252, 372],
    [606, 654, 246, 280],
  ],
  clearPlanted: [
    // The west lawn is open in the aerial and in both west photographs.
    [535, 612, 228, 352],
    // Rustandy's east court.
    [645, 676, 258, 290],
  ],
  props: (ground) => createLeedsGrounds(ground),
  build: () => ({ group: createLeeds() }),
};
