import type { Site } from "../../site.ts";
import { artMuseum } from "../artMuseum.ts";
import { atlas } from "../atlas.ts";
import { engagementCenter } from "../case.ts";
import { continuingEducation } from "../continuingEducation.ts";
import { environmentalDesign } from "../environmentalDesign.ts";
import { imig } from "../imig.ts";
import { informationScience } from "../informationScience.ts";
import { regent } from "../regent.ts";
import { umc } from "../umc.ts";
import { universityClub } from "../universityClub.ts";
import { westEnergyPlant } from "../westEnergyPlant.ts";

/** Halls south of Norlin Library. */
export const south: readonly Site[] = [umc, regent, atlas, artMuseum, engagementCenter, imig, environmentalDesign, continuingEducation, universityClub, westEnergyPlant, informationScience];
