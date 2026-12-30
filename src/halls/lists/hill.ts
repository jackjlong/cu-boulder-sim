import type { Site } from "../../site.ts";
import { alphaPhi } from "../alphaPhi.ts";
import { chiPsi } from "../chiPsi.ts";
import { kappaKappaGamma } from "../kappaKappaGamma.ts";
import { deltaGamma } from "../deltaGamma.ts";
import { thetaXi } from "../thetaXi.ts";
import { kappaAlphaTheta } from "../kappaAlphaTheta.ts";
import { phiKappaPsi } from "../phiKappaPsi.ts";
import { piBetaPhi } from "../piBetaPhi.ts";
import { sigmaAlphaEpsilon } from "../sigmaAlphaEpsilon.ts";

/** The fraternity and sorority houses on University Hill, apart from Sigma Nu. */
export const hill: Site[] = [
  chiPsi,
  alphaPhi,
  kappaKappaGamma,
  deltaGamma,
  thetaXi,
  kappaAlphaTheta,
  phiKappaPsi,
  piBetaPhi,
  sigmaAlphaEpsilon,
];
