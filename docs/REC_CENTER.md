# Recreation Center arrival

Walk from the plaza through the main door into the lobby, round the desk, past the gates and north to the climbing overlook. The stair, the lower hall, the arcade and the cardio floor are open too. Turn right in the climbing lounge and follow the cardio aisle. At the step machines, go straight into the upper gym, turn right down the court hallway or climb the stairs on the left. The balcony above the lobby and the climbing floor itself are view-only.

The railing behind the lounge seats encloses a second stair. Its lower flight is estimated and closed to players. The playable stair up starts on the left at the cardio junction.

This is the lobby as photographed from 2014 to 2022. The entrance and its services area were renovated in 2026, with a new desk, floors, lights and turnstiles. No public photo of the finished work was found, so the new look is not modelled.

Code: `src/interiors/rec/`. After any change to the rooms, run `node --experimental-strip-types scripts/interiors/bake.mjs rec`.

## Try it

Run `npm run dev`, open the page with `?inspect` and use `campusVisit(x, z, yaw, pitch)` in the console. Yaw 0 looks north.

| Place | Call |
| --- | --- |
| Plaza, facing the door | `campusVisit(106.7, -92, 0, 0.05)` |
| Just inside | `campusVisit(106.7, -100, 0, 0)` |
| Stair and curved opening | `campusVisit(112.1, -110, 0.07, 0.05)` |
| Arcade, looking west | `campusVisit(101.6, -104.8, 1.57, 0)` |
| Upper gym entrance | `campusVisit(126.05, -183, 0, 0.05)` |
| Across all three courts | `campusVisit(178, -193, 1.3, 0.08)` |
| Climbing overlook | `campusVisit(115.4, -183.5, 0, -0.1)` |

To test entry and exit, start on the plaza and walk north. On the map, the Recreation Center leads to the same door. For the lower hall, walk down the stair from the opening: its top is at x 111.3, z -114.

## Upper gym

From the desk, pass the gates to the right, keep going north past the stairs and turn right at the climbing lounge. Go left past the cardio equipment, through the opening beside the glass. Press **M** to see the path back to the lobby.

The north gymnasium follows the surveyed shell and roof. The clear floor spans about 62 by 29.4 m. The [lounge photograph](https://davispartnership.com/wp-content/uploads/2013/09/CU_rec_06.jpg) and [gym photograph](https://davispartnership.com/wp-content/uploads/2013/09/CU_rec_07.jpg) from Davis Partnership show the glass, exercise equipment, suspended goals and white trusses. The model fits three 84 by 50 ft courts under that roof. The count in this hall, line placement, benches, second set of sports markings, scoreboard and exact connection to the lounge are estimates. You can play at all six goals: press **O** in the gym to take a ball. `src/basketball/` draws the red rings and the nets, because they move, and `BOARD_IN` in `plan.ts` places both them and the boards.

## Rooftop courts

Press **F** just inside the main entrance to reach the east side of the roof. Press **F** anywhere on the roof to return to the lobby. This is a shortcut for the game. The route between the lobby and the rooftop stair has not been verified. The divider has a gap at its south end so you can visit all three courts.

[CU Recreation’s outdoor court photograph](https://www.colorado.edu/recreation/facilities/student-recreation-center/courts/tennis-courts) shows light blue pickleball markings over white tennis lines, a wheeled net with a center strap, flat floodlights and dark fencing on a low wall. The roof position follows the laser scan. Six portable nets, a pair per tennis court, are an estimate. So are the locations of the poles, divider and opening. The fence omits wire to reduce flicker. The nets stop the walker, and the perimeter stops both walker and camera. There is no match mode.

## Where the shape comes from

| Part | Source |
| --- | --- |
| Outer walls, doors, windows, floor and roof heights | `src/halls/recCenter.ts`: survey way/46275951, the 2020 laser scan and one solved photograph. Not changed. |
| Main floor -4.4 m, lower floor -7.95 m | Scan of the plaza and the pool court |
| Desk, wall behind it, gates, stair, curved opening, window piers, orange drum, arcade seats, lounge | The architect's photographs, read by proportion. About 0.5 m near the desk, 1 to 2 m farther off. |
| Barn-wood wall, black canopy, yellow fascia, signs | CU photographs from 2022 |
| Climbing hall | The survey's north wing, 12 m by 29.5 m inside. CU gives 38 ft of roped climbing. Floor to ceiling is 11.85 m. |

## Guesses

- Ceiling heights, to about 0.3 m.
- The outline of the lounge, its closed doors, and everything on its west wall.
- The hallway ends at closed doors. The adjoining rooms and the rest of the upper level beyond the landing are unfinished.
- The outline of the orange drum and the north end of the stair opening.
- The size of the lower hall and where its doors lead.
- The extent of the upper floor and the line of its balcony over the climbing hall.
- Number and place of machines, chairs, tables, plants, ropes and people.
- The shape and colour of the rock and every hold. One photograph guided them loosely.
- The windows of the climbing hall. They were already a guess in the outside model. The first on the west is left closed because the rock stands in front of it.
- The gates stand open. Vestibule doors are left out.
- Signs use plain letters, not the university's logo.

## Sources

- [Student life research](research/student-life.md)
- Davis Partnership Architects, project page and photographs: davispartnership.com
- CU Recreation Services: colorado.edu/recreation, its pages on the main center, climbing gym and activity spaces
- CU Boulder Today, 9 January 2014, on the opening: colorado.edu/today
- Saunders Construction, RMH Group and Encore Electric project pages
- Himmelman Construction on the 2026 renovation. Its page did not load, so this rests on the search result.
- cubouldermap.com, unofficial, for the names of rooms

Photographs were used for measuring only. None are in the game or in git.

## Known limits

- `shell.ts` cuts the outside model open only in its close version. From 95 to 125 m away the whole version takes over, and its door and windows look solid.
- Tests cover walking, collision, the camera and the cut in the real outside model. The lobby and rooftop shortcut were checked in Chrome on macOS.

### Climbing lounge ceiling

The curved opening in the Davis Partnership lounge view rises above the seating toward the cardio machines. The model uses the adjacent cardio ceiling as its upper limit. The 6.5 m depth, curved edge, beam spacing, glazing height and lighting are inferred. The raised ceiling continues over the stair. The footprint and walkable floor stay fixed. The inspection camera at (118.7, −2.95, −169) with yaw −0.36, pitch 0.19 and vertical field of view 70° looks across the seats at the opening.


### Court hallway and stair

A visitor confirmed the right turn into a hallway and the left flight between the climbing wall and cardio machines when facing the gym. The 19.7 m corridor, its doors, the two step machines, the 25 risers to the existing upper level and the viewing window at the landing are estimates. A photograph looking back down the stairs and one looking along the corridor would help locate the next connection.

Use the [saved inspection views](buildings/views.json) to compare the junction, both turns and the landing. The guide includes both branches. The main overlook remains reachable underneath the landing.

### Upper gym structure

The Davis Partnership gym photograph shows white trusses with diagonals rising toward the ends, beams above the trusses, paired ducts, padded columns between the windows and a dark gallery edge. The gallery deck sits 3.7 m above the floor in the model, estimated from the doors. The truss divisions, second duct pair, side rafters and dark panels on the west wall are inferred. The gallery remains view-only.

The bag cubbies and glass screen keep their existing position beside the entrance until a reverse view confirms their orientation. The stairs reached from the cardio aisle lead to the climbing overlook landing. The separate stair visible at the gym gallery has no verified connection to that landing.
