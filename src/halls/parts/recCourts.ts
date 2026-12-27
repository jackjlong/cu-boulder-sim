// Shared by the court mesh and its walkable floor. Fence and portable net positions are estimates.
export const deck = 2.68, midway = -159.08, courts = [200.1, 218.58, 237.57] as const;
/** From the tennis net to each pickleball net. The photograph has the far no-volley line just inside the tennis baseline. */
export const halfway = 8.3;
export const fenced = { w: 190.6, e: 247.6, n: -176.9, s: -140.4 } as const;
export const inner = (courts[1] + courts[2]) / 2;
