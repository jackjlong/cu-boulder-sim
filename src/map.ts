import { gateView } from "./sigmaNuWalks.ts";
import { lodgeLocation, lodgeView } from "./lodge.ts";
import { sigmaNu, sigmaNuApproaches, sigmaNuId } from "./halls/sigmaNu.ts";
import { poolYard } from "./halls/recCenter.ts";
import buildingCodes from "../data/processed/boulder/codes.json" with { type: "json" };
import { sites as districts } from "./districts.ts";
import { basinRing } from "./trumbo.ts";
import { theaterRings } from "./halls/rippon.ts";
import { northRings } from "./north.ts";
import { franklinField } from "./perimeter.ts";
import { SPAWN, SPAWN_YAW } from "./motion.ts";
import { chapterHouses } from "./chapterHouses.ts";
import { folsomOutline, folsomNorth, folsomPitch } from "./folsom.ts";
import { lakeOutline } from "./varsitySite.ts";
import { sewallHall, sewallField, sewallCourt } from "./sewall.ts";
import farrand from "../data/processed/boulder/main-campus/core/farrand.json" with { type: "json" };
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";
import type { Place } from "./wayfinding/destination.ts";
import { doorsOf, shutDoorsOf } from "./interiors/guide.ts";
import { interiors, roomName } from "./interiors/list.ts";
import type { Walker } from "./walk.ts";

/** Views to jump to. `of` names the outline on the map that a view shows. */
export type Stop = { id: string; title: string; of?: string; aliases?: string; x: number; z: number; yaw: number; pitch: number };
/** Shops and bars whose signs stand on the Hill. */
const hillShops =
  "Fox Theatre, Fox Theater, Tulagi, Half Fast Subs, Illegal Pete’s, The Corner, Cafe Aion, Starbucks, Chipotle, Insomnia Cookies, CorePower Yoga, The Fitter, The Lab, The Loving Cup, Sushi Hana, Blazing Bird, Kung Fu Tea, Playa Bowls, Rush Bowls, Walgreens";
export const stops: readonly Stop[] = [
  { id: "quad", title: "Norlin Quad", ...SPAWN, yaw: SPAWN_YAW, pitch: 0.06 },
  { id: "portico", title: "Norlin Library", of: "Norlin Library", x: -61, z: -7, yaw: -1.765, pitch: 0.13 },
  { id: "old-main", title: "Old Main", of: "Old Main", x: -250, z: -70, yaw: -1.82, pitch: 0.26 },
  { id: "macky", title: "Macky Auditorium", of: "Macky Auditorium", x: -163, z: -58, yaw: 0, pitch: 0.21 },
  { id: "umc", title: "University Memorial Center", of: "University Memorial Center", x: -50, z: 255, yaw: 1.9, pitch: 0.1 },
  { id: "baker", title: "Baker Hall", of: "Baker Hall", x: 262, z: 267, yaw: 0.075, pitch: 0.11 },
  { id: "varsity", title: "Varsity Lake", of: "Varsity Lake", x: -280, z: -102.32, yaw: 1.15034, pitch: -0.025 },
  { id: "sewall", title: "Sewall Hall", of: "Sewall Hall", x: -15, z: -142, yaw: 0, pitch: 0.09 },
  { id: "folsom", title: "Folsom Field", of: "Folsom Field", x: 336, z: 56, yaw: 0, pitch: 0.22 },
  { id: "farrand", title: "Farrand Field", of: "Farrand Field", x: 316, z: 284, yaw: -1.75, pitch: 0.06 },
  { id: "rec", title: "Recreation Center", of: "CU Student Recreation Center", x: 116, z: -81, yaw: 0.6, pitch: 0.11 },
  { id: "c4c", title: "Center for Community", of: "Center for Community (C4C)", x: 496, z: 427.2, yaw: -2.88, pitch: 0.31 },
  { id: "engineering", title: "Engineering Center", of: "Engineering Center Office Tower", x: 583, z: 151, yaw: -1.62, pitch: 0.26 },
  { id: "events", title: "CU Events Center", of: "CU Events Center", x: 802, z: 366, yaw: -2.39, pitch: 0.19 },
  { id: "kittredge", title: "Kittredge", aliases: "Kitt", x: 498, z: 653, yaw: -Math.PI / 2, pitch: 0.12 },
  { id: "law", title: "Wolf Law", of: "Wolf Law", x: 701, z: 790, yaw: Math.PI, pitch: 0.16 },
  { id: "east", title: "Aerospace", of: "Aerospace Engineering Sciences Building", x: 2314, z: -83, yaw: -0.025, pitch: 0.15 },
  { id: "seec", title: "SEEC", of: "Sustainability, Energy and Environment Community", x: 2366, z: -86, yaw: -1.57, pitch: 0.16 },
  { id: "village", title: "Williams Village", aliases: "Will Vill, WillVill, village", x: 1706, z: 1144, yaw: 0.99, pitch: 0.3 },
  { id: "cinc", title: "CINC", of: "Center for Innovation and Creativity", x: 2045, z: -940, yaw: 0, pitch: 0.13 },
  { id: "leeds", title: "Leeds School of Business", of: "Koelbel Building/Leeds School of Business", x: 632, z: 408, yaw: 0, pitch: 0.18 },
  { id: "lodge", title: "The Lodge", of: "The Lodge", ...lodgeView },
  { id: "hill", title: "University Hill", aliases: "Hill, " + hillShops, x: -458, z: 100, yaw: 0, pitch: 0.065 },
  { id: "sink", title: "The Sink · 13th Street", x: -448.2, z: 10.4, yaw: Math.PI / 2, pitch: 0.075 },
  { id: "sigma-nu", title: sigmaNu.name, of: sigmaNu.name, ...gateView },
  { id: "fiske", title: "Fiske Planetarium", of: "Fiske Planetarium", x: 588, z: 567, yaw: -Math.PI / 2, pitch: 0.14 },
];


