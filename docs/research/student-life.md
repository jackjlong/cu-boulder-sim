# Student life landmarks and district connections

Research notes for choosing the next walk-in buildings and the routes between them. Checked December 27, 2026 against commit `d7bc74a`. Nothing here was rendered or play-tested.

**Recommendation.** Build the Recreation Center lobby and climbing hall first, then the SEEC atrium, then the Events Center arena. The Rec is central and its spaces are easy to recognize. SEEC has the strongest public access and gives East Campus a destination. Before any of them, collect interior photographs. The sources below say what is inside, but rarely where it sits.

## How to read this

- **Official** means a page or document from CU Boulder, CU Athletics or the City of Boulder says it. The link follows the claim.
- **Sim** means it was read from the source code at the commit above.
- **Guess** and **unknown** are marked. A list of rooms is not a floor plan.
- Hours, prices and tenants change. Check the linked page before putting any of them in the game.
- Private bedrooms, residential floors, staff areas, team areas, laboratories and security arrangements are left out on purpose. Residence halls should stay exterior models.
- Photographs are for measuring only. None were saved in the repository.

## Priorities

| Order | Place | Why | First useful version | Blocked by |
| --- | --- | --- | --- | --- |
| 1 | Recreation Center | Six kinds of activity in one building, on the way from Norlin to Folsom | Southwest entry, lobby, view of the climbing wall | Interior photographs and the lobby layout |
| 2 | SEEC north atrium | Free public exhibit on weekdays, one large room, a clear landmark inside | West entry, Triceratops, café, stairs with balconies | Atrium size, exact skeleton position |
| 3 | Events Center | One large symmetrical room with well documented parts | Concourse, one seating section, court and center scoreboard | Seating rake, concourse width, entry doors |
| 4 | C4C | Busiest student building near Farrand and Kittredge | Plaza door, stairs, part of the second-floor dining hall | Station order and dining room photographs |
| 5 | Farrand Field | Small job with a large effect on student life | Stage, sitting wall and field fence, then the arch | Exact positions, current condition, which corner has the arch |
| 6 | Village Center | Gives Williams Village a reason to visit | Better exterior first, then the western dining room | Exterior is a generic block today |
| 7 | Kittredge Central | Market is public facing, halls are private | Market only | Market layout and entrance |
| 8 | Aerospace lobby | A single wall makes the room | Lobby with an original mural inspired by the theme | Lobby plan, artwork rights |

Folsom Field is already open on a game day, so it needs corrections before new rooms.

## Buildings

### Recreation Center

