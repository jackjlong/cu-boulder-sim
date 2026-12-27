import { Box3, type Camera, Group, Object3D, Vector3 } from "three";
import { boardFaces, bowlSigns, ribbons, southBoard } from "./boards.ts";
import { eastClub } from "./club.ts";
import { farBowl } from "./far.ts";
import { furniture, rampMesh, turfMesh } from "./field.ts";
import { finishes } from "./finish.ts";
import { Kit } from "./kit.ts";
import type { P2 } from "./plan.ts";
import { Signs } from "./screens.ts";
import { championsFan, clubSeats, lowerTier, northStand, upperTier } from "./stands.ts";
import { plaza } from "./plaza.ts";
import { aprons, gateSigns, streetWall, underTier } from "./street.ts";
import { masts, westPavingMesh, westSuites } from "./suites.ts";
import { concourseSigns, signFrames } from "./wayfinding.ts";

type Elevation = (x: number, z: number) => number;
const flat = ["turf", "bank", "plaza", "paving", "asphalt", "mulch"];

/** The steps that build the near version. The game does one in each frame while the walker comes closer. */
const nearParts = (kit: Kit, ground: Elevation, outline: readonly P2[]): [string, () => void][] => [
  ["field", () => (turfMesh(kit), furniture(kit), rampMesh(kit))],
  ["lower tier", () => lowerTier(kit)],
  ["upper tier", () => upperTier(kit)],
  ["club chairs", () => clubSeats(kit)],
  ["north stands", () => (northStand(kit), championsFan(kit))],
  ["street wall", () => (streetWall(kit), aprons(kit, ground), plaza(kit, ground))],
  ["concourse", () => (underTier(kit), signFrames(kit))],
  ["south board", () => southBoard(kit)],
  ["east club", () => eastClub(kit)],
  ["west suites", () => (westSuites(kit), westPavingMesh(kit))],
  ["masts", () => masts(kit)],
];

/** Field, seating and everything built round it, near and far. The renderer calls `update` by itself, as for three's own LOD. */
export class Bowl extends Object3D {
  readonly isLOD = true;
  autoUpdate = true;
  readonly far: Group;
  near?: Group;
  /** Triangles of every part of the near version. */
  readonly parts: Record<string, number> = {};
  /** Holds the near version at 0 and the far one at 1. For tests of the picture. */
  hold?: 0 | 1;
  private readonly box = new Box3(new Vector3(255, -21, -205), new Vector3(453, 30, 37));
  private readonly kit = new Kit();
  private readonly steps: [string, () => void][];

  constructor(ground: Elevation, outline: readonly P2[]) {
    super();
    this.name = "folsom-field";
    this.steps = nearParts(this.kit, ground, outline);
    const kit = new Kit(true);
    farBowl(kit, ground);
    this.far = this.finish(kit, "folsom-far");
  }

  private finish(kit: Kit, name: string) {
    const group = kit.meshes(finishes(), name, { flat });
    // Keeps the campus from joining these to its other meshes, which would undo the two versions.
    for (const mesh of group.children) mesh.renderOrder = 0.001;
    this.add(group);
    return group;
  }

  /** Do the next step of the near version, or all that are left. */
  ready(all = true) {
    while (!this.near) {
      const step = this.steps.shift();
      if (step) {
        const before = this.kit.triangles;
        step[1]();
        this.parts[step[0]] = this.kit.triangles - before;
      } else {
        this.near = this.finish(this.kit, "folsom");
        this.kit.buckets.clear();
      }
      if (!all) return;
    }
  }

  update(camera: Camera) {
    const away = this.box.distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld));
    if (!this.near && away < 300) this.ready(away < 150);
    // A little slack, so standing at the line does not switch to and fro.
    const near = !!this.near && (this.hold === undefined ? away < (this.near.visible ? 155 : 140) : this.hold === 0);
    if (this.near) this.near.visible = near;
    this.far.visible = !near;
  }
}
const eye = new Vector3();

/** Signs and lit boards, the same at every distance. */
export function bowlPictures() {
  const group = new Group();
  const signs = new Signs("stadium-signs", 2048);
  boardFaces(signs, group);
  gateSigns(signs);
  bowlSigns(signs);
  ribbons(group);
  signs.finish(group);
  concourseSigns(group);
  return group;
}
