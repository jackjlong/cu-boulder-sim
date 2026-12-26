import type { HallSite } from "../../kit/index.ts";
import { duane, gamowTower } from "../duane.ts";
import { duaneD } from "../duaneD.ts";
import { jila, jilaTower } from "../jila.ts";

/** The science halls along Colorado Avenue and the recreation buildings north of them. */
export const science: HallSite[] = [duane, gamowTower, duaneD, jila, jilaTower];
