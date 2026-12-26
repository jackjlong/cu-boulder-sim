import type { HallSite } from "../../kit/index.ts";
import { carlson } from "../carlson.ts";
import { clareSmall } from "../clareSmall.ts";
import { duane, gamowTower } from "../duane.ts";
import { duaneD } from "../duaneD.ts";
import { gold } from "../gold.ts";
import { jila, jilaTower } from "../jila.ts";
import { muenzinger } from "../muenzinger.ts";
import { porter } from "../porter.ts";
import { recCenter, recHalls } from "../recCenter.ts";

/** The science halls along Colorado Avenue and the recreation buildings north of them. */
export const science: HallSite[] = [duane, gamowTower, duaneD, jila, jilaTower, muenzinger, gold, porter, carlson, clareSmall, recCenter, recHalls];
