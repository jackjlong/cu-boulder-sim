import { sigmaNu } from "./halls/sigmaNu.ts";
import { farWestAnnex, northAnnex, westAnnex, westCoastAnnex } from "./halls/sigmaNuAnnexes.ts";
import { visualArts } from "./halls/visualArts.ts";
import { south } from "./halls/lists/south.ts";
import { west } from "./halls/lists/west.ts";
import type { Site } from "./site.ts";
import { baker } from "./halls/baker.ts";
import { hale } from "./halls/hale.ts";
import { engineering } from "./halls/lists/engineering.ts";
import { housing } from "./halls/lists/housing.ts";
import { hill } from "./halls/lists/hill.ts";
import { kittredge } from "./halls/lists/kittredge.ts";
import { quad } from "./halls/lists/quad.ts";
import { science } from "./halls/lists/science.ts";

/** Halls built with the kit. A hall listed here takes its footprint over from the older builders. */
export const halls: readonly Site[] = [hale, baker, ...engineering, ...kittredge, ...housing, ...science, ...quad, ...west, ...hill, visualArts, ...south, sigmaNu, northAnnex, westAnnex, farWestAnnex, westCoastAnnex];
