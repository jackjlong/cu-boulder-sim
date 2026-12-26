import type { HallSite } from "../../kit/index.ts";
import { dlc } from "../dlc.ts";
import { ehsc } from "../ehsc.ts";
import { energyPlant } from "../energyPlant.ts";
import { engineeringNorth } from "../engineeringNorth.ts";
import { engineeringSouth } from "../engineeringSouth.ts";
import { engineeringTower } from "../engineeringTower.ts";
import { engineeringWest } from "../engineeringWest.ts";
import { eventsCenter } from "../eventsCenter.ts";
import { folsomBikeStation } from "../folsomBikeStation.ts";
import { groundsRecycling } from "../groundsRecycling.ts";
import { itll } from "../itll.ts";
import { miramontesBaca } from "../miramontesBaca.ts";
import { policeParking } from "../policeParking.ts";
import { practiceFacility } from "../practiceFacility.ts";
import { regentAutoPark } from "../regentAutoPark.ts";
import { ticketBuilding } from "../ticketBuilding.ts";

// The Engineering Center and the east side of Main Campus.
export const engineering: readonly HallSite[] = [
  engineeringTower, engineeringWest, engineeringNorth, engineeringSouth, itll, dlc, eventsCenter, practiceFacility, energyPlant,
  regentAutoPark, policeParking, ehsc, groundsRecycling, miramontesBaca, folsomBikeStation, ticketBuilding,
];
