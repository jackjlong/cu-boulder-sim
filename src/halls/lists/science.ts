import type { HallSite } from "../../kit/index.ts";
import { benson } from "../benson.ts";
import { carlson } from "../carlson.ts";
import { cires } from "../cires.ts";
import { clareSmall } from "../clareSmall.ts";
import { duane, gamowTower } from "../duane.ts";
import { duaneD } from "../duaneD.ts";
import { gold } from "../gold.ts";
import { jila, jilaTower } from "../jila.ts";
import { mathematics } from "../mathematics.ts";
import { muenzinger } from "../muenzinger.ts";
import { porter } from "../porter.ts";
import { recCenter, recHalls } from "../recCenter.ts";
import { wardenburg } from "../wardenburg.ts";

/** The science halls along Colorado Avenue and the recreation buildings north of them. */
export const science: HallSite[] = [duane, gamowTower, duaneD, jila, jilaTower, muenzinger, gold, porter, carlson, clareSmall, recCenter, recHalls, benson, mathematics, cires, wardenburg];
