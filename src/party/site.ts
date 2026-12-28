import type { Site } from "../site.ts";
import { createYard, type Yard } from "./yard.ts";

let built: Yard | undefined;
/** What stands in the yard, after the campus is built. */
export const partyYard = () => built;
export const partySite: Site = {
  name: "Party on the Hill",
  props: (ground) => {
    built = createYard(ground);
    return { group: built.group, cull: "whole", low: built.low };
  },
};
