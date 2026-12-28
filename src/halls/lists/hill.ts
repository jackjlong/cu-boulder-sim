import type { Site } from "../../site.ts";
import { chiPsi } from "../chiPsi.ts";
import { gammaPhiBeta } from "../gammaPhiBeta.ts";
import { kappaAlphaTheta } from "../kappaAlphaTheta.ts";
import { piBetaPhi } from "../piBetaPhi.ts";

/** The fraternity and sorority houses on University Hill, apart from Sigma Nu. */
export const hill: Site[] = [
  chiPsi,
  gammaPhiBeta,
  kappaAlphaTheta,
  piBetaPhi,
];
