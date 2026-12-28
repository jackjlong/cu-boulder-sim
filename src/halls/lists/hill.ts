import type { Site } from "../../site.ts";
import { alphaChiOmega } from "../alphaChiOmega.ts";
import { chiPsi } from "../chiPsi.ts";
import { kappaAlphaTheta } from "../kappaAlphaTheta.ts";
import { piKappaAlpha } from "../piKappaAlpha.ts";

/** The fraternity and sorority houses on University Hill, apart from Sigma Nu. */
export const hill: Site[] = [
  chiPsi,
  kappaAlphaTheta,
  alphaChiOmega,
  piKappaAlpha,
];
