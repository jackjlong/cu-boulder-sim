import { uniform } from "three/tsl";
import { exposure } from "../surfaces/pipeline.ts";

/** How much brighter the picture gets once the eye is used to a room. */
const ROOM_GAIN = 1.25;

const outdoors = exposure.value;
/** 0 in the open, 1 indoors. */
export const indoorShare = uniform(0);

/** Set the exposure for a camera that is `share` of the way from daylight to room light. */
export function adapt(share: number) {
  indoorShare.value = share;
  exposure.value = outdoors * (1 + (ROOM_GAIN - 1) * share);
}
