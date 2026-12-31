# Historic core interiors: research inventory

Checked 2026-12-27. Covers humanities, arts, social sciences, administration, visitor services and neighboring halls, by code in `data/processed/boulder/codes.json`. This is research for planning interiors. It is not a floor plan and nothing here has been measured on site. **Built since:** the lobby and commons at Hellems.

## How to read this

**Evidence levels**

| Level | Meaning | What you can build |
|---|---|---|
| Photo | Official or project-team interior photos were viewed | Materials, colors and furniture. Sizes are still estimates |
| Text | An official page describes the inside, but no useful current photo was found | Named features only. Finishes around them are a guess |
| Rooms | Only room numbers and seat counts | Room signs and rough sizes. No look |
| None | No usable interior evidence | Keep the door closed |

**Rules used**

- Photos are for measuring and looking only. No photo is copied into this repo.
- "Seen" means it is visible in a published photo. "Guess" or "inference" means it is not confirmed.
- "Search only" means a search result said it and the page itself was not opened. Confirm before using.
- Entrances are OpenStreetMap points in scene metres (`x` east, `z` south, from `districts/sites.json`, `main-campus/core/buildings.json` and `main-campus/core/neighbors.json` in `data/processed/boulder/`). A mapped entrance is not proof that the door is public, unlocked or accessible.
- Seat counts come from the campus room list. They are capacity, not dimensions.
- Offices, clinics, studios, practice rooms, collections and staff areas stay closed.

**Sources used for many buildings**