/** Something with an outline on the map and a name to search for. */
export type Landmark = Place & {
  extra?: number[][][];
  /** What else people call it, with a comma between the names. */
  aliases?: string;
  chapter?: (typeof chapterHouses)[number];
};

// A house can be in the core survey or the districts. Name its existing
// outline once and use the sidewalk for both the walking pin and the jump.
export const chapterById = new Map<string | number, (typeof chapterHouses)[number]>(chapterHouses.map((h) => [h.id, h]));
const nicknames: Record<string, string> = {
  "Alpha Chi Omega": "AXO",
  "Alpha Epsilon Pi": "AEPi",
  "Delta Delta Delta": "Tri Delta",
  "Kappa Alpha Theta": "Theta",
  "Kappa Kappa Gamma": "Kappa",
  "Phi Gamma Delta": "Fiji",
  "Pi Beta Phi": "Pi Phi",
  "Pi Kappa Alpha": "Pike",
  "Pi Kappa Phi": "Pi Kapp",
};
function chapterSite({ id, ring }: { id: string | number; ring: number[][] }): Landmark | undefined {
  const chapter = chapterById.get(id);
  if (!chapter) return;
  const { name, address, kind, x, z } = chapter;
  // A survey name may refer to a different chapter. Keep only known nicknames.
  const street = address.replace(/ St$/, " Street").replace(/ Ave$/, " Avenue");
  const aliases = [street, kind + " houses", "greek houses"];
  if (nicknames[name]) aliases.push(nicknames[name]);
  return { name, ring, chapter, aliases: aliases.join(", "), entrances: [{ x, z }] };
}

/** A house without a name, only an address. County records give those on Grandview to the university. The others may be homes. */
export const isPrivate = (name: string | null) => /^\d/.test(name ?? "") && !/Grandview/.test(name ?? "");

