import type { Site } from "../../site.ts";
import { chiPsi } from "../chiPsi.ts";
import { kappaAlphaTheta } from "../kappaAlphaTheta.ts";
import { piBetaPhi } from "../piBetaPhi.ts";
import { sigmaAlphaEpsilon } from "../sigmaAlphaEpsilon.ts";

/** The fraternity and sorority houses on University Hill, apart from Sigma Nu. */
export const hill: Site[] = [
  chiPsi,
  kappaAlphaTheta,
  piBetaPhi,
  sigmaAlphaEpsilon,
];
