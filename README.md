# CU Boulder Sim

**[Play in your browser](https://jackjlong.github.io/cu-boulder-sim/)** · [Offline ZIP](https://raw.githubusercontent.com/jackjlong/cu-boulder-sim/gh-pages/CU-Boulder-Sim.zip) · [Next playtest proposals](docs/PLAYTEST.md)

Explore the University of Colorado Boulder in a third-person simulator by Jack Long. Start on Norlin Quad, cross the bridge at Varsity Lake, follow the creek to East Campus or save a postcard from your favorite spot.

![Opening view across Norlin Quad toward Norlin Library](docs/pictures/norlin-quad.jpg)

[Campus walks](#walks-to-try) · [Build locally](#develop-locally) · [Code and verification](docs/DEVELOPMENT.md) · [Workflow and releases](docs/WORKFLOW.md) · [Project history](CHANGELOG.md) · [Credits](THIRD_PARTY.md)

The [December 27 integration baseline](docs/BASELINE_2026-12-27.md) covers the seven playable buildings, movement measurements and known gaps. The online version and the ZIP are published by hand, so they can be older than what this page describes.

## Try the aerial tour in the local build

Choose **Fly over campus** from the welcome screen or the Esc menu. Pick Leeds, the UMC, Norlin Quad or Folsom Field. **Esc** skips the descent. Reduced motion gives you the same overview with instant arrivals.

- **Leeds** starts on the south approach. Follow the five stops through the atrium, café and Rustandy hall to Rustandy’s west exit. For a shorter route into Koelbel, enter under the arches on its west side and follow the lobby corridor to the atrium. Use the × on the guide to explore on your own.
- **UMC** starts facing the north porch. Walk straight in or use **Go inside** on the map. The doors open into the atrium, with the grand stair ahead. Climb it to the second-floor balcony, or turn left into the dining corridor. The grill is through the sandstone arches on the right. Approach a counter and press **F** to order, then carry it across the corridor to the empty booth in North Dining and press **F** again. The stage is at the east end. The [CU floor plan](https://www.colorado.edu/umc/maps/umc-first-floor-map) informed the order of the rooms and their approximate distances. The upper floors, openings, furniture, counter placement and menu are estimates.
- **Norlin Library** opens from the quad. Walk between the columns and through the main door into the west reading room, or use **Go inside** on the map. Pass the lounge to the study tables and look through the diamond windows of the old bay. It is built at real size from the [CU floor plan](https://libraries.colorado.edu/libraries-collections/norlin-library/norlin-library-floor-plans), good to about a metre. Heights, columns and furniture are estimates. The stairs, elevator, study rooms and east side are closed.
- **Folsom Field** lands outside the south gates. **Norlin Quad** returns you to the starting lawn.

## Show someone around in three minutes

1. Choose **Create your student**, then **Explore campus**. Press **X** to skateboard, push with **W** and try a kickflip with **Space**. Press **X** again to step off.
2. Press **U** to join the Quad social and **N** for a dance-off. Match the calls with **1**, **2** and **3**. Open the menu or map to pause the round. Traveling ends it.
3. Use **Esc** to visit **Leeds** on foot or start **Game day** at Folsom. For an aerial view outdoors, press **B** and hold **Space** to climb. Use **C** to descend.
4. Find **Varsity Lake** on the map with **M**. From the bridge, press **P** twice to make a postcard.

This is a single-player desktop playtest. The students you meet are simulated. The local build has walkable interiors at Leeds, the game-day stadium, the UMC, Hellems, the Rec Center, the Center for Community and the west reading room of Norlin Library. Many other landmarks are exterior models.

## Open the campus

**Online**, the first load can take around 30 seconds.

**On Windows**, download the ZIP, choose **Extract All**, then open the HTML file in Chrome or Edge. The extracted file also works without a network connection.

**With the standalone file**, open **CU Boulder Sim.html** in a current version of Chrome, Edge or Safari. The campus works offline.

**From source**, follow the [build steps](#develop-locally). On macOS, **Play CU Boulder Sim.command** also builds the site and prints a local URL to paste into Safari. It leaves browser choice to you.

Choose **Create your student** to change facial features, hair and clothing. Under **Outfit**, choose one of five campus looks and adjust individual pieces. Drag to rotate the model, zoom in on the face, or preview a walk or sprint. **Save student** keeps the look in this browser when storage is available. Use **Esc → Edit your student** to change it later.

Choose **Explore campus**, **Skateboard**, **Basketball**, **Leeds School of Business** or **Game day at Folsom** to begin. Short tips show the first keys, one at a time. The campus is made for computers, with a keyboard and a mouse or trackpad. A phone or tablet shows a short note instead.

### If the campus does not open

During a slow start you can wait for the remaining images. After 15 seconds the screen also offers **Try again**. It reloads the page and starts a new walk. Your current position and walking pin will be lost.

- **3D graphics unavailable** means the browser could not start WebGPU or WebGL 2. Close other graphics-heavy tabs or try a current version of Chrome, Edge or Safari.
- **Missing campus image** means a terrain or texture file did not load. Check the connection for the hosted version. For offline play, reopen an intact standalone file.
- **Graphics interrupted** can appear during a walk. Press **Enter** or choose **Try again** to restart.

### Controls

| Action | Keys and mouse |
| --- | --- |
| Move | WASD or arrows to walk at 2.3 m/s |
| Run | Hold Shift while moving to sprint at up to 7.1 m/s |
| Look around | Drag or use I J K L |
| Camera distance | Wheel or V |
| Jump | Space |
| Wave | Q on foot. A nearby student walking toward you may wave back. |
| Cheer | Y on foot |
| Skateboard | X to ride or step off, W to push, S to brake, A/D to carve, Shift for speed, Space to kickflip |
| Skate tricks | 1 ollie, 2 heelflip, 3 shove-it, 4 360 flip above 3.5 m/s on pavement |
| Catch and balance | Tap a trick key again just before landing for a clean catch. Hold C to manual and correct with W or S. |
| Basketball | O in the upper gym of the Rec Center, or on open level ground outdoors, where it calls up a goal. Walk and run with the ball. Hold Space and let go in the green to shoot. Walk in for a layup, run in for a dunk and keep Space down to hang. 1 starts a one minute shootout, 2 a game to 11 and 3 H-O-R-S-E, with everybody who has a ball at the same goal, or alone. Press O near a friend's goal to join in. O puts the ball away. The menu starts at the free throw line in the Rec. |
| Quad social | U outdoors to join the dance on Norlin Quad. Lead with 1, 2 or 3, or press F to dap up another student. Press U again or walk away to stop. |
| Dance off | Press N at the Quad social. Match six calls with 1 (Bounce), 2 (Heel step) or 3 (Hands up). Only the first move in each round counts. Press N again for a rematch. |
| Hoverboard | B on or off. Space hops, holding it climbs, C comes down |
| Scooter | T brings one. E rides a parked one, or steps off |
| Campus bus | E gets on at a stop, or off at the next one. F sits or stands, V looks from outside |
| Map | M or click the minimap |
| Hide or restore minimap and location | H while walking |
| Photo mode | P hides the interface, P again takes the picture, then Save PNG |
| Return to the quad | R |
| Menu, settings and credits | Esc |

## Walk to a place

Press **M** or click the minimap. Search for a name or select an outline. Choose **Walk here** to keep your position and start the guide. From the search box, you can also press **Enter** to walk to the highlighted result.

Choose **Campus walk** on the welcome screen to follow four stops from Norlin Library to Varsity Lake. The guide advances at each stop. The pause menu also offers a three-stop **South campus walk** from the UMC to Wolf Law.

Search for **The Lodge** on the map to walk or jump to the pool courtyard. The apartments and clubhouse are exterior models.

Try **Norlin Library** from the opening view. Walk straight across the quad and watch the distance count down from 74 m. The gold arrow turns with your view. The minimap stays north up, with a white arrow for your heading and a gold marker for your destination. The guide clears after you arrive within four metres.

- **Find an exit indoors.** Press **M** inside Leeds, Norlin, the UMC, C4C, Hellems or the Rec Center. The map frames the walking routes through the building. Mint lines show your level, muted lines show other floors, and gold dots mark exits. Select **Main Campus** to zoom back out.
- **Change your mind** by choosing **Walk here** again for another place. Browsing alone keeps your current destination. Use **×** to clear it.
- **Jump there** takes you to the front of a place at once, and **Go inside** to the rooms of Leeds, the UMC, Hellems, the Rec Center, C4C, Norlin Library or the stadium. Jumping or resetting to the quad clears the guide.
- **Follow the gold line** around buildings, water and trees. The preview gives a straight-line distance. After you confirm, the arrow points to the next turn and the distance follows the suggested walk. If the guide reads **Direct**, it could only find a bearing. It will try again as you move.
- **See where you are.** A building's name appears as you walk up to it.
- **Move the map** by dragging, and zoom with the wheel. **All campuses** shows the whole area and **Main Campus** comes back.

This is a game. Paths can cut across grass and roads, and the model simplifies underpasses, entrances and work zones. Use [CU’s map](https://www.colorado.edu/map/) for real visits.

## Walks to try

- **07 · Varsity Lake** leads straight across the sandstone bridge. Look right over the rail, then follow the shore for a view of both arches.
- **08 · Sewall Hall** faces the south garden. Walk around the west end and turn east under the arch to reach the courtyard.
- **09 · Folsom Field** looks toward the display above the south gates. Follow the curved facade to the east. Choose **Game day** to enter the stadium.
- **10 · Farrand Field** looks toward Farrand Hall. Stay west of the work fence and cross the field toward Baker Hall.
- **11 · Recreation Center** faces the arched entry. Choose **Go inside**, pass the desk on the right and follow the signs to the climbing lounge. Turn right from the lounge, then left into the cardio aisle. Facing the upper gym, take the stairs on the left, continue straight to the three courts or turn right into the hallway. You can also find the Rec by searching **pickleball**. Press **F** just inside the lobby to visit the rooftop courts and **F** again to return. You can walk around the nets and through the gap in the divider at its south end. There is no match mode. Follow the frontage west to the pool, or head east to Balch Fieldhouse and the bronze bison.
- **12 · Center for Community** looks across the lawn toward the covered doors. Walk in through any of the three, pass the host’s stand into the tall atrium and turn east for the dining room over the court. Come back by the same doors, or head west toward Willard Hall.
- **13–16 · Engineering to Wolf Law** — Look for the office tower, walk under the enclosed Engineering bridge from Regent Drive, take the steps down into the sunken court on the west side and head south past the Events Center toward Kittredge. Search **Fiske** for the dome.
- **17 · Code Talker Hall** — Take the creek path back toward the Rec. Look for the railings at the crossing.
- **18–19 · East Campus** — Walk from **AERO** to **SEEC**. Look for the pale sunshades at Aerospace and the skylights over the west entrance at SEEC.
- **20–21 · Williams Village and CINC** — Start among the residence towers and pin **C4C** for the long walk back. For the northern research area, jump to **CINC**.
- **22 · Leeds School of Business** faces the curved KOELBEL balcony and the tiled dome from the south lawn.
- **23 · Fiske Planetarium** faces the entrance doors, with the silver dome above.
- **Art and music** — Head east from the UMC to the Visual Arts Complex and CU Art Museum. Look for the ATLAS glass tower to the north. At Farrand Field, face west for the stepped Imig Music wing or east for the fenced Farrand site.
- **Historic buildings** — Walk south from the west end of the quad for Hellems and follow the center aisle between the curved seating banks to Mary Rippon’s stage. Look for the four columns at Guggenheim farther west. Woodbury faces Norlin Quad from the north.
- **Fountain Court** — Follow the paths around the UMC to its north side. Look over the fountain toward the square tower at Cristol. Type **Trumbo** in the map to find the basin. Search **North Dining** or **Alferd Packer Grill** to select the UMC. The map scale updates with zoom. The minimap widens at riding speed.
- **Science and housing** — Walk north from the UMC to Cristol, or west for Henderson and the steep gables of Hale. For Ramaley start behind Norlin, east of the library. From Farrand Field head north for Libby or south for Cheyenne Arapaho. Willard and Hallett are farther southeast.
- **University Theatre and McKenna** — Start at Old Main, turn south and cross the quad for the pale theatre front with two rows of arches. For McKenna, go northwest of Old Main toward Varsity Lake. The arcade is on its west court, and you can walk into it.
- **Science walk** — Start at Folsom Field, follow Colorado Avenue east and look south for Benson’s arched window between two stone globes. To the west, look for the light upper band of Gold Biosciences behind the bronze buffalo. Search for **JILA** to find the tall glazing and balcony near Imig.

Search by a CU building code such as **LIBR**, **MCKY**, **ECOT**, **ONKA** or **WLAW**. The map also recognizes **Mary Rippon**, **Warner Imig**, **ATLAS**, **Guggenheim**, **Gamow**, **Buff Pool**, **Franklin Field**, **C4C**, **JILA**, **LASP**, **CASE**, **VAC** and **IPF**.

The original 119 building records, stadium and Sewall Hall now connect to 3,097 additional footprint parts, including nearby city blocks. Of those parts, 165 carry names. These include separate wings, several pieces of the same building and some neighbors. The [district notes](docs/DISTRICTS.md) cover the mapped areas, comparisons with CU plans and estimates. CU South is outside the simulation.

Most buildings are exterior models. Walking uses a third-person camera.

## Develop locally

Use Node 22.18 or newer with npm. From the repository root, install the locked dependencies once and start the development server.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

For the production build and standalone file, run the following from the project root.

```sh
npm run check
npm run offline
npm run preview
```

A build replaces `dist/`. Keep a separate copy of `dist/CU Boulder Sim.html` after testing. The launcher runs `npm ci` only if Vite is missing locally. The runtime dependencies are Three.js and three-mesh-bvh.

Append `?shot=quad`, `?shot=portico`, `?shot=steps`, `?shot=west`, `?shot=old-main`, `?shot=macky`, `?shot=umc`, `?shot=baker`, `?shot=varsity`, `?shot=sewall`, `?shot=folsom`, `?shot=farrand`, `?shot=rec`, `?shot=c4c`, `?shot=engineering`, `?shot=events`, `?shot=kittredge`, `?shot=law`, `?shot=creek`, `?shot=east`, `?shot=seec`, `?shot=village`, `?shot=cinc`, `?shot=leeds` or `?shot=fiske` to the preview URL for a frozen third-person frame without controls. For live diagnostics use `?inspect` and call `window.campusSnapshot()` in the console. The same diagnostic flag enables `window.campusVisit(x, z, yaw, pitch)` with metres and radians. A yaw of zero faces north and −π/2 faces east. The optional `npm run check:browser` suite uses a separate Playwright installation with headless WebKit. See the [development guide](docs/DEVELOPMENT.md) for commands, module boundaries and testing details.

Independent project unaffiliated with the University of Colorado. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See [data, asset and rendering credits](THIRD_PARTY.md).
