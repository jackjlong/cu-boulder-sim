import type { Site } from "../../site.ts";
import { hellems } from "../hellems.ts";
import { henderson } from "../henderson.ts";
import { macky } from "../macky.ts";
import { mckenna } from "../mckenna.ts";
import { norlin } from "../norlin.ts";
import { oldMain } from "../oldMain.ts";
import { universityTheatre } from "../universityTheatre.ts";
import { woodbury } from "../woodbury.ts";

/** The halls around the Norlin Quad. */
export const quad: Site[] = [norlin, oldMain, macky, hellems, universityTheatre, woodbury, henderson, mckenna];
