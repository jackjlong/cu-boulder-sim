import { dice } from "../people/dice.ts";
import { booth, floor, middle, table } from "./place.ts";

const DANCERS = 62;
/** Where the dancers stand: shoulder to shoulder by the DJ and looser behind, with a free place in the middle for the player. */
export function dancePlaces() {
  const d = dice(4107), places: { x: number; z: number }[] = [], [west, east, north, south] = [floor[0] + 0.6, floor[1] + 0.35, floor[2] + 0.7, floor[3] - 1.3];
  for (let i = 0; i < 9000 && places.length < DANCERS; i++) {
    const back = d() ** 1.5, x = east - (east - west) * back, z = north + (south - north) * d(), gap = (0.66 + 0.36 * back) * (i < 5000 ? 1 : 0.85);
    // The crowd is round before the DJ, and its corners are thin.
    if (Math.abs(z - booth.z) > 2.6 + 3.2 * Math.sqrt(1 - (back - 0.3) ** 2)) continue;
    if (Math.hypot(x - middle.x, z - middle.z) < 0.95 || (Math.abs(x - table.x) < 0.95 && Math.abs(z - table.z) < 1.3) || places.some((p) => Math.hypot(p.x - x, p.z - z) < gap)) continue;
    places.push({ x, z });
  }
  return places;
}
