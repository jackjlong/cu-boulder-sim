import type { HallSite } from "../../kit/index.ts";
import { dlc } from "../dlc.ts";
import { engineeringNorth } from "../engineeringNorth.ts";
import { engineeringSouth } from "../engineeringSouth.ts";
import { engineeringTower } from "../engineeringTower.ts";
import { engineeringWest } from "../engineeringWest.ts";
import { itll } from "../itll.ts";

// The Engineering Center and the east side of Main Campus.
export const engineering: readonly HallSite[] = [engineeringTower, engineeringWest, engineeringNorth, engineeringSouth, itll, dlc];