**Official.** The address is 1855 Pleasant Street. CU lists over 300,000 square feet with 6 basketball courts, 5 fitness studios, an ice rink, 3 tennis courts, 4 pools, 4 racquetball courts, an indoor turf gym, a climbing wall and a wellness suite ([place page](https://calendar.colorado.edu/student_recreation_center_637)). The [current building page](https://www.colorado.edu/recreation/main-student-recreation-center) lists the same kinds of space.

**Interior cues**

- The southwest addition holds a spacious entrance and lobby, a three-level weight and cardio area and three wood courts ([opening report, 2014](https://www.colorado.edu/today/2014/01/09/cu-boulders-recreation-center-expansion-opens-jan-10)).
- Roped climbing reaches 38 feet and bouldering 14 feet. The same report describes shot rock in the northeast corner of the climbing area.
- The [climbing gym](https://www.colorado.edu/recreation/climbing-gym) is now given as more than 7,000 square feet, against a 4,000 square foot wall in 2014. These may measure different things.
- The [aquatics page](https://www.colorado.edu/recreation/aquatics) describes eight 25-yard lanes, a dive well with two one-meter boards and one three-meter board, and the outdoor Buff Pool with a sun shelf, loungers and terrace gardens.
- The [ice rink](https://www.colorado.edu/recreation/ice-rink) has a center faceoff circle and is described as Boulder's only year-round rink.

**Public access.** Use needs a membership or day pass ([memberships](https://www.colorado.edu/recreation/memberships)). In the game, a front desk makes a natural threshold.

**Sim.** `src/halls/recCenter.ts` has the exterior, fitted to a 2018 entrance photograph, and the buffalo-shaped pool. Its header says the windows of the large halls to the east and north are guesses. There is no interior.

**Unknown.** Lobby plan, what is visible from the lobby, finishes, and whether the 2014 room arrangement still holds. CU's sources disagree on pools (4, or 3 in a [2014 infographic](https://www.colorado.edu/coloradan/2014/09/01/infographic-rec-center)) and studios (5 or 6).

### Center for Community (C4C)

**Official.** The building opened in fall 2010 with 317,000 gross square feet and a 900-seat dining hall ([LEED report, 2012](https://www.colorado.edu/today/2012/04/27/cus-center-community-building-earns-leed-platinum-rating)).

**Interior cues**

- The dining hall was designed as a street market with separate food stations. The 2010 plan put it on the second floor, with a bakery counter and late-night food on the first and student offices above ([floor-by-floor fact sheet](https://www.colorado.edu/today/2010/08/11/cu-boulders-new-center-community-building-one-stop-shop-student-services)).
- Today CU lists eight micro-restaurants, a salad bar and a dessert station. **CU on the Run** is a separate grab-and-go counter. The **Roaming Ralphie** food truck stands on Dirk's Patio on the east side ([dining page](https://www.colorado.edu/dining/dining-locations-and-hours)).

**Sim.** `src/halls/c4c.ts` is a detailed exterior fitted to five photographs. The north plaza, east court, pergola and south terraces can be walked. The west court and the north side of the northwest wing are guesses. There is no interior and no food truck was found in the source.

**Unknown.** Current order of the stations, where the stairs rise, ceiling and floor finishes. The nine stations of 2010 should not be copied as the current set. No source confirmed an atrium.

### Folsom Field

**Official.** The stadium opened in 1924. Its lower bowl still has the original arrangement of 22 sections with radial aisles ([facility history](https://cubuffs.com/facilities/folsom-field/1)).

**Interior cues**

- Students enter from the south, on Colorado Avenue. Concessions are in Balch Fieldhouse, the southwest plaza, the east concourse and the rooftop ([game day guide](https://cubuffs.com/sports/2025/8/15/folsom-field-a-z)).
- The Byron White Club is on level 5 of the east stadium, with suites on levels 6 and 7 (same guide).
- The rooftop terrace on Champions Center has 13,900 square feet outdoors, a fireplace, a built-in bar and movable glass doors ([rooftop page](https://cubuffs.com/facilities/rooftop-terrace/14)).
- The bronze *Monarch of the Plains* was installed in 1995. Fans rub its horns before games ([scenic locations](https://www.colorado.edu/news/formedia/scenic-photo-opportunities)).

**Public access.** Public entry is tied to events. No current official rule was found on using the stadium stairs outside events, so the game should not suggest one.

**Sim.** The bowl is open on game day through gates 2 to 5 and both ramps beside Dal Ward (`src/stadium/folsomRooms.ts`). That file adds collision only, with no separate rooms. The rooftop and club would be new spaces. The bronze is modeled in `src/north.ts`.

**Unknown.** Concourse finishes, the layout of Balch on game day, and the current west street elevation.

### CU Events Center

**Official.** The address is 950 Regent Drive, just north of Kittredge. The arena opened in 1979 and seats 11,064 for basketball ([place page](https://calendar.colorado.edu/cu_events_center)).

**Interior cues**

- There are three levels. The concourse level holds the main entrances, concessions, ticket offices and first aid ([facility page](https://cubuffs.com/facilities/cu-events-center/2)).
- The center-hung scoreboard was announced in 2017 with almost 700 square feet of screens. The older video boards were to stay ([scoreboard report](https://cubuffs.com/news/2017/5/15/general-coors-events-center-to-get-center-hung-scoreboard)).
- The floor is maple and carries the CU buffalo. The practice facility on the north side is clad in sandstone with red tile ([building history](https://cubuffs.com/sports/2005/5/4/119110)).
- Photographs already listed in the [reference inventory](../MAIN_CAMPUS_REFERENCES.md#10-cu-events-center) show gold seats, dark exposed roof steel and a steep bowl.

**Sim.** `src/halls/eventsCenter.ts` is the live exterior: an eight-sided concrete arena over a ring of tile, with corner porches. The north and west sides are guesses. There is no interior. Doors are drawn but do not open.

**Unknown.** Which porches serve the public on an ordinary event day, concourse width, aisle count and seating rake. Court graphics have changed over the years, so date any photograph.

### Kittredge

**Official.** Kittredge Market is in the north wing of Kittredge Central, with an espresso and tea bar and grab-and-go food ([dining page](https://www.colorado.edu/dining/dining-locations-and-hours)). Three lighted synthetic turf fields lie within the Kittredge Loop ([fields page](https://www.colorado.edu/recreation/recreational-fields)). The Coloradan names the benches by Kittredge Pond as a place to read ([2017 list](https://www.colorado.edu/coloradan/2017/09/12/10-places-read-book-campus)).

**Interior cues.** Only the market is suggested. No official description of its finishes or plan was found. The [hall page](https://www.colorado.edu/living/housing/undergraduate-housing/explore-housing/kittredge-central-hall) covers residential features, which should stay out of the game.

**Sim.** The halls are exterior models in `src/halls/`. Kittredge Central includes the terrace, stair tower and glazed bridge, and its north, east and south sides are guesses. Field and pond outlines exist in the district surfaces. Benches by the pond were not checked.

**Unknown.** The market's public door and size, and close elevations of Andrews, Smith and Arnett.

### Williams Village and the Village Center

**Official.** The Village Center is at 500 30th Street and opened in January 2017 ([place page](https://calendar.colorado.edu/village_center_dining_and_community_commons)). CU gives its size as 113,225 square feet in the [2019 LEED report](https://www.colorado.edu/today/2019/06/25/village-center-dining-and-community-commons-notches-leed-platinum) and 109,000 in the [opening report](https://www.colorado.edu/today/2017/01/17/village-center-dining-and-community-commons-now-open). The 2017 [Coloradan article](https://www.colorado.edu/coloradan/2017/03/01/place-eat-and-stay-while) says it is open to the public.

**Interior cues**

- The western dining room has large tables of beetle-kill pine. The Grotto opened with a stage and an outdoor fire pit (opening report).
- Glass on the south and west sides darkens in direct sun. A smoothie station has a bicycle-powered blender (LEED report).
- The dining hall still advertises a greenhouse with aeroponic towers ([dining page](https://www.colorado.edu/dining/dining-locations-and-hours)).
- Dining is on the first and second floors. The [services page](https://www.colorado.edu/living/housing/williams-village-services-and-resources) also places an innovation hub and UPS Store on the first.
- The separate [Williams Village Recreation Center](https://www.colorado.edu/recreation/williams-village-recreation-center) has a 3,300 square foot weight room below a multipurpose studio.

**Sim.** The Village Center is OSM way 567535172 in the district data, with an outline, an assumed three floors and no mapped entrance. It has no dedicated builder. The recreation center is also generic. The towers' raised links leave the ground open.

**Unknown.** The main public entrance, every exterior elevation, and whether the bicycle blender, stage and fire pit are still there.

### SEEC, East Campus

**Official.** The address is 4001 Discovery Drive. SEEC lists its hours as 7:30 AM to 5:30 PM, Monday to Friday ([SEEC home](https://www.colorado.edu/seec/)).

**Interior cues**

- The north end has a three-story open atrium with small trees, staircases and open balconies. Enter from the west, and the northern stairs are near the café ([INSTAAR visitor page](https://www.colorado.edu/instaar/about-instaar/visit-instaar)).
- A full Triceratops skeleton cast stands in the atrium entry ([exhibit page](https://www.colorado.edu/cumuseum/exhibits/museums-triceratops-seec)). It is free and open to the public on weekdays ([visitor details](https://www.colorado.edu/cumuseum/exhibits/triceratops-seec/visit-seec)).
- There is a south atrium too, with a gallery along the hallway running east from it ([art showcase](https://www.colorado.edu/instaar/community/artscience-showcase)).

**Sim.** `src/districtFronts.ts` adds a west front with sloped skylights and paired gables, sized by eye. [DISTRICTS.md](../DISTRICTS.md#footprint-checks) records an unresolved 8.4 m offset on the compound outline. Fix that before placing doors or rooms. There is no interior.

**Unknown.** Atrium dimensions, which way the skeleton faces, and stair positions to the meter. CU publishes [public building maps](https://www.colorado.edu/seec/getting-here/building-maps). Only the first-floor public areas are relevant, and the maps were not measured for this note.

### Aerospace, East Campus

**Official.** The building is at 3775 Discovery Drive, with four stories and nearly 180,000 square feet ([opening report](https://www.colorado.edu/aerospace/2019/08/19/aerospace-has-new-home-cu-boulder)).

**Interior cues.** *River of Stars* by Trine Bumiller fills a lobby wall 33 feet high and 22 feet wide. It shows the Flatirons under the Milky Way. Exposed steel beams stand just in front and divide it into six sections ([mural report](https://www.colorado.edu/aerospace/2019/08/23/painting-magnificent-murals-cu-boulders-new-aerospace-building)). CU's café directory lists a [Violet Peak Cafe](https://www.colorado.edu/res/cafes/spruce-cafe-aerospace-engineering) here. An older INSTAAR packet calls it Spruce Café.

**Sim.** `src/districtFronts.ts` adds the south sunshades and glass slot as estimates. There is no interior. The mural is a living artist's work, so the game needs an original painting or a plain wall, never a copy.

**Unknown.** Lobby plan, café position and public hours.

## Public gathering places

| Place | Evidence | Sim and gap |
| --- | --- | --- |
| Farrand Field | The 2007 rebuild added a 50 by 30 foot concrete stage on the north side, an 18 inch stone sitting wall on the north and west, and an iron fence ([dedication](https://www.colorado.edu/today/2007/08/12/cu-boulders-new-and-improved-farrand-field-be-dedicated-aug-17-thanks-student-initiated)). It hosted [WelcomeFest 2026](https://calendar.colorado.edu/event/welcomefest_2026). | Open turf and a sign. A source search found no stage or sitting wall. CU disagrees with itself on the stone arch: the [2006 plan](https://www.colorado.edu/today/2006/05/29/57-million-recreational-improvements-begin-cu-boulder) puts it on the west side, a [later page](https://www.colorado.edu/theherd/farrand-field) at the northeast corner. |
| Dalton Trumbo Fountain Court | A gathering place and a long-standing venue for free speech ([scenic locations](https://www.colorado.edu/news/formedia/scenic-photo-opportunities)). | Basin and paths are modeled. Furniture is not matched. |
| UMC | CU calls it the campus "living room" ([visitor page](https://www.colorado.edu/umc/visit)). | The north dining wing is walkable, unlike the rest of the building. |
| Norlin Quad | A broad, tree-lined quadrangle in front of the library (scenic locations). | Spawn point, with social activities. |
| Business Field | The scenic page still describes an open lawn. The [CHAP project page](https://www.colorado.edu/fm/chemistry-and-applied-mathematics-facility) says the field is fenced until June 2, 2027, with occupancy expected in fall 2027. | Shown under construction. Do not turn it back into a lawn from the scenic page. |
| Fiske and Sommers-Bausch | Fiske has a 65 foot dome and 200 seats ([about Fiske](https://www.colorado.edu/fiske/about)). The observatory runs free [open houses](https://www.colorado.edu/sbo/open-houses) on most clear Fridays in term. | Exteriors only. Best evening destination near C4C. |
| Wolf Law | Student commons with a café, fireplace and patio, plus a courtyard ([building page](https://www.colorado.edu/law/about/wolf-law-building)). | Exterior only. Curved court seats are missing. |

## How the districts connect

Distances come from the game's own route planner, run on the test world between fixed viewpoints. They measure the simulation. They are not surveyed walking distances.

| Route | Sim distance | What to notice |
| --- | ---: | --- |
| Norlin Quad to the Rec | 248 m | |
| Rec to Folsom south plaza | 268 m | Balch and the bronze bison |
| Folsom south plaza to Farrand Field | 229 m | Main link from stadium to housing |
| UMC north side to Farrand Field | 584 m | Straight line is 413 m |
| Farrand Field to C4C | 249 m | Farrand Hall's work fence is close by |
| C4C to Kittredge | 276 m | Crosses Regent Drive |
| C4C to Events Center | 324 m | |
| Events Center to Wolf Law | 464 m | |
| C4C to Williams Village | 1,459 m | Longest everyday walk |
| Williams Village to Aerospace | 1,469 m | |
| Events Center to Aerospace | 1,646 m | |
| Aerospace to SEEC | 49 m | Pair them as one stop |

### On foot and by bike

- **Main to Williams Village.** CU says slightly less than a mile from Williams Village to C4C, 15 to 20 minutes on foot, using several underpasses ([Buff Bus advice, 2020](https://www.colorado.edu/living/2020/01/14/buff-bus)).
- **Main to East by Engineering.** The path from the engineering buildings to the 28th Street underpass, north of Lot 436, is heavily used ([Transportation Master Plan, 2020](https://www.colorado.edu/masterplan/sites/default/files/attached-files/cu_boulder_transportation_master_plan_final_may2020.pdf), "28th Street underpass connection").
- **30th and Colorado.** The city finished a protected intersection with an underpass reaching three corners in fall 2023 ([project page](https://bouldercolorado.gov/projects/30th-and-colorado-underpass)). CU calls it a vital link between Main and East ([CU report](https://www.colorado.edu/today/2023/09/29/upgrades-improve-intersection-between-main-east-campus)).
- **Regent Drive tunnel.** The 2020 plan calls the crossing south of this tunnel, by Kittredge West, confusing. The matching mapped way is OSM 203657381, beside Fiske.
- **Across the creek.** The 19th Street bridge lands on Stadium Drive between the Rec and Dal Ward ([2020 report](https://www.colorado.edu/today/2020/12/01/new-bridge-links-main-campus-neighborhoods-north-boulder-creek)). A second bridge starts north of Folsom, and an East Campus bridge joins the Research Park to Marine Street ([2019 report](https://www.colorado.edu/today/2019/01/10/2-new-campus-pedestrian-bridges-opening-use)).

### By bus, fall 2026

All from CU's [bus page](https://www.colorado.edu/pts/transportation-options/bus-routes-schedules-and-passes).

| Route | Connects | Listed stops or ends |
| --- | --- | --- |
| W | Williams Village and Main | Bear Creek, Williams Village, Imig Music, Physics, Math, Colorado/30th Southside |
| S, Stampede | Main and the Discovery Drive part of East Campus | SEEC and 18th and Euclid are named |
| ECX | Williams Village and East | Williams Village, Aerospace |

**Sim gap.** The campus bus runs one loop around Main Campus with eight stops. It never reaches Williams Village or East Campus. `src/rides/busDriver.ts` marks C4C and Engineering as real stops, which is fair for the older service and shuttle its notes describe. Neither is on the fall 2026 Route W list. A second line based on Route S would make the best link, ending at SEEC.

### Current route limits

- Farrand Hall is under renovation until July 2028. The road just west of it is closed, and Baker and Wardenburg Drives are affected ([CU notice](https://www.colorado.edu/fm/2026/05/18/farrand-residence-hall-renovation-may-2026-july-2028)). The sim already has a work fence.
- The Kittredge Loop change to one-way traffic is on hold ([December 2026 construction list](https://www.colorado.edu/fm/media/2305), p. 5). Keep the current road.
- The sim uses one ground surface at crossings, so walkers meet underpasses at street level. This hides the clearest wayfinding features between districts.

## Corrections for the existing docs

1. [MAIN_CAMPUS_REFERENCES.md](../MAIN_CAMPUS_REFERENCES.md) names `src/eventsCenter.ts` as the live Events Center. Nothing in `src` imports that file now. The live builder is `src/halls/eventsCenter.ts`.
2. The same document says the stadium interior is closed to the walker. It is open on a game day.
3. `HANDOFF.md` says only Leeds and Folsom have registered interiors. `src/interiors/list.ts` also registers the UMC dining wing.

## Suggested work order

1. Add the Farrand stage and sitting wall, and the arch once a photograph settles its corner.
2. Photograph the Rec lobby, SEEC atrium and Events Center concourse, following each building's photo rules. For each picture, record date, position and direction.
3. Build the Rec lobby with the climbing wall as its focus. Leave locker rooms and staff areas closed.
4. Resolve the SEEC outline, then build the north atrium and add a Stampede stop.
5. Model one real underpass. The Regent tunnel is a good trial because it is short and close to C4C, Kittredge and Fiske.
6. Give the Village Center a proper exterior before opening its dining room.

## Method and limits

Public pages were requested with the User-Agent `photo-measure/1.0`. Most were read as text, so photographs and maps embedded in them were not measured. The route distances used the main checkout at the same commit. The December construction map was read for its project list, not its drawn boundaries. No site visit was made, and no student was asked whether these places feel right.
