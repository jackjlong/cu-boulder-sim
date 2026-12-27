import { dice } from "../people/dice.ts";
import { wearing } from "../people/figure.ts";
import { someone, type Look } from "../people/look.ts";
import { aisleWidth, centre, lowerAisles, lowerSections, metresPer, seats, upperAisles, upperSections, type Along, type Seat } from "../stadium/plan.ts";

// Who sits where: black and gold everywhere, students in the lower east stand, visitors in the north-west corner.
// Shares of colours are read from photographs of full games in 2006, 2011 and 2016.

/** The student section, on its feet all game. */
export const students = new Set([116, 117, 118, 119]);
/** Visiting fans, where the 2016 photographs show another colour. */
export const visitors = new Set([101, 102]);

/** Sections round the south end, where the 2016 photograph shows mostly white shirts and then black ones. */
const south = new Set([...lowerSections, ...upperSections].filter(({ from, to }) => Math.abs(from + to) / 2 < 68).map((s) => s.number));

type Mix = readonly (readonly [share: number, colour: number])[];
const home: Mix = [
  [0.27, 0x17181a], [0.09, 0x2a2b2e], [0.07, 0x4a4b4e], [0.1, 0x9a9a97], [0.25, 0xdedcd6], [0.06, 0xb79c5f], [0.05, 0xc99a2e],
  [0.03, 0x27344a], [0.02, 0x3d556f], [0.02, 0x7d3a33], [0.015, 0x4b5a43], [0.025, 0x6f5a48],
];
const southern: Mix = [[0.42, 0xe2e0da], [0.27, 0x17181a], [0.08, 0x2a2b2e], [0.08, 0x9a9a97], [0.04, 0xb79c5f], [0.04, 0xc99a2e], [0.03, 0x27344a], [0.02, 0x7d3a33], [0.02, 0x6f5a48]];
const student: Mix = [[0.1, 0xc9982c], [0.08, 0xb79c5f], [0.38, 0x17181a], [0.29, 0xdedcd6], [0.15, 0x55565a]];
const away: Mix = [[0.62, 0x9c2226], [0.1, 0x7a1b20], [0.17, 0xdcdad4], [0.06, 0x8d8f92], [0.05, 0x232427]];
const caps = [0x17181a, 0x17181a, 0xb79c5f, 0xdedcd6, 0xdedcd6, 0x55565a];

function pick(mix: Mix, roll: number) {
  for (const [share, colour] of mix) if ((roll -= share) < 0) return colour;
  return mix[0][1];
}
/** Clothes for one fan. The same seed always gives the same person. */
export function fanLook(seed: number, section: number, seated = true): Look {
  const look = someone(seed, { bag: false }), d = dice(seed * 3 + 11);
  const guest = visitors.has(section) && d() < 0.86, young = students.has(section);
  look.top = pick(guest ? away : young ? student : south.has(section) ? southern : home, d());
  look.trim = guest ? 0x9c2226 : caps[Math.floor(d() * caps.length)];
  if (d() < 0.6) look.pattern = 0;
  // Hats press the hair flat below their rim, so any style can wear one. `brim` stays set for caps drawn from the gear.
  if (!(look.wears & wearing("beanie")) && d() < (seated ? 0.2 : 0.28)) look.wears |= wearing("cap");
  if (look.wears & wearing("cap")) look.brim = 1.688;
  return look;
}

/** Fans at the ends of the rows crowd up to the edge of the stairs, as in the photographs, and leave the stairs free to walk. */
function* crowded(): Generator<Seat> {
  const edge = aisleWidth / 2 + 0.04, least = 0.37, tiers: [Set<number>, readonly Along[]][] = [[new Set(lowerSections.map((s) => s.number)), lowerAisles], [new Set(upperSections.map((s) => s.number)), upperAisles]];
  for (const seat of seats()) {
    const aisles = seat.kind === "bench" ? tiers.find(([numbers]) => numbers.has(seat.section))?.[1] : undefined;
    if (!aisles) { yield seat; continue; }
    const dx = seat.x - centre.x, dz = seat.z - centre.z, u = dz >= 0 ? (Math.atan2(dx, dz) * 180) / Math.PI : Math.sign(dx) * (90 - dz), r = dz >= 0 ? Math.hypot(dx, dz) : Math.abs(dx);
    let gap = 9;
    for (const a of aisles) { const d = (a - u) * metresPer(u, r); if (Math.abs(d) < Math.abs(gap)) gap = d; }
    const room = Math.abs(gap) - edge;
    // One more place than the bench has only where a whole person fits.
    if (room > 0.62) { yield seat; continue; }
    const angle = Math.max(-90, Math.min(90, u)) * (Math.PI / 180), beside = (metres: number): Seat => ({ ...seat, x: seat.x + Math.cos(angle) * metres * Math.sign(gap), z: seat.z - Math.sin(angle) * metres * Math.sign(gap) });
    if (room >= least) { yield seat; yield beside(room); }
    else yield beside(Math.max(0, room - 0.06));
  }
}

export function crowdSeats() {
  const list: Seat[] = [...crowded()], places = new Float32Array(list.length * 4), section = new Uint16Array(list.length), chair = new Uint8Array(list.length);
  list.forEach((s, i) => {
    places.set([s.x, s.y, s.z, s.yaw], i * 4);
    section[i] = s.section;
    chair[i] = s.kind === "chair" ? 1 : 0;
  });
  return { places, section, chair };
}
