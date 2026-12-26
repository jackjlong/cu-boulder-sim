import { dice } from "../people/dice.ts";
import { wearing } from "../people/figure.ts";
import { someone, type Look } from "../people/look.ts";
import { seats, type Seat } from "../stadium/plan.ts";

// Who sits where: black and gold everywhere, students in the lower east stand, visitors in the north-west corner.
// Shares of colours are read from photographs of full games in 2006, 2011 and 2016.

/** The student section, on its feet all game. */
export const students = new Set([116, 117, 118, 119]);
/** Visiting fans, where the 2016 photographs show another colour. */
export const visitors = new Set([101, 102]);

type Mix = readonly (readonly [share: number, colour: number])[];
const home: Mix = [
  [0.27, 0x17181a], [0.09, 0x2a2b2e], [0.07, 0x4a4b4e], [0.1, 0x9a9a97], [0.25, 0xdedcd6], [0.06, 0xb79c5f], [0.05, 0xc99a2e],
  [0.03, 0x27344a], [0.02, 0x3d556f], [0.02, 0x7d3a33], [0.015, 0x4b5a43], [0.025, 0x6f5a48],
];
const student: Mix = [[0.1, 0xc9982c], [0.08, 0xb79c5f], [0.38, 0x17181a], [0.29, 0xdedcd6], [0.15, 0x55565a]];
const away: Mix = [[0.62, 0x9c2226], [0.1, 0x7a1b20], [0.17, 0xdcdad4], [0.06, 0x8d8f92], [0.05, 0x232427]];
const caps = [0x17181a, 0x17181a, 0xb79c5f, 0xdedcd6, 0xdedcd6, 0x55565a];

function pick(mix: Mix, roll: number) {
  for (const [share, colour] of mix) if ((roll -= share) < 0) return colour;
  return mix[0][1];
}
/** Hair that a cap from the gear does not fit over. */
const hatless = wearing("cap", "beanie", "afro", "bun", "curls");

/** Clothes for one fan. The same seed always gives the same person. */
export function fanLook(seed: number, section: number, seated = true): Look {
  const look = someone(seed, { bag: false }), d = dice(seed * 3 + 11);
  const guest = visitors.has(section) && d() < 0.86, young = students.has(section);
  look.top = pick(guest ? away : young ? student : home, d());
  look.trim = guest ? 0x9c2226 : caps[Math.floor(d() * caps.length)];
  if (d() < 0.6) look.pattern = 0;
  // Fans in the seats go bareheaded: their figures cannot wear the gear, and hair shows through the hats in src/people.
  look.wears &= ~wearing("cap", "beanie");
  if (!seated && !(look.wears & hatless) && d() < 0.28) look.wears |= wearing("cap");
  return look;
}

export function crowdSeats() {
  const list: Seat[] = [...seats()], places = new Float32Array(list.length * 4), section = new Uint16Array(list.length), chair = new Uint8Array(list.length);
  list.forEach((s, i) => {
    places.set([s.x, s.y, s.z, s.yaw], i * 4);
    section[i] = s.section;
    chair[i] = s.kind === "chair" ? 1 : 0;
  });
  return { places, section, chair };
}