- [Campus map](https://www.colorado.edu/map/). The "map" link in each entry opens that building.
- [Master Building List](https://www.colorado.edu/space-optimization/media/152): addresses and gross square feet (GSF). GSF covers all floors, not the footprint.
- [Technology-equipped classrooms](https://oit.colorado.edu/services/learning-spaces-technology/technology-equipped-classrooms/technology-equipped-classrooms): room numbers and seats. The page has no date.
- [Campus Architect, Klauder interiors](https://www.colorado.edu/fm/campus-architect): undated. Its Hellems and Ketchum text is older than their renovations.
- [1999 historic renovation fact sheet](https://www.colorado.edu/today/1999/02/03/cu-boulder-grandview-plan-includes-historic-renovation): strong detail, but 27 years old.
- [Past construction projects](https://www.colorado.edu/fm/cone-zone/past-construction-projects).

## Summary

| Code | Building | Evidence | Suggested use |
|---|---|---|---|
| HLMS | Hellems Arts and Sciences | Photo | Build first: lobby, atrium, classroom corridor |
| HEND | Henderson, Museum of Natural History | Photo | Build: lobby, stair, galleries, BioLounge |
| CASE | Center for Academic Success and Engagement | Photo | Build: atrium, ribbon stair, auditorium |
| MUS | Imig Music | Photo | Build: 2020s lobby, Chamber Hall |
| THTR | University Theatre | Photo (halls, before 2026 work) | Build after checking the 2026 upgrades |
| KTCH | Ketchum | Photo | Build: corridor and lounge |
| ECON | Economics | Text | Build: memorial vestibule only |
| ALUM | Koenig Alumni Center | Photo (mostly porch) | Build: porch and garden first |
| COTT | Gates Woodruff Cottage | Photo (one corner) + text | Later: library corner |
| MKNA | McKenna Languages | Text | Later: central stair hall |
| CLUB | University Club | Text | Later: hall and east lounge |
| CEDU | Continuing Education | Text | Later: fireplace room |
| WDBY | Woodbury | Text, 1999 | Needs a photo visit |
| HALE | Hale Science | Text + rooms | Needs a photo visit |
| HUMN | Eaton Humanities | Rooms | Needs a photo visit |
| GUGG | Guggenheim Geography | Text + rooms | Needs a photo visit |
| LBB | Lucile Berkeley Buchanan | Rooms | Needs a photo visit |
| ENVD | Environmental Design | Rooms | Needs a photo visit |
| ARMR | Armory | Rooms | Needs a photo visit |
| RGNT | Regent Administrative Center | Text (desks only) | Needs a photo visit |
| MUEN | Muenzinger, auditorium only | Photo (before 2026 work) | Possible: auditorium |
| MBE | Miramontes Baca Education | Text | Needs a photo visit |
| EKLC, CLRE | Ekeley, Clare Small | Rooms | Leave to the science inventory |
| MCOL | Bruce Curtis, museum collections | Text (access rules) | Keep closed |
| DEN, INFO, OB1, TB01 | Small academic buildings | None | Keep closed for now |
| UCTR, TB19, PFDC, ARCE | Administration | None | Keep closed |
| SLHS, WARD | Clinical buildings | Not a visitor scene | Keep closed |

## Best evidence: build these first

### HLMS: Hellems Arts and Sciences

- **Location:** 1550 Central Campus Mall. 117,625 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193881). Wraps the Mary Rippon Theatre.
- **Mapped entrances:** main (-162.57, 109.82). Others (-122.33, 120.42), (-127.86, 163.95), (-201.24, 116.78), (-196.96, 160.86). A point at (-209.63, 116.89) sits between Hellems and LBB.
- **Status:** gutted and rebuilt from summer 2023. In use from January 2026, formally reopened April 10, 2026. **Ignore any interior photo or plan from before 2026.**

**Layout cues**

- The north entrance opens to a bright lobby with a view through to the Mary Rippon Theatre ([A&S Magazine, 2026](https://www.colorado.edu/asmagazine/2026/04/10/home-humanities-home-liberal-arts)).
- Part of the floor between levels 1 and 2 was removed, and another opening links levels 2 and 3. Two new porches sit beside this central space ([architect's project text](https://www.architectmagazine.com/?p=319695), written during design). The first opening is confirmed in the [construction log](https://www.colorado.edu/fm/cone-zone/hellems-renovation).
- The east wing is new structure inside the old walls. Its corridor runs along the windows with study niches. Faculty offices are in the west wing.
- There are four accessible entrances, and both elevators reach every floor ([CU Boulder Today, 2024](https://www.colorado.edu/today/2024/11/22/hellems-renovation-features-multiple-upgrades-enhance-sustainability-inclusivity)). The east and west basements do not connect ([campus page](https://www.colorado.edu/culturalconnections/lactation-rooms)).

**What it looks like** (seen in the [Coloradan](https://www.colorado.edu/coloradan/2026/07/20/cu-boulders-hellems-building-reopens-after-renovation) and A&S Magazine photos)

- **Atrium:** warm wood-clad ceiling with exposed steel, two square skylights, a board-textured concrete column and beam, dark metal and glass guardrails, light wood strip floor.
- **Hanging art:** strands of small curved white porcelain pieces under the skylights. This is Jamie Bardsley, *Present Reflections*, 2025, about 25 x 10 x 9 ft. Four works were commissioned in all.
- **Atrium furniture:** long back-to-back sofa in dark and green, small round wood tables, pale patterned rug.
- **Classroom corridor:** terrazzo floor, black-grid windows on one side, walnut-toned slatted booths with green upholstery and globe pendants on the other, white slatted ceiling.
- **Upper common room:** exposed timber trusses, wood posts, blue bench niche, light wood floor. Its position is not published.
- **Murals:** one has a dark figure, red flowers, white palm leaves, mountains and an orange sky. Another shows hands on a gray torn-paper shape. Make original art in this spirit. Do not copy the works.
- **Stair:** pale stone or concrete treads, black pickets, wood handrail.
- **Entrance:** carved stone surround, dark doors, red sandstone paving, black rails.

**Café:** [Stinger's Cafe](https://www.colorado.edu/res/satellite-cafes/stingers-cafe-hellems) is open in Hellems. A wood-fronted counter with a shutter-like opening is seen at the atrium edge. That it is the café is an inference.

**Classrooms (seats):** E100 47, E110 78, E130 29, E140 19, E160 47. E1B01 49, E1B05 53, E1B10 78, E1B30 29, E1B40 19, E1B60 47. E200 to E260 repeat 47, 78, 29, 19, 47. N160, N170, N260, N270 29 each.

**Gaps:** floor plan, atrium size, café position, which doors are public or accessible, titles and places of the other three artworks. A [department page](https://www.colorado.edu/linguistics/resources-studentsfacultystaff) gives 7am to 10pm weekdays for CU people. No public hours were found. The language center (ALTEC) is listed under both Hellems and CASE.

### HEND: Henderson, CU Museum of Natural History

- **Location:** 1030 Broadway. 31,238 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/637677).
- **Mapped entrances:** main (-163.04, 205.19). Others (-187.01, 195.13), (-162.74, 189.66).
- **Visitors:** free. Tuesday to Saturday 10 to 4, Thursday to 7. Closed Sunday and Monday, and December 24 to January 4 ([plan your visit](https://www.colorado.edu/cumuseum/visit/plan-your-visit)).
- **Ways in:** the north door by the Mary Rippon Theatre has the ramp. The south door faces Broadway and has steps down, then up. The elevator is at the west end of the lobby ([visit page](https://www.colorado.edu/cumuseum/visit)).

**Layout cues** (from the museum's [visual guide](https://www.colorado.edu/cumuseum/sites/default/files/attached-files/2024cumnh_social_story.pdf), 2023 content)

- **South entry:** four steps down, then a split stair going up or down. The Campus Architect calls the lobby and split stair among Klauder's finest.
- **Main level:** front desk and shop, fossil gallery on one side, a second gallery opposite. A stone-trimmed arch frames the grand stair up.
- **Second floor:** restrooms on both sides of the stair and a photo wall.
- **Lower level:** left to anthropology, right to the BioLounge. The Discovery Corner is behind a picket gate. A hexagon-tile mural and a drinking fountain are nearby.

**What it looks like**

- **Desk:** wood counter, glass case, dark wall with logo, a lion-skull donation box.
- **Fossil hall:** large brontothere, touch table, trackway display, video screen.
- **Stair:** red and white botanical banners.
- **Lower hall:** polished patterned floor.
- **Discovery Corner:** treehouse, light table, fossil dig.
- **BioLounge** (seen on the [BioLounge page](https://www.colorado.edu/cumuseum/biolounge), 2026 remodel): clusters of dark wood columns that flare into a curved wood-fin canopy, glowing white seed-shaped pendants, dark green-gray walls, light plank floor, round and oval walnut tables, tan seats, low open bookshelves, framed prints. **Do not use the old white-ceiling BioLounge in the guide.**

**Current gallery names:** Life Through Time, Innovations, Campus Connections, BioLounge, Discovery Corner ([exhibits](https://www.colorado.edu/cumuseum/exhibits)). Campus Connections probably replaced the guide's Tree Space. That is an inference.

**Gaps:** dimensions, current plan, where Campus Connections is. The guide's hours are out of date. The Triceratops is at SEEC, not here.

### CASE: Center for Academic Success and Engagement

- **Location:** 1725 Euclid Ave, on top of the Euclid garage. 248,460 GSF, which appears to include the garage. The building alone is about 115,000 sq ft. [Map](https://www.colorado.edu/map/?id=336#!m/347439).
- **Mapped entrance:** (42.03, 253.4). Opened July 2018.

**Layout cues** ([Bora](https://bora.co/project/university-of-colorado-boulder-center-for-academic-success-and-engagement/), [OZ Architecture](https://ozarch.com/our-work/center-for-academic-success-and-engagement-university-of-colorado), [Coloradan](https://www.colorado.edu/coloradan/2018/12/01/cu-around-case-building))

- Two halves split by an outdoor passage and joined by glass bridges. A large stair rises from Euclid. A grassy bank meets the campus side.
- The entry level is the second floor, with a welcome desk.
- A wood-clad ribbon stair climbs a bright three-level atrium to the auditorium.
- Two top-floor terraces face the Flatirons.

**What it looks like**

- **Atrium:** white walls, triangular louvered skylight, large ceiling fan, blond wood stair sides, pale treads, polished white floor, interior glass overlooks.
- **Desk:** gray and wood, with the building name behind it.
- **Lounge:** dark blue-gray chairs, a "Start here." mountain wall graphic, black glass doors.
- **Auditorium:** faceted gray ceiling with black light slots, dark seats with wood backs, one large screen.
- **Outside the auditorium:** carpeted lounge, wood wall, big opening into the hall.
- **Art:** bronze buffalo "Silver & Gold", alumni portraits and window murals.

**Rooms (seats):** E220 30, E224 30, E230 43, E240 120, E250 42, E260 27. Chancellor's Hall and E330 are event spaces.

**Gaps:** auditorium capacity is 250 in a [2018 CU article](https://www.colorado.edu/today/2018/07/05/case-building-set-open-first-4-programs-move) and 300 from OZ. A later [renovation added event space](https://www.colorado.edu/cmdinow/2025/11/17/then-and-now-fall-2025) and its location is not given, so 2018 photos may be wrong in places. The fourth-floor admissions session room (E422) is search only. It is not known whether the desk is staffed.

### MUS: Imig Music

- **Location:** 1020 18th St. 158,613 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193889).
- **Mapped entrances:** main (133.24, 264.6) and (129.12, 297.07). Other (178.81, 268.87). Service, keep closed: (197.27, 310.46), (197.14, 284.42).
- **Main source:** [photo gallery and addition plans](https://www.colorado.edu/music/photo-gallery-expanded-imig-music-building). Also the [2021 opening article](https://www.colorado.edu/today/2021/09/17/cu-boulder-college-music-unveils-long-anticipated-building-addition).

**Layout cues**

- The addition has a long east-west corridor. Chamber Hall is at the west end. Choral, percussion, theater rehearsal and Ensemble Hall are on the south side.
- A link on the north side joins the old building by stairs and elevator.
- From the 18th Street door, Grusin is a short walk left and the new recital hall is right. This comes from a [2019 article](https://www.colorado.edu/music/colorado-music-magazine-2019/feature/beatiful-new-home-for-music) written before it was built.

**What it looks like**

- **Lobby:** tall space, orange-toned wood panels, dark slatted ceiling, zigzag line lights, slatted wood bridge, dark mottled floor, red-brown benches, blue accent wall, black-framed doors.
- **Chamber Hall:** red-stained wood slats, tilted panels, floating red wood ceiling panels, three tall black-grid windows behind the stage, grand piano.
- **Ensemble Hall:** gray-brown wood grid walls, triangular ceiling panels, white bell pendants, light floor, green-gray retractable seats.

**Public halls:** [Grusin, C112](https://cupresents.org/venue-details/12/grusin-music-hall-c112), 500 seats with a published seating chart. [Chamber Hall, S102](https://cupresents.org/venue/131/chamber-hall-s102/), 113 seats (118 in the 2021 article). Ensemble Hall, S134, 150 in 2021 and 104 elsewhere (search only). Halls are open around events, not all day.

**Gaps:** no Grusin interior photo was reviewed. The join between old and new is unclear. The 2020 laser scan caught the addition under construction, so do not use it here. Keep studios and practice rooms closed.

### THTR: University Theatre

- **Location:** 1515 Central Campus Mall. 71,239 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193994).
- **Mapped entrances:** main (-215.49, 45.48). Other (-204.86, 58.03). Service, keep closed: (-234.41, 69.22).
- **History:** the old Buckingham Library, with later additions and a 1989 renovation ([history](https://www.colorado.edu/masterplan/node/203)).

**Layout cues**

- From the lobby, stairs on the right follow a maroon stripe up to the Loft. The box office is one flight down by the left stairs. The east entrance has an elevator ([Loft](https://cupresents.org/venue-details/19/loft-theatre), [Roe Green](https://cupresents.org/venue-details/14/roe-green-theatre-indoors)).
- [Venues](https://www.colorado.edu/theatredance/facilities-reservations/performance-venues): Roe Green, 412 seats, second floor, east wing. Irey, 150, west wing. Loft, 125, top floor, four columns in the room.

**What it looks like** (before the 2026 work)

- **Roe Green:** dark blue to plum side walls, orange-brown panels at the back, curved stage front, dark seats, small balcony, hanging sound panels.
- **Loft:** all black, square columns, lighting grid.
- **Irey:** pale sprung floor, mirrors, dark green ceiling.

**Gaps:** new seats, carpet, ramp and screen were [planned for Roe Green in 2026](https://www.colorado.edu/today/2026/04/22/2027-sundance-film-festival-linked-building-upgrades-slated-begin-may). No photo confirms the finished room, so seat and carpet colors may have changed. No lobby photo was found.

### KTCH: Ketchum Arts and Sciences

- **Location:** 1775 Central Campus Mall. 57,765 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193913).
- **Mapped entrances:** main (91.62, 69.03). Others (54.3, 60.4), (53.96, 76.97), (16.85, 68.56).
- **Status:** built 1938, inside gutted in 2015, finished by February 2016.
- **Layout cues:** classrooms on one floor with offices above ([2015](https://www.colorado.edu/asmagazine/2015/03/16/ketchum-arts-sciences-undergoing-major-renovation)). Every floor has a furnished public area with whiteboards ([2016](https://www.colorado.edu/asmagazine/2016/02/17/celebrating-renovation-and-bright-future)).

**What it looks like** (also [HCM2 project page](https://hcm2.com/projects/ketchum-arts-sciences-building-university-colorado))

- **Corridor:** reddish herringbone wood-look floor, white walls, blue-gray pilasters with vertical lights, framed tack panels, high-backed oak bench.
- **Lounge:** striped gray-green armchairs, oak-framed whiteboard, high tables, drum lights, brown and teal carpet.
- **Stair:** oak caps, ribbed gray treads, black handrails, black-grid window.

**Rooms (seats):** 1B44 26, 1B60 30, 1B64 19, 1B71 48, 1B84 25, 1B87 47.

**Gaps:** floor plan and a classroom photo. It is not confirmed that the old stair-hall ceilings survived 2015.

### ECON: Economics

- **Location:** 1445 Central Campus Mall. 29,605 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193844).
- **Mapped entrances:** main (-305.3, 107.79) and (-305.5, 80.72). Others (-322.94, 81.13), (-322.6, 108.49).
- **Visitor feature:** a First World War memorial vestibule ([department history](https://www.colorado.edu/economics/node/44)). "RESPECT" is set in red stone in the sidewalk and "MEMORIA" is over the door.
- **Inside the first doors:** marble walls and floor. The names of the dead from Colorado, Utah and Montana are listed under their state seals. A floor stone reads "1917 REMEMBER 1918".
- **Elsewhere:** fireplaces in the basement and on the first floor, with original wood trim, doors and paneling. The ballroom was lost in 1954.
- **Rooms (seats):** 2 38, 13 43, 16 20, 117 48, 119 47, 205 40.
- **Take care:** treat the memorial with respect. Never invent names for the walls. Leave them unreadable until they can be checked.
- **Gaps:** photos, marble color, size. The text says the northwest entrance. Which mapped point that is needs checking.

### ALUM: Koenig Alumni Center

- **Location:** 1202 University Ave. 9,781 GSF. Built 1884. [Map](https://www.colorado.edu/map/?id=336#!m/193918). No mapped entrance.
- **Visitors:** the office is open weekdays 9 to 5 ([visit](https://www.colorado.edu/alumni/about/visit)). Rooms can be [rented](https://www.colorado.edu/alumni/resources/rent-koenig-venue): living room 50 people, dining room 30, backyard 200.
- **Seen outside:** red-orange brick, wraparound porch with gray deck, white rails, multi-pane gray-blue doors, wall lanterns, white octagonal gazebo, string-lit tent.
- **Glimpsed inside:** gray wainscot, light stair balusters, table lamps.
- **Gaps:** floor plan and clear room photos. A fireplace or library in today's rooms is not confirmed. An old photo on a [Coloradan page](https://www.colorado.edu/coloradan/2018/10/30/then-and-now-gates-woodruff-womens-studies-cottage) is historic only.

## Good text, few or no photos

### COTT: Gates Woodruff Women's Studies Cottage

- **Location:** 1160 Broadway. 5,229 GSF. Built 1884. [Map](https://www.colorado.edu/map/?id=336#!m/193875). No mapped entrance.
- **Text (1999 fact sheet):** cherry bookshelves, stained hardwood floors, antique lights, Victorian-style stenciling, original winding mahogany stair.
- **Seen in one [2018 photo](https://www.colorado.edu/coloradan/2018/10/30/then-and-now-gates-woodruff-womens-studies-cottage):** a library corner with dark red-brown shelves to the ceiling, honey wood floor, red patterned rug, cream patterned wing chair, small round pedestal table, cushioned window seat.
- **Gaps:** plan, stair photo, current state, whether visitors may walk in.

### MKNA: McKenna Languages

- **Location:** 1505 Pleasant St, behind Old Main and west of Macky. 23,113 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193936). Mapped entrance (-217.31, -101.44).
- **Text (Campus Architect):** central stair hall with polished stone floors and steps, wrought iron rail and newel, iron drapery hardware. A large carved limestone fireplace is boxed in and only visible from a small north room.
- **Rooms:** 204, 18 seats. The [Max Kade German Room](https://www.colorado.edu/gsll/german/max-kade-german-room) is 112.
- **Gaps:** photos, stone color, current condition. The old living room became a language lab, so do not show it as a grand room.

### CLUB: University Club

- **Location:** 972 Broadway. 28,197 GSF. Built 1939. [Map](https://www.colorado.edu/map/?id=336#!m/193988). No mapped entrance.
- **Text (Campus Architect):** central hall little changed, east lounge with its original fireplace and wood floor, original drapery hardware and some furniture.
- **Use today:** offices, plus [social sciences advising](https://www.colorado.edu/artssciences-advising/academic-advising-coaching-locations) by appointment. Rooms (seats): 4 47, 6 22, 10 15, 13 42.
- **Gaps:** photos, the date of that description, whether the lounge is open to visitors.

### CEDU: Continuing Education

- **Location:** 1505 University Ave, white brick, at 15th St. 19,347 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193828). No mapped entrance.
- **Visitors:** in-person service weekdays 9 to 4:30 ([contact page](https://ce.colorado.edu/about-us/connect)).
- **Text (1999 fact sheet):** a 1921 fraternity house. The Greek letter Delta appears over the main-floor fireplace, in the iron stair rail and in the stone over the front door.
- **Gaps:** photos and current condition. The fact sheet gives 1550 University. Use 1505.

### WDBY: Woodbury Arts and Sciences

- **Location:** 1600 Pleasant St, joined to Eaton. 13,573 GSF. Built 1890. [Map](https://www.colorado.edu/map/?id=336#!m/194006). Main entrances (-125.61, -55.12), (-125.07, -67.55).
- **Text (February 1999):** marble pillars in the front entry, a pair of decorative glass windows, a Victorian-style classroom on the first floor.
- **Use today:** advising check-in at room 109, by appointment.
- **Gaps:** the building was [renovated in 1999](https://www.colorado.edu/masterplan/history/woodbury-arts-sciences-building-1890), so none of those features is confirmed today. No interior photo.

### HALE: Hale Science

- **Location:** 1350 Pleasant St. 41,791 GSF. Built in the 1890s, wings 1910. [Map](https://www.colorado.edu/map/?id=336#!m/193879). Main entrances (-350.17, -44.59), (-350.38, -70.41).
- **Text:** quarter-sawn oak woodwork was restored in the early 1990s ([history](https://www.colorado.edu/masterplan/node/199)). The 1999 sheet also praises its masonry, floors and windows.
- **Rooms (seats):** 270 188 (lecture hall), 230 88, 240 40, 260 40, 236 27, 235 15.
- **Gaps:** no interior photo or plan. Stair shape, floor material and wall colors are unknown. Oak trim is the only safe cue.

### GUGG: Guggenheim Geography

- **Location:** 1475 Central Campus Mall. 23,572 GSF. Opened about 1909 as the law school. [Map](https://www.colorado.edu/map/?id=336#!m/193877). Main entrance (-288.3, 65.63).
- **Text:** four levels with an elevator. Classrooms are on the ground and second floors, offices on the first. The ramp is on the south side ([layout page](https://www.colorado.edu/geography/facilities/guggenheim-building-layout), undated).
- **Status:** a renovation is [proposed but not funded](https://www.colorado.edu/today/2026/12/18/cu-boulder-outlines-capital-priorities-preserve-historic-buildings-support-student), so model today's building.
- **Rooms (seats):** 205 47, 3 37, 206 37, 2 36, 6 29.
- **Gaps:** no interior photo. Lobby finishes are unknown. Do not copy the office layout.

### RGNT: Regent Administrative Center

- **Location:** 2055 Regent Dr. 92,084 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193961). Main entrances (327.44, 493.88), (327.62, 454.59). Service, keep closed: (370.18, 477.36).
- **Visitor desks:** [Admissions 125](https://catalog.colorado.edu/undergraduate/admissions/), weekdays 9 to 5. [Registrar 101](https://www.colorado.edu/registrar/students/registration/portal/offline-business). [Bursar](https://www.colorado.edu/bursar/services) and [Financial Aid](https://www.colorado.edu/financialaid/contact) 175. A drop box is outside the south doors by the ATM.
- **Gaps:** no interior photo, plan or finishes. Room numbers and signs are the only safe cues.

### MBE: Miramontes Baca Education

- **Location:** 2445 Kittredge Loop, outside the historic core. 127,440 GSF. Formerly Fleming. [Map](https://www.colorado.edu/map/?id=336#!m/193871). Main entrance (604.72, 759.59). Others (695.53, 755.92), (626.28, 762.75).
- **Text:** a flexible first-floor lobby. A student lounge has four portrait murals by Jasmine Baetz ([photo page](https://www.colorado.edu/education/school-education-fleming-building)). Room 260 hosted the unveiling of a 2025 mural by Danielle SeeWalker ([article](https://www.colorado.edu/education/2025/03/02/new-mural-led-cultural-events-board-school-education-students-centers-indigenous-wisdom)). The article does not say the mural is in that room.
- **Rooms (seats):** 155 150, 156 86, 157 86, 154 84, 102 and 103 30, 104 and 105 28, 171 to 173 30, 170 24.
- **Gaps:** the photos on that page were not studied, so colors and furniture are not recorded. Check them before a visit. Do not copy the murals.

### MUEN: Muenzinger, auditorium only

- **Location:** 1905 Colorado Ave. 152,360 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193937). Mapped entrances main (164.87, 30.57), others (118.53, 24.96), (131.93, 14.83).
- **Visitor feature:** the E050 auditorium, 398 seats, home of the International Film Series. The accessible ground-level entrance is on the east side near Stadium Plaza ([Sundance venues](https://www.colorado.edu/sundance/venues)).
- **Approach (seen):** a plaza with a tall stone portal between two outdoor stairs, and a covered passage with a wide arch.
- **Inside (seen, before the 2026 upgrade):** steep stepped floor in gray carpet, black folding seats, stepped honey-wood panels along dark side walls, white ceiling with many round lights, brown curtains beside the screen, wood panels and a chalkboard below it.
- **Gaps:** 2026 work added a wider screen, sound and wall treatment. The finished look was not found. The rest of the building belongs to the science inventory.

## Room list only

### HUMN: Eaton Humanities

- **Location:** 1610 Pleasant St. 61,138 GSF. Dedicated 1999, joined to Woodbury. [Map](https://www.colorado.edu/map/?id=336#!m/193885). Main entrances (-75.67, -43.23), (-75.77, -71.41).
- **Known:** basement (1B) plus three floors. The lobby is large enough that a [2017 conference](https://www.colorado.edu/hsc2017/conference-venue-program) held registration and a dinner there.
- **Rooms (seats):** 1B50 285, 1B80 74, 1B90 52, 1B70 26, 1B45 22, 1B35 19. 150 155, 135 74, 125 45, 190 34, 186 26, 180 24, 145 22, 160 20. 250 97, 245 20, 270 20. 335 16, 370 20.
- **Gaps:** no interior photo, plan or finishes. An atrium is not confirmed. This is the biggest gap for a busy building.

### LBB: Lucile Berkeley Buchanan

- **Location:** 1500 Central Campus Mall, just west of Hellems. 46,496 GSF. The former Education building, [renamed in 2021](https://www.colorado.edu/today/2021/02/11/cu-regents-approve-renaming-2-campus-buildings). [Map](https://www.colorado.edu/map/?id=336#!m/193852). Mapped entrance (-226.17, 164.88), plus the shared point noted under HLMS.
- **Known:** a [student program](https://www.colorado.edu/masp/masp-is-moving) has a community room, quiet study and computer lab on the first floor. That is program space, not a visitor room.
- **Rooms (seats):** 220 103, 155 53, 231 36, 341 36, 346 36, 143 32, 153 24, 251 24, 330 24.
- **Gaps:** photos, finishes, plan.

### ENVD: Environmental Design

- **Location:** 1060 18th St. 60,412 GSF. [Map](https://www.colorado.edu/map/?id=336#!m/193861). Main entrances (124.75, 163.74), (124.86, 190.18), (124.98, 216.02). Exit only (152.68, 190).
- **Known:** studios, lecture rooms and exhibit space ([catalog](https://catalog.colorado.edu/undergraduate/colleges-schools/environmental-design/)). Rooms (seats): 120 65, 122 30, 211 18.
- **Gaps:** photos and plan. The [FAQ](https://www.colorado.edu/envd/future-design-buffs/frequently-asked-questions) points to a video tour from basement to third floor. It was not watched and is the best next step. A 15,000 sq ft maker space is search only.

### ARMR: Armory

- **Location:** 1511 University Ave. 24,978 GSF. Built about 1915. [Map](https://www.colorado.edu/map/?id=336#!m/193794). No mapped entrance.
- **Known:** journalism and media classes ([history](https://www.colorado.edu/coloradan/2018/11/05/then-and-now-armory-building)). Rooms (seats): 218 28, 206A 22, 206B 22, 209 20, 211 20, 1B01 16.
- **Gaps:** photos, plan, and whether the drill hall volume survives. Descriptions of "broad stairs" and a 1986 restoration belong to Macky, not here.

### EKLC and CLRE: pointers to the science inventory

- **EKLC, Ekeley Sciences:** 1601 Central Campus Mall. [Map](https://www.colorado.edu/map/?id=336#!m/193853). Main entrance (-80.47, 89.95). A renovation with new student study space was due in January 2026. Rooms (seats): E1B20 109, E1B50 46, E1B75 32, M203 30. **Gap:** no photo, and completion is not confirmed.
- **CLRE, Clare Small:** 1725 Pleasant St. [Map](https://www.colorado.edu/map/?id=336#!m/193824). No mapped entrance. Rooms (seats): 207 80, 208 36, 209 35, 302 35, 104 34, 301 32, 211 30, 212 24. The basement [herbarium](https://www.colorado.edu/cumuseum/research-collections/botany-section-university-herbarium-colo) is by arrangement only. **Gap:** no photo.

## No interior evidence: keep closed

| Code | Location | What is known | Gap |
|---|---|---|---|
| DEN | 1080 Broadway. [Map](https://www.colorado.edu/map/?id=336#!m/193838). Entrances (-207.46, 193.94), (-226.35, 193.02) | [Center for Asian Studies](https://www.colorado.edu/cas/2024/01/16/cas-has-new-home) since winter 2023-24. Red brick on the east side, white brick with terra cotta elsewhere | Whole interior |
| INFO | 1045 18th St. [Map](https://www.colorado.edu/map/?id=336#!m/193981). No mapped entrance | Information Science department home | Whole interior |
| OB1 | 1201 17th St. [Map](https://www.colorado.edu/map/?id=336#!m/224596). No mapped entrance | Small academic offices. The map's tenant list may be old | Whole interior |
| TB01 | 1715 Pleasant St. [Map](https://www.colorado.edu/map/?id=336#!m/193983). No mapped entrance | [Built 1898 as a hospital](https://www.colorado.edu/masterplan/node/201), now academic offices | Whole interior |
| MCOL | 1440 Central Campus Mall. [Map](https://www.colorado.edu/map/?id=336#!m/193809). Entrances (-263.01, 131.93), (-310.63, 132.45) | Museum research collections. [Tours by appointment](https://www.colorado.edu/cumuseum/research-collections/paleontology/policies-procedure/access-collections), up to 10 people. The public museum is HEND | Not a visitor scene |
| UCTR | 914 Broadway. [Map](https://www.colorado.edu/map/?id=336#!m/193986). No mapped entrance | Senior administration offices | Not a visitor scene |
| TB19 | 924 Broadway. [Map](https://www.colorado.edu/map/?id=336#!m/193987). No mapped entrance | CU system offices | Not a visitor scene |
| PFDC | 1305 University Ave. [Map](https://www.colorado.edu/map/?id=336#!m/205907). No mapped entrance | Very little is published | Use and interior |
| ARCE | 3100 Marine St, East Campus. [Map](https://www.colorado.edu/map/?id=336#!m/193792) | Administrative and research offices | No visitor cues found |
| SLHS | 2501 Kittredge Loop. [Map](https://www.colorado.edu/map/?id=336#!m/193976). Entrance (705.05, 544) is an estimate | Teaching building with a clinic | Private. Do not model the clinic |
| WARD | See the campus map | Student health | Private. Not researched |

## Photo visit list

Most useful first. Public areas only, with no people in frame where possible.

1. **HLMS:** each entrance, atrium from both ends, café, stair, one corridor, the public floor map if posted.
2. **HUMN:** both entrances, lobby, main stair, one corridor, outside room 1B50.
3. **HEND:** lobby, split stair, grand stair arch, gallery entrances.
4. **HALE:** entry hall, stair, oak trim, floor.
5. **RGNT:** both main doors, lobby, the public side of the service desks.
6. **ECON:** memorial vestibule and floor stone, and which door leads to it.
7. **GUGG, WDBY, MKNA:** entry hall and stair in each.
8. **THTR:** lobby, maroon stripe stair, Roe Green after its upgrade if open.
9. **MUS:** where the old building meets the addition, and Grusin at a public event.
10. **LBB, ENVD, ARMR, MBE:** entry and main corridor in each.
11. **COTT, CLUB, CEDU, ALUM:** ask at the front desk before photographing.

For scale, include a door in each photo. A standard door is about 7 ft tall, which is an estimate until measured.

## Notes on `codes.json`

These were noticed during research. Nothing was changed.

- `CLRE` says "Claire Small". The university spells it **Clare Small**.
- `INFO` matches the current name. Older sources call it the Technology Learning Center.
- `MBE` was Fleming, and `LBB` was Education, in older sources.
- The Master Building List has buildings with no entry in `codes.json`: JESS (Richard Jessor, 1440 15th St, home of the Institute of Behavioral Science), 1135BRD, GCOT, TB88, VPMP. JESS matters most, since it is social science.

## Left out on purpose

- **Covered in other inventories:** LIBR, UMC, KOBL, ATLS, VAC, MCKY, MAIN, engineering, athletics, housing, and the science and East Campus buildings.
- **Needs an owner:** WLAW (Wolf Law) was not researched here. Check that another inventory covers it.