const bronze = northRings[0].map(({ x, z }) => [x, z]);
const theater = theaterRings.map((r) => r.map(({ x, z }) => [x, z]));
export const sites: Landmark[] = [
  {
    name: "Dalton Trumbo Fountain Court",
    ring: basinRing,
    aliases: "fountain plaza",
    entrances: [{ x: -80.2, z: 154.74 }],
  },
  {
    name: "Mary Rippon Outdoor Theatre",
    ring: theater[0],
    extra: theater.slice(1),
    aliases: "outdoor theater, Shakespeare",
    entrances: [{ x: -162, z: 159.7 }],
  },
  { name: "Buff Pool", ring: poolYard, entrances: [{ x: 77, z: -107.6 }] },
  { name: "Monarch of the Plains", aliases: "buffalo, bison, bronze, statue, Ralphie", ring: bronze },
  ...coreBuildings.filter(({ id, name }) => chapterById.has(id) || !isPrivate(name)).map((building) => chapterSite(building) ?? ({
    ...building,
    aliases: (
      {
        "Indoor Practice Facility and Parking Garage": "IPF",
        "CU Student Recreation Center": "rec center, gym, upper gym, climbing wall, cardio, rooftop, basketball courts, tennis, pickleball courts, ice rink",
        "Joint Institute for Lab Astrophysics": "JILA",
        "Duane Physics and Astrophysics": "Gamow Tower, DUAN, Duane, physics",
        "The Center for Academic Success and Engagement": "CASE",
        "Duane D-Wing": "DDW, LASP, Laboratory for Atmospheric and Space Physics",
        "West District Energy Plant": "power plant, POWR",
        "Imig Music": "Warner Imig Music, College of Music, music library",
        "Woodbury Arts and Sciences": "Woodbury Hall",
        "Guggenheim Geography": "Guggenheim Hall",
        "Hellems Arts and Sciences": "Hellems Hall, commons, atrium",
        "Hale Science": "Hale Science Building",
        "Museum of Natural History - Henderson Building": "CU museum, HEND",
        "University Memorial Center":
          "UMC, student union, union, student center, north dining, stage, Alferd Packer Grill, food court, Baby Doe’s Coffee, bookstore, book store",
        "Ramaley Biology": "Ramaley Hall, bio, EBIO",
        "Cheyenne Arapaho Hall": "Chey Arap, Cheyarap, Cheyenne-Arapaho",
        "Balch Fieldhouse": "field house",
        "Old Main": "Heritage Center",
        "Cristol Chemistry and Biochemistry": "chemistry",
        "University Theatre": "theatre, theater",
        "Wardenburg Health Center": "student health",
        "Gold Biosciences Building": "MCDB",
        "Mathematics Building": "Gemmill Library, engineering library",
        "Armory Building": "CMCI, journalism",
        "ATLAS Center": "Roser ATLAS",
        "Center for Community (C4C)": "dining hall, career services, CAPS, counseling, study abroad, Buff OneCard",
        "Ketchum Arts and Sciences Building": "sociology, political science",
        "Benson Earth Sciences": "earth sciences library",
        "Regent Administrative Center": "registrar, bursar, admissions, financial aid",
        "Institute of Behavioral Science": "IBS",
        "Cooperative Institute for Research in Environmental Sciences Building": "CIRES",
      } as Record<string, string>
    )[building.name],
  })),
  ...districts
    .filter((b) => b.name || chapterById.has(b.id))
    .map((b) => chapterSite(b) ?? ({
      ...b,
      aliases: (
        {
          "Integrated Teaching and Learning Laboratory": "ITLL",
          "Gallogly Discovery Learning Center": "DLC",
          "South Tower": "ECST",
          "North Tower": "ECNT",
          "Engineering Center Office Tower": "ECOT, ENGR, EC, engineering, engineering building",
          "Koelbel Building/Leeds School of Business": "Leeds, Koelbel, KOBL, business library",
          "Rustandy Building": "Leeds Engineering",
          "Fiske Planetarium": "planetarium, FISK",
          "Police and Parking Services Center": "CUPD, campus police",
          "CU Events Center": "Coors Events Center, basketball, arena",
          "Wolf Law": "law school, law library",
          "Center for Innovation and Creativity": "CINC",
          "Aerospace Engineering Sciences Building": "AERO",
          "Sustainability, Energy and Environment Community": "SEEC, East Campus",
          "Sustainability Energy and Environment Laboratories": "SEEL",
          "Jennie Smoly Caruthers Biotec Building": "BIOT, biotechnology",
          "Ofelia Miramontes and Leonard Baca Education Building": "Fleming, MBE, School of Education, education, education building",
          "Code Talker Hall": "Residence One",
          "Onizuka Hall": "Williams Village East, WVE",
          "Williams Village North Hall": "WillVill North, WVN",
          "Weber Hall": "Bear Creek A",
          "Space Science Building": "SPSC",
          "Chemistry and Applied Mathematics": "CHAP",
        } as Record<string, string>
      )[b.name] ?? (/^[A-E]\d+$/.test(b.name) ? "Smiley Court" : undefined),
    })),
  {
    name: sigmaNu.name,
    ring: districts.find(({ id }) => id === sigmaNuId)!.ring,
    aliases: "Gamma Kappa, 1043 Pleasant Street, University Hill, chapter room, sword",
    entrances: sigmaNuApproaches,
  },
  lodgeLocation,
  franklinField,
  { ...sewallHall, extra: [sewallCourt] },
  {
    name: "Folsom Field",
    ring: folsomOutline,
    extra: [folsomNorth, folsomPitch],
    aliases: "stadium, STAD, football, Folsom",
  },
  { name: "Varsity Lake", ring: lakeOutline, aliases: "varsity bridge, pond" },
  { name: "Sewall Field", ring: sewallField },
  farrand,
];
const codes = new Map(Object.entries(buildingCodes).map(([code, name]) => [name, code]));
/** The university's short code for a building, or nothing. */
export const codeOf = (name: string) => codes.get(name) ?? "";
// A building that can be entered is reached by its real doors.
for (const site of sites) {
  const doors = doorsOf(interiors, site.name);
  if (doors.length) site.entrances = [...doors, ...shutDoorsOf(interiors, site)];
}

