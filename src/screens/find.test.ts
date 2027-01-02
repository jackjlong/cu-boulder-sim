import assert from "node:assert/strict";
import { test } from "node:test";
import buildingCodes from "../../data/processed/boulder/codes.json" with { type: "json" };
import { chapterHouses } from "../chapterHouses.ts";
import { sites } from "../map.ts";
import { choices, find } from "./choices.ts";

const best = (text: string) => find(text)[0]?.title;

test("names, building codes and addresses find their place first, in one row", () => {
  for (const [code, name] of Object.entries(buildingCodes)) assert.equal(best(code.toLowerCase()), name, code);
  for (const { name } of sites) assert.equal(best(name), name);
  for (const { title } of choices.filter(({ landmark }) => !landmark)) assert.equal(best(title), title);
  for (const { name, address } of chapterHouses)
    for (const text of [name, address]) {
      const titles = find(text).map(({ title }) => title);
      assert.equal(titles[0], name, text);
      assert.equal(new Set(titles).size, titles.length, text);
    }
  assert.equal(find("Greek houses").length, chapterHouses.length);
  assert.equal(find("Arnett Hall").length, 1);
});

test("the names that students use find their place first", () => {
  const spoken: Record<string, string> = {
    "ENGR, EC, engineering, the engineering center, engineering building": "Engineering Center Office Tower",
    "the rec, rec center, CU rec, the gym, ice rink, climbing, climbing wall, basketball court": "CU Student Recreation Center",
    "will vill, WillVill, the village": "Williams Village",
    "the UMC, student union, student center, bookstore, CU Book Store, Baby Doe's": "University Memorial Center",
    "kitt, kittredge": "Kittredge",
    "c4c, center for community, dining hall, CAPS, career services": "Center for Community (C4C)",
    "registrar, bursar, financial aid": "Regent Administrative Center",
    "sociology": "Ketchum Arts and Sciences Building",
    "CUPD": "Police and Parking Services Center",
    "cheyarap, chey arap": "Cheyenne Arapaho Hall",
    "WillVill North, Will Vill North": "Williams Village North Hall",
    "engineering library, Gemmill": "Mathematics Building",
    "hill, the Hill, University Hill": "University Hill",
    "the Sink, 13th street": "The Sink · 13th Street",
    "Fox Theatre, the Fox, Tulagi, half fast, Illegal Pete's, the corner, Starbucks, Chipotle": "University Hill",
    "HLMS 201": "Hellems Arts and Sciences",
    "humn 1b50": "Eaton Humanities",
    "the quad": "Norlin Quad",
    "norlin, the library": "Norlin Library",
    "the stadium, STAD, football stadium, Folsom Stadium": "Folsom Field",
    "Coors Events Center, basketball": "CU Events Center",
    "leeds, business school": "Koelbel Building/Leeds School of Business",
    "law school, law library": "Wolf Law",
    "regent, Regent Administrative Center, Regent Administrative Building": "Regent Administrative Center",
    "school of education, education building, Fleming": "Ofelia Miramontes and Leonard Baca Education Building",
    "aerospace, AERO": "Aerospace Engineering Sciences Building",
    "aerospace wing": "Aerospace Wing",
    "east campus": "Sustainability, Energy and Environment Community",
    "physics, physics building, duane, Gamow": "Duane Physics and Astrophysics",
    "chemistry, chem building": "Cristol Chemistry and Biochemistry",
    "bio, EBIO": "Ramaley Biology",
    "MCDB": "Gold Biosciences Building",
    "psych": "Muenzinger Psychology",
    "music building": "Imig Music",
    "clare": "Clare Small Arts and Sciences",
    "university theater, theatre": "University Theatre",
    "CMCI, journalism": "Armory Building",
    "roser atlas": "ATLAS Center",
    "student health": "Wardenburg Health Center",
    "natural history museum": "Museum of Natural History - Henderson Building",
    "women's studies": "Gates Woodruff Women’s Studies Cottage",
    "Ramirez": "Albert and Vera Ramírez Temporary Building 1",
    "ralphie, buffalo statue": "Monarch of the Plains",
    "planetarium": "Fiske Planetarium",
    "CIRES": "Cooperative Institute for Research in Environmental Sciences Building",
    "IBS": "Institute of Behavioral Science",
    "WVE": "Onizuka Hall",
    "bear creek": "Bear Creek Hall",
    "residence one, code talker": "Code Talker Hall",
    "fiji": "Phi Gamma Delta",
    "pike": "Pi Kappa Alpha",
    "tri delt": "Delta Delta Delta",
    "SAE": "Sigma Alpha Epsilon",
  };
  for (const [names, place] of Object.entries(spoken)) for (const name of names.split(", ")) assert.equal(best(name), place, name);
  assert(find("bus stops").every(({ group }) => group === "bus"));
  assert.deepEqual([...find("no such place"), ...find("?"), ...find(" ")], []);
  // A house that is not on the map finds nothing, and not a hall with the same letters inside a word.
  assert.deepEqual(find("ATO"), []);
  // A private house is no destination. Only the three houses of the university go by their address.
  assert.deepEqual([...find("1111 Broadway"), ...find("951 15th"), ...find("1520 Euclid"), ...find("Hillside")], []);
  assert.deepEqual(sites.map(({ name }) => name).filter((name) => /^\d/.test(name)).sort(), ["1320", "1334", "1338"].map((number) => number + " Grandview Avenue"));
});
