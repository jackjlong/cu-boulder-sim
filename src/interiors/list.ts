import { leeds } from "../leeds/interior/index.ts";
import type { Interior } from "./interior.ts";

/** Every building that can be entered. Add a building with one line. */
export const interiors: readonly Interior[] = [leeds];

const plans = interiors.flatMap(({ plan }) => plan);
/** True inside any building that can be entered. */
export const underRoof = (x: number, z: number) =>
  plans.some(([west, east, north, south]) => x > west && x < east && z > north && z < south);