// Only an outline within 12 m can name a place, so most are ruled out by a box
// a little wider than that.
const reaches = sites.map(({ ring }) => {
  const xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1]);
  return {
    x0: Math.min(...xs) - 13,
    x1: Math.max(...xs) + 13,
    z0: Math.min(...zs) - 13,
    z1: Math.max(...zs) + 13,
  };
});

/** Where a player is. For a rider over rooms that is the building. */
export const placeOf = ({ position: { x, z }, ride, inside }: Pick<Walker, "position" | "ride" | "inside">) => (ride && inside?.name.split(" · ")[0]) || placeName(x, z);

export function placeName(x: number, z: number) {
  const room = roomName(x, z);
  // The rooms of the stadium take in the plaza and the walks round it. There a facade within a few strides comes first too.
  if (room && room !== "Folsom Field") return room;
  if (x > 1393 && x < 1424 && z > 566 && z < 622) return "The Lodge";
  // Give priority to a facade within a few strides. The title views
  // use broader areas to retain context when walking out across the lawns.
  let distance2 = 12 * 12;
  let closest = "";
  for (const [s, { ring, name }] of sites.entries()) {
    const { x0, x1, z0, z1 } = reaches[s];
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j],
        [bx, bz] = ring[i];
      const dx = bx - ax,
        dz = bz - az;
      const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = (x - ax - u * dx) ** 2 + (z - az - u * dz) ** 2;
      if (d < distance2) {
        closest = name;
        distance2 = d;
      }
    }
  }
  if (x > 475 && x < 530 && z > 425 && z < 442) return "Center for Community";
  if (x > -182 && x < -143 && z > 139 && z < 177) return "Mary Rippon Outdoor Theatre";
  // Identify the approaches by the building across the court, even when
  // a rear service wall is closer to the center of the path.
  if (x > -93 && x < -46 && z > 136 && z < 168) return "Dalton Trumbo Fountain Court";
  if (x > -364 && x < -336 && z > -99 && z < -9) return "Hale Science";
  if (x > -178 && x < -151 && z > 205 && z < 235) return "Henderson Museum";
  if (x > 71 && x < 95 && z > -11 && z < 6) return "Ramaley Biology";
  if (x > -94 && x < -65 && z > 98.8 && z < 109) return "Cristol Chemistry";
  if (x > 243 && x < 273 && z > 337 && z < 374) return "Cheyenne Arapaho Hall";
  if (x > 360 && x < 386 && z > 377 && z < 401) return "Willard Hall";
  if (x > 492 && x < 513 && z > 367 && z < 402) return "Hallett Hall";
  if (x > 364 && x < 394 && z > 154 && z < 250) return "Libby Hall";
  if (x > -94 && x < -65 && z > 90 && z <= 98.8) return "Ekeley Sciences Building";
  if (x > 689 && x < 750 && z > 776 && z < 806) return "Wolf Law";
  if (x > 684 && x < 711 && z > 841 && z < 869) return "Wolf Law";
  if (x > 600 && x < 665 && z > 275 && z < 425) return "Leeds School of Business";
  if (x > 598 && x < 660 && z > 538 && z < 590) return "Fiske Planetarium";
  if (x > 2280 && x < 2345 && z > -123 && z < -65) return "Aerospace Engineering Sciences";
  if (x > 2362 && x < 2398 && z > -110 && z < -70) return "SEEC";
  if (x > 79 && x < 145 && z > -473 && z < -427) return "Code Talker Hall";
  if (closest) return closest;
  if (room) return room;
  // Some front walks are more than 12 m from the wall. Keep the name at
  // the guide's arrival point without displacing another nearby building.
  for (const house of chapterHouses)
    if ((x - house.x) ** 2 + (z - house.z) ** 2 <= 4 ** 2) return house.name;
  if (x < -420 && z > -658 && z < 977 && x < Math.min(-315, z * 0.46 - 400)) return "University Hill";
  if (x > -228 && x < -203 && z > 18 && z < 46) return "University Theatre";
  if (x > -218 && x < -199 && z > -133 && z < -93) return "McKenna Languages";
  if (x > -227 && x < -204 && z > 153 && z < 175) return "Lucile Berkeley Buchanan Building";
  if ((x > 92 && x < 118 && z > 60 && z < 76) || (x > 43 && x < 67 && z > 35 && z < 60))
    return "Ketchum Arts and Sciences Building";
  if (x > 140 && x < 181 && z > 30 && z < 58) return "Muenzinger Psychology";
  if (x > 429 && x < 454 && z > 37 && z < 116) return "Benson Earth Sciences";
  if (x > 131 && x < 171 && z > -70 && z < -37) return "Porter Biosciences";
  if (x > -306 && x < -272 && z > 62 && z < 101) return "Guggenheim Geography";
  if (x > -141 && x < -109 && z < -23 && z > -56) return "Woodbury Arts and Sciences";
  if (x > -195 && x < -133 && z > 68 && z < 112) return "Hellems Arts and Sciences";
  if (x > 21 && x < 52 && z > 163 && z < 203) return "Visual Arts Complex";
  if (x > 76 && x < 128 && z > 76 && z < 114) return "ATLAS Center";
  if (x > 25 && x < 79 && z > 213 && z < 317) return "CASE";
  if (x > 128 && x < 207 && z > 338 && z < 357) return "Imig Music";
  if (x > 374 && x < 427 && z > 278 && z < 315) return "Farrand Hall";
  if (z < -300 || x > 562 || z > 515) {
    if (x > 790 && x < 960 && z > 342 && z < 519) return "CU Events Center";
    if (z < -880 && x > 1920 && x < 2130) return "CU Boulder · CINC";
    if (x > 1450 && z < 140 && z > -650) return "East Campus";
    if (x > 1500 && x < 2260 && z > 960) return "Williams Village";
    if (x < 680 && z < -300 && z > -630) return "North Boulder Creek";
    if (x > 545 && x < 800 && z > 55 && z < 260) return "Engineering Center";
    if (x > 455 && x < 1030 && z > 555 && z < 927) return "Kittredge";
    // The rest of the campus, between Colorado Avenue, 28th Street and Broadway.
    if (z > 40 && x < 990 && x > z * 1.86 - 712) return "CU Boulder";
    return "Boulder";
  }
  if (x >= 470 && z > -84 && z < 38) return "Franklin Field";
  if (x > 82 && x < 168 && z < -74) return "CU Student Recreation Center";
  if (x > 229 && x < 272 && z < 17 && z > -130) return "Balch Fieldhouse";
  if (x > 440 && z > 425) return "Center for Community";
  if (x > 237 && x < 310 && z > 40 && z < 105) return "Duane Physics and Astrophysics";
  if (x > 255 && x < 466 && z > -190 && z < 80) return "Folsom Field";
  if (x < -244 && x > -348 && z > -156 && z < -78) return "Varsity Lake";
  if (x > -76 && x < 21 && z < -169 && z > -236) return "Sewall Hall";
  if (x > -36 && x < 50 && z < -92 && z > -169) return "Sewall Field";
  if (x > -64 && x < 63 && Math.abs(z) < 52) return "Norlin Library";
  if (x > -167 && x <= -64 && Math.abs(z) < 39) return "Norlin Quad";
  if (Math.hypot(x + 212, z + 59) < 48) return "Old Main";
  if (Math.hypot(x + 162, z + 142) < 93) return "Macky Auditorium";
  if (Math.hypot(x + 60, z - 210) < 94) return "University Memorial Center";
  if (Math.hypot(x - 260, z - 210) < 77) return "Baker Hall";
  if (x > 205 && z > 260 && x < 366 && z < 355) return "Farrand Field";
  if (x < z * 0.95 - 412 && z > 165) return "University Hill";
  return "CU Boulder";
}
