import neighbors from "../../../../../data/processed/boulder/main-campus/core/neighbors.json" with { type: "json" };
import coreData from "../../../../../data/processed/boulder/main-campus/core/buildings.json" with { type: "json" };

/** Surveyed OSM footprints for the historic core. Rings are [east, south] meters. */
export interface CoreBuilding {
  id: string;
  name: string;
  role: "norlin" | "old-main" | "macky" | "umc" | "hall";
  levels: number | null;
  material: string | null;
  roof: string | null;
  entrances: { x: number; z: number; kind: string }[];
  ring: [number, number][];
}

/** Where the map shows a building and people walk: under the bridge of the third floor between Visual Arts and the museum, and under the open arches of the UMC's south terrace. */
const open: Record<string, (ring: CoreBuilding["ring"]) => CoreBuilding["ring"]> = {
  "Visual Arts Complex": (ring) => ring.filter(([x]) => x < 55),
  "University Memorial Center": (ring) => ring.flatMap(([x, z]) => (x === -60.56 ? [[x, z], [-59.15, 238.77], [-59.16, 235.57], [-24.21, 235.42], [-24.2, 238.62]] : [[x, z]])),
};

export const coreBuildings = ([...coreData.buildings, ...neighbors.buildings] as CoreBuilding[]).map((b) => (open[b.name] ? { ...b, ring: open[b.name](b.ring) } : b));
