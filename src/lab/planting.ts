import { randomFrom, type Species } from "../surfaces/trees/grow.ts";
import type { Planting } from "../surfaces/trees/forest.ts";
import { ground, kerb } from "./site.ts";

/** Trees of the reference photo, placed with its solved camera. Then others, made up, to try every kind and distance. */
export function planting(summer: boolean, extra: number): Planting[] {
  const gold = (amount: number) => (summer ? 0 : amount);
  const at = (species: Species, x: number, z: number, height: number, radius?: number, turned = 0): Planting => ({
    species, x, z, y: ground(x, z), height, radius, turned: gold(turned),
  });
  const list: Planting[] = [
    at("pine", 639.8, 384.2, 9.6, 3.9),
    at("pine", 621.2, 383.6, 8.6, 3.2),
    at("pine", 613.9, 382.8, 6.3, 2.2),
    at("spruce", 626.9, 383.0, 7.7, 2.35),
    at("lilac", 629.4, 383.2, 3.4, 1.3, 0.1),
    at("lilac", 635.6, 382.6, 4.4, 1.7, 0.15),
    at("lilac", 638.0, 379.6, 4.0, 1.6, 0.1),
    at("lilac", 617.4, 381.0, 5.0, 1.9, 0.2),
    at("lilac", 614.4, 379.4, 5.0, 2.0, 0.3),
    at("lilac", 611.4, 380.4, 4.2, 1.9, 0.1),
    at("locust", 646.6, 381.8, 6.6, 2.7, 0.25),
    at("maple", 651.5, 383.5, 9.5, 3.2, 0.1),
    // Made up from here on.
    at("ash", 598, 372, 12.5, 4.8, 0.95),
    at("ash", 586, 380, 11, 4.2, 0.35),
    at("maple", 592, 356, 10, 3.3, 0.75),
    at("locust", 577, 368, 10, 4.6, 0.7),
    at("ash", 566, 382, 13, 5.2, 0.1),
    at("spruce", 581, 350, 13, 3.2),
    at("pine", 570, 352, 14, 4.8),
    at("maple", 557, 370, 11, 3.8, 0.3),
  ];
  const random = randomFrom(17);
  const kinds: Species[] = ["ash", "maple", "locust", "elm", "oak", "linden", "pine", "spruce", "spruce", "lilac"];
  for (let i = 0; list.length < 20 + extra && i < extra * 6; i++) {
    const x = 490 + random() * 290;
    const z = 262 + random() * 125;
    if (x > 594 && x < 664 && z > 256) continue;
    if (z > kerb(x) - 5) continue;
    if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) continue;
    const species = kinds[Math.floor(random() * kinds.length)];
    const tall = { ash: 12, maple: 10, locust: 10, elm: 13, oak: 12, linden: 10, pine: 12, spruce: 12, lilac: 3 }[species] * (0.7 + random() * 0.6);
    list.push(at(species, x, z, tall, undefined, random() ** 1.6));
  }
  return list;
}
