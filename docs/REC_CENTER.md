# Recreation Center arrival

Walk from the plaza through the main door into the lobby, round the desk, past the gates and north to the climbing overlook. The stair, the lower hall, the arcade and the cardio floor are open too. The upper floor and the climbing hall can be seen but not entered.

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
| Climbing overlook | `campusVisit(115.4, -183.5, 0, -0.1)` |

To test entry and exit, start on the plaza and walk north. On the map, the Recreation Center leads to the same door. For the lower hall, walk down the stair from the opening: its top is at x 111.3, z -114.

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
- The gyms beside the lounge are not built. Their glass is frosted.
- The outline of the orange drum and the north end of the stair opening.
- The size of the lower hall and where its doors lead.
- The extent of the upper floor and the line of its balcony over the climbing hall.
- Number and place of machines, chairs, tables, plants, ropes and people.
- The shape and colour of the rock and every hold. One photograph guided them loosely.
- The windows of the climbing hall. They were already a guess in the outside model. The first on the west is left closed because the rock stands in front of it.
- The gates stand open. Vestibule doors and a second stair by the lounge are left out.
- Signs use plain letters, not the university's logo.

## Sources

- `docs/research/student-life.md` and `HANDOFF.md` in the main checkout
- Davis Partnership Architects, project page and photographs: davispartnership.com
- CU Recreation Services: colorado.edu/recreation, its pages on the main center, climbing gym and activity spaces
- CU Boulder Today, 9 January 2014, on the opening: colorado.edu/today
- Saunders Construction, RMH Group and Encore Electric project pages
- Himmelman Construction on the 2026 renovation. Its page did not load, so this rests on the search result.
- cubouldermap.com, unofficial, for the names of rooms

Photographs were used for measuring only. None are in the game or in git.

## Known limits

- `shell.ts` cuts the outside model open only in its close version. From 95 to 125 m away the whole version takes over, and its door and windows look solid.
- Tests cover walking, collision, the camera and the cut in the real outside model. The rooms have not been looked at in a browser yet.
