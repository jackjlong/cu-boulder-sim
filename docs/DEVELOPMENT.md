# Working on CU Boulder Sim

The [README](../README.md) says how to play and how to run the code. The [workflow](WORKFLOW.md) covers branches and releases, and the [changelog](../CHANGELOG.md) what changed and when. A [note from December 27](BASELINE_2026-12-27.md) has the movement measurements.

The source, processed data, public assets and lockfile in the same Git revision form one build.
Vite replaces `dist/` on each build. Never use a generated HTML file as source.

## How a frame reaches the screen

1. `index.html` provides the canvas and controls. `src/main.ts` loads the static or embedded media, starts Three.js and coordinates the frame.
2. `src/campus.ts` assembles the world from the list in `src/sites.ts`. Ground, footprints, surroundings and walking constraints share local metres. Positive x points east, positive y up and positive z south.
3. `src/walk.ts` reads input. `src/motion.ts` resolves movement, jumps, collisions and camera clearance. `src/student.ts` poses the avatar.
4. `src/visibility.ts` limits geometry for the camera and sun. Check shadows, reflections and the transition between visible building ranges when changing it.
5. `src/navigation.ts` joins the screens in `src/screens/`: the menu, settings, map, photo mode, tips and the one hint area. A ride or game puts its hint there with `hints.put(source, rank, line)`. Words that can change in any frame go through `write()` in `src/screens/write.ts`, which leaves a translated page alone. `src/map.ts` owns the places and their names, and `src/wayfinding/atlas.ts` draws the plan. `src/postcard.ts` produces the saved view.

### One look

`src/surfaces/` owns the light, sky, haze, film tone, materials, trees and grass. Its [README](../src/surfaces/README.md) lists the calls, and `lab.html` shows them alone. `src/palette.ts` owns the paint colors. Before the first frame `applyLook()` in `src/look.ts` pulls bare materials toward their palette family and gives them light wear. The [style guide](STYLE.md) has the rules.

### Sites

A site is one building, or one outdoor place, in its own module. It exports an object that says what it adds, and `campusSites` in `src/sites.ts` lists them all. `campus.ts` loops over that list and names no building, apart from the two walls it uses to skip hidden geometry. To replace a building, edit its file. To add one, write its file and add one line at the end of the list.

```ts
// src/exampleHall.ts
import type { Elevation, Site } from "./site.ts";

function createExampleHall(ground: Elevation, buildings: Group) {
  const group = new Group();
  group.name = "example-hall";
  // Add meshes here. campusMaterial(buildings, "sandstone-walls") borrows the shared stone.
  return group;
}

export const exampleHallSite: Site = {
  name: "Example Hall",
  footprints: ["Example Hall"],
  low: [[{ x: 10, z: 4 }, { x: 12, z: 4 }, { x: 12, z: 4.2 }, { x: 10, z: 4.2 }]],
  walk: (base) => (x, z) => (x > 10 && x < 12 && z > 0 && z < 4 ? Math.max(base(x, z), 1.2) : base(x, z)),
  clear: [[8, 14, 0, 20]],
  build: (ground, buildings) => ({ group: createExampleHall(ground, buildings) }),
};
```

If `walk` is a smooth slope over drawn steps, add `treads: (base) => (x, z) => height or null` with the level top of each step. The student's feet then land on them. A `walk` that goes up in steps needs no `treads`.

`src/site.ts` documents every field. All but `name` are optional.

| Field | What it does |
| --- | --- |
| `footprints` | Mapped buildings this site draws, by core name, core id (`"way/123"`) or district number. The generic passes then skip them. The mapped outline of a core or district building still blocks the walker by itself. |
| `build` | Makes the building, after the shared halls. Its fixed meshes are merged by material. |
| `props` | Makes outdoor pieces that need only the ground, before trees are placed. It can return its own rings, a walking surface and an `animate` step. |
| `facade` | Draws a claimed core footprint into the shared batches instead. See below. |
| `rings`, `low`, `high` | Outlines that stop walker and camera, walker only, camera only. Trees keep off `rings`. |
| `ownWalls` | Set it when `rings` holds every wall of the building. The mapped outlines of its `footprints` then stop nobody, so porches and passages stay open. |
| `shade` | Outlines with soft shade at the ground. The same as `rings` unless given. |
| `grade`, `walk` | Wrap the ground height, or only the walker's height. |
| `field` | Sports turf. |
| `clear`, `clearPlanted` | Ground with no trees, or with surveyed trees only. An area is `[west, east, north, south]`, a circle or a function. |
| `trees` | Trees placed by hand. |

Rules:

- A site module must not import `campus.ts`, `terrain.ts`, `perimeter.ts` or `sites.ts`. Those read the list, and a loop between them stops the page from loading.
- Leave the order of the list alone. The comment above it says what depends on it.
- A tree opening must not draw random numbers. `src/planting.ts` draws them in a fixed order for the whole campus.
- `src/sites.test.ts` checks that each footprint exists and has one owner. `src/testWorld.ts` builds its walls from the same list, so new rings reach the walking tests by themselves.

#### Moving a core hall into its own file

For a hall such as Denison, put the model in `src/halls/` and register it in the appropriate list under `src/halls/lists/`. Claim the surveyed footprint in the site. For an open passage, provide complete collision rings and set `ownWalls` so the survey outline does not block the passage. Test both the walk through it and a solid wall beside it.

### Digging into the ground

The land is one net of right triangles, `src/ground/heights.json`, made from the laser scan by `scripts/ground/heights.ts`. Triangles are down to 1 m near walks, walls and banks, and larger where the ground is even. `src/ground/land.ts` reads it. The picture, the walker and the rides use the same triangles. `src/ground/landings.ts` lets the ground down where it would come up through the landing of a door. Outside the scan (x -420 to 1000, z -330 to 950) the heights come from the 24 m grid of the districts, bent to meet the scan. Leeds keeps a finer patch of its own, `src/leedsGround.ts`.

Everything painted on or standing on the ground is baked too, by `node --experimental-strip-types scripts/ground/paint.ts` in about 12 seconds. Run it again when the outline of a hall, a walk or a street changes. It writes these files into `src/ground/`:

- `tex/campus.png`: how far each point lies from the edge of a street, a walk or a bed. `paint.ts` turns that into sharp edges at any distance. One picture holds everything, because a material may only read sixteen.
- `marks.json`: kerbs and road paint. `street.ts` builds them square by square as the walker comes near.
- `trees.json`, `turf.json` and `low.json`: trees, where grass blades stand, and the walls, steps and shrubs of the scan.

It reads `scripts/ground/measured.json`, which `measure_paving.py`, `measure_marks.py`, `measure_low.py` and `pack.py` made from the brightness and the shapes in the laser scan. Those need the raw scan, which is not in the repository.

The land beyond campus is `src/foothills.ts`, from `country.json` and `tex/country.png`. `scripts/ground/country.py <folder>` downloads the public elevation data and `scripts/ground/country.ts <folder>` bakes it. Land farther than 9 km is drawn nearer and smaller, so it fits in front of the camera's far plane.

To dig a hole such as the Folsom bowl, give the site a `grade` that wraps the elevation function, as `gradeBowl` does. It is applied to every corner of the net. Then run `node --experimental-strip-types scripts/ground/heights.ts`, which makes the net fine along the new edges. `src/ground/land.test.ts` fails if you forget. Stairs and decks go in `walk`, as `bridgeWalk` in `src/varsitySite.ts` does. Walls that should stop only the walker go in `low`.

### Daylight and sky

`createLight()` sets one sun, one sky, its fill light and one haze for the whole campus. The sun stands where the almanac puts it at `campusTime`, or at the other hours in Settings, which are listed in `main.ts`. The golden hour is 5:40 pm. Twenty minutes later the trees to the west shade most of the Quad. Three shadow maps cover 16, 70 and 260 m. The nearest is drawn every frame and the two wider ones take turns. Every map looks 270 m toward the sun for what casts, and under a low sun even the nearest draws the distant trees. During startup `light.survey()` looks down on the campus once and records what covers the ground, so porches and courts lose sky light. The fill light and the light in rooms are read from flat pictures (`src/surfaces/fill.ts`, `src/interiors/surface.ts`), because every further kind of picture that a shader reads, such as a cube, takes Safari a fifth of a second longer to build.

At night the moon takes the place of the sun, with its shadows. It is placed by hand. A place can ask for night while somebody is there: `const leave = holdHour("night")` in `src/screens/settings.ts`, then `leave()` gives the player their own hour back. Norlin's windows hold a picture of the Quad, which is taken again when the hour changes.

`addLight({ at, color, strength, reach })` from `src/surfaces/` adds a lamp, a fire or a stage light. It returns `move`, `set` and `remove`, and all three are cheap enough for every frame. Give `aim` and `spread` for a spotlight, and `shine` for a glow round the lamp itself. It lights the ground, walls, trees and people, throws no shadow and shows only at night. It also passes through walls, so keep `reach` short. Sixteen lights at most reach any one square of 8 m. `src/ground/lamps.ts` stands posts along the walks and lights the lamps and doors that the halls note in `src/kit/lit.ts`. Where the posts stand is a guess. Something drawn without light, such as a printed sign, needs `dimmed()` or `daylight`, or it glows at night.

`createPipeline()` draws the scene, adds contact shade, smooths it over time, applies the film curve and sharpens a little. Smoothing needs to know where every point was in the last frame. Anything drawn to a side picture must use `drawTo`, so its shaders are shared with the main view.

A distant tree is a flat picture. It arrives leaf by leaf behind the full model, which then goes leaf by leaf. Do not fade a tree by pixels: where only one of the two covers the sky, it shows as a pale ghost.

A shader may read sixteen pictures, and the ground reads all sixteen. With one more, WebGPU leaves the whole ground out and says so only in the console. `src/ground/pictures.test.ts` counts them. `pairedMap()` puts two gray pictures into one.

### Startup and recovery

The title screen is a film over the campus. `public/loop.mp4` runs from the first moment, with its own first picture, `public/poster.jpg`, in front until it does. On Play it fades into the campus. Any calm film that ends where it begins will do. The campus is not drawn behind the film once it is ready. A copy without a film, such as the standalone file, shows the live campus with the slow camera of `src/opening.ts`. Reduced motion shows the picture alone. `?inspect` calls such as `campusVisit` take the film away.

The small script in `index.html` runs independently of the application bundle. It starts the film and keeps a press on Play until the campus is ready, while the button fills. Building the campus keeps the page too busy to answer for seconds, so a line on the button creeps from the first moment. The browser moves it without the page. `src/title.ts` then carries the press out. The script can also offer a reload if the module never starts. Minimal inline styling keeps the action readable without the site CSS. When serving the static build, preserve these inline blocks and the relative paths. If a host enforces a content security policy, account for the exact inline blocks in that build. Allow workers from `blob:` as well, or Safari 26 to 27.2 falls back to its slow start.

`src/startup.ts` controls the status text, retry focus and whether the campus can receive input. The canvas, controls and dialog start inert. The window keyboard handlers also check this state. `src/main.ts` registers for image completion before creating the campus. While the images load, `lookRound()` draws what stands within 120 m of the start on every side, only to ask for its shaders. The game waits for the images and those shaders. Two frames behind the title then draw the shadows and the library reflection, and the controls are released. `linkPrograms()` builds the rest of the campus shaders behind the title and during the first steps. After 15 seconds the title says that a first visit can take a minute, in Firefox at once because its first start takes longer. After 45 it offers to reload. Neither cancels pending requests.

Shaders are most of the wait on a first visit. Safari takes up to a second for each, and builds them side by side only when nothing waits for one. So no draw waits: `drawAhead()` leaves out whatever needs a shader that is not built yet and has it built in the background, during play too. Whatever joins the scene later, such as rooms or a ride, appears once its shaders are ready. To have it ready early, put it into the scene before `linkPrograms()`.

No first visit is shorter than the build of its longest shader. That is the one for people, and noise made it long: a compiler writes noise out again wherever it stands, and Microsoft's took 17 seconds over 34 places. `findNoise()` in `src/people/paint.ts` now works all of it out in ten places, before anything reads it, and a test counts them. Give a new surface its noise once as well, and keep it out of branches that use the same value.

Opening before the last shader needs a browser that builds them beside the picture. `buildsBeside()` in `src/programs.ts` names those: Chrome and its relatives, and Safari since 27.3. Safari 26 to 27.2 builds one after another, in the line that also draws. There `src/shaderWorkers.ts` has workers build each shader first, several at once. The system keeps the result, so the page gets the same shader within a few milliseconds. In any other browser, and with WebGL 2, the game still waits for every shader. So do stills and `?inspect`. To see the start as a player does, use `?inspect&fit`. Until the last shader is built, only a few are built at a time, halls change to their far version at once instead of fading, and `src/fit.ts` does not judge the pace for the first ten seconds. So that a slow graphics chip does not stutter that long, `timePicture()` there times a few pictures while the title still hides them, and the game starts with the size that suits the chip. In a tab behind the others this last step waits until somebody comes to it. WebGPU and WebGL 2 tell in different ways when the chip has finished a picture, and `chipDone()` in `src/programs.ts` knows both.

Some browsers give an older graphics chip a reduced form of WebGPU. Three takes it, but the map of the wide shadows is too large there and the shading pass cannot be built, so the campus stays black. `wholeWebGPU()` in `src/programs.ts` asks first, and WebGL 2 draws there.

With WebGL 2 the browser finishes a shader only when it first draws with it, which takes a fifth of a second in Safari. Safari ends the game when one call waits longer than 15 seconds, so such draws must never pile up. `finish()` in `src/main.ts` therefore draws the campus behind the title in steps of about a second, and `drawAhead()` waits after each first draw. A chain of `and` or `or` in a shader becomes nested branches there and can take seconds to build. Use `min` and `max`, as `src/interiors/dig.ts` does.

The M3 downloads after the first playable frame. It uses the loading manager only to resolve the URL of its model, so a failed car never enters the campus image error handler. The static site serves the compressed model separately. The offline build embeds a byte-checked copy in the same asset table as the pictures. If the model is pending or unavailable, selecting the car explains why and leaves the player in control. A late arrival never changes the current ride.

A failed image can still trigger the loading manager’s completion callback. Preserve the first error and prevent both late completion and queued animation callbacks from revealing a broken scene. Losing the graphics device also closes the dialog. Three only logs a shader that the browser refuses, so `refused()` in `src/programs.ts` stops the start when it is one that every picture needs. Retry reloads the same URL and creates a fresh renderer and walk. If WebGPU failed at the start or was lost within the first minute, the retry draws with WebGL 2. `history.state` carries that, so a copied link does not.

### Students

Students come in two builds, broad and narrow, drawn at four distances. The player is the broad one. Change their shapes in `scripts/people/body.mjs`, the hair strands in `scripts/people/locks.mjs` and the bone weights in `scripts/people/build.mjs`. The standing pose is in `src/people/postures.ts`. Cuffs, hems and the amount each part grows with the build live in `src/people/fit.ts`. What the player wears is `casual` in `src/people/style.ts`. Keep the order of the choices and colours there when adding to them, because players in a room send one another their numbers.

Run `node scripts/people/build.mjs` to rebuild `src/people/data/pieces.bin` and commit it with the source. For a quick iteration, a name like `m-tee` rebuilds just matching parts and reuses the rest from `PEOPLE_CACHE` (default `/tmp/people-cache`). Rebuild everything before checking the result since nearby pieces affect shading. Then look at both builds. `node scripts/people/look.mjs /tmp/people.png rest` draws them side by side without a browser. To play as the narrow one, set `frame` to 1 in `casual`. A test fails until you put it back. With each, walk toward the camera, run, then check the view from behind on campus.

### Rides

`src/rides/` holds the jetpack, the hoverboard, the bike, the skateboard, the scooters and the campus bus. `index.ts` joins them to the walker, the keys, the hint and the camera, and `main.ts` calls it at five points in a frame. A ride moves the player through `walker.ride`, so the walking code knows nothing about any of them.

- `hoverboard.ts`, `scooter.ts` and `busDriver.ts` are plain maths with no scene, and `rides.test.ts` rides them. `boardModel.ts`, `scooterModel.ts` and `busModel.ts` draw them.
- `Z` opens the strip of rides. `src/rides/choices.ts` supplies the names and order for both the strip and Controls. Add the action in `src/rides/index.ts`.
- `jetpack.ts` flies the jetpack and `jetpackModel.ts` draws it. On the ground the walker walks as ever with the pack on. In the air, on a roof and on the field at Folsom the pack carries the player. `openSpot` in `hoverboard.ts` finds the ground where a flying player is let off.
- To draw someone else's jetpack from its state alone, call `create()` on one shared `createJetpackModel()`. Each frame, pose the figure with `onJetpack(t, state)`, place it with `hang(figure, state)`, and put the pack at `onBack(pose)`. A thrust of 0 on the ground means the player is on foot, so draw the walk.
- `bike.ts` rides the bike on the wheels of `scooter.ts` with its own numbers. `createLegs` turns the pedals, stands the rider up to sprint and puts a foot down at rest.
- To draw someone else's bike, keep one `createLegs()` for each rider and give it their speed each frame. Put the model at their place with `rock(legs)` added to the lean, call `set({ ...legs, steer })`, and pose the figure with `onBike({ ...legs, steer, speed })` in the frame of the bike.
- `downwash.ts` is the dust, clippings and leaves a jetpack blows about. One of them serves any number of jetpacks: call `blow` for each and `update` once. `grassWash` in `src/surfaces/grass.ts` bends the drawn grass under the player's own.
- **Z** then **6** calls the M3 on the nearest clear street. While driving, **1** restarts on Colorado Avenue and **E** parks or gets back in. `carStart.ts` chooses a lane, `car.ts` handles grip and drifting, and `carModel.ts` draws the Blender mesh in `m3.bin`. Pedestrians keep moving through the car without affecting its speed. Only the local player sees the car.
- `loop.json` is the line the front axle of a bus follows. `node --experimental-strip-types scripts/bus-loop.ts` makes it from the mapped streets. Run that again if a street on the loop moves, then run the tests. `clearOfBuses` in `route.ts` drops any tree that stands on the line.
- The stops are `busStops` in `busDriver.ts`. Those marked `real` are named on CU's pages. The Folsom Field and Leeds stops, and one bus driving this whole circle, are ours.
- The flying board and the jetpack keep above `roofs.ts`, a height map of every solid taken from the drawn triangles. It fills over the first few seconds, a few milliseconds a frame, and neither can climb until it is done.
- `pose.ts` fits the poses in `src/people/postures.ts` to the rides. `people.places` lists the people near the player. Buses stop for them, and `courtesy.ts` steers boards and scooters around them.

### Playing together in development

Built copies always run solo. The room client and its chat controls are available in Vite development. To try them locally, run `npm run rooms --prefix server` and open the Vite development URL with `?together=ws://127.0.0.1:8787`. The room tests use the same separate `wrangler.rooms.jsonc` configuration.

`src/together/wire.ts` is everything players tell one another: where they are, what they ride, what they wear, a wave or a phrase. The game and the server both read it. It touches no page and no scene, and it rebuilds every message from the parts that are allowed. Add new rides, dances and phrases at the end of their list, because only the place in the list is sent.

`server/` runs the rooms on Cloudflare and has its own packages, so the game does not need them: `npm ci --prefix server` once.

- `room.ts` is one room as plain logic. `room.test.ts` fills it without a network, as part of `npm run check`.
- `worker.ts` joins it to Cloudflare. A `Room` holds up to 24 people and sends who moved ten times a second. The `Lobby` seats newcomers in the fullest open room. The server supports invited rooms through a six-character code on the WebSocket URL. The game does not yet offer an invite flow.
- `npm run check --prefix server` runs all of it on this computer with 27 pretend players. `npm run rooms --prefix server` keeps it running on port 8787, and `npm run bots --prefix server -- http://127.0.0.1:8787 24 60` fills a room for a minute.
- Nothing is kept: no accounts, no names, no places, no messages. A room is gone when the last person leaves.

People type to one another in an open chat. `words.ts` decides what may be sent. Ordinary swearing may. Slurs, threats, sexual messages, links and phone numbers may not, and the writer hears why. `blocked.ts` holds the words as numbers, because this repository is public. Add more with `node --experimental-strip-types block.mjs < words.txt` in `server/`, one on each line. Several people who report the same player take that player out of the room. The rule is in `room.ts`.

What people play together goes through `Shared` in `src/together/shared.ts`: a clock that everyone shares, who is here, `tell` and `hear`. The server passes the news on and knows nothing about the games, so a new game needs only a name at the end of `games` in `wire.ts`. Send what starts something and when, and let every computer work out the rest. `alone()` gives the same thing with nobody else in it, and `testRoom()` in `testShared.ts` puts several players into one test.

The player's side is the rest of `src/together/`. `index.ts` joins it to the walker and the scene. With no server it is never made: in the offline file, on GitHub Pages, and on this computer unless the address names one, as in `http://localhost:5173/?together=ws://127.0.0.1:8787`.

- `line.ts` is the connection. It starts with the first step, comes back by itself after 1, 2, 5, 10 and then every 30 seconds, and says at most one short thing about it.
- `post.ts` decides when to send a place: ten times a second while something changes, and every five seconds otherwise or when alone.
- `track.ts` works out where somebody is between two places. It draws them about 150 ms in the past, waits longer on a slow network, carries on for a moment when nothing arrives and then lets them stand.
- `crowd.ts` draws them with the figures the campus already has. Indoors the height they send picks the floor.
- `chat.ts` is the line on Enter and the last messages above it. What others write is only ever put on the page as text. Muting goes by name and lasts until the page is closed. While somebody types, `navigation.ts` keeps every key from the rest of the game.
- `sharing.ts` is `Shared` for a room on the server.
- `acting.ts` is what the player does toward others: the eight phrases, the dances on 1 to 3 and the dap on F. The keys work only while somebody else is in the room. `moving.ts` has the moves for both sides, and everyone dances to the server's clock.
- `names.ts` writes names and words over people's heads as part of the page, so they are not in photos. `sight.ts` hides them behind halls. A roof over either end does not count, because people stand under porches.
- `mounts.ts` has one row for each ride another player can be on, and the types ask for one when a ride is new. `ownRide` there says what the others are told about the player's own ride. A jetpack is `worn`, so it is drawn on the body after the body has its pose. With its engines off the wearer walks, dances and daps like anybody else.

The tests in `src/together/` run without a page. For the rest, open two windows with the address above.

### Walking destinations

`src/wayfinding/destination.ts` picks an exterior point in local metres. Check modeled collision boundaries before adding an approach. The bearing is clockwise from north on the map. Adding camera yaw gives the on-screen direction. The map preview uses that bearing. On first confirmation, `src/wayfinding/routes.ts` rasterizes walls, trunks and mapped paths into a one-metre grid. Weighted A* favors paved paths and limits work to 175,000 discovered cells. Line-of-sight checks reduce turns. A detour triggers replanning. A failed plan exposes a direct bearing. The four-metre arrival radius lets the walker stop before a closed facade. The guide can cross lawns and streets.

The outer mesh, routes and collision code use the same east-positive x and south-positive z coordinates as the historic core. See [district coverage and regeneration](DISTRICTS.md). Keep elevated connectors out of ground collision. Inspect their underside and verify a continuous crossing.

`src/wayfinding/guide.ts` keeps the map preview separate from the active pin. Confirming the preview resumes play with the same walker. Only the navigation controller handles resets and viewpoint jumps. Update the guide after movement and paint markers before the numbers and player arrow.

### Walking inside a building

`src/interiors/` lets the walker into a building through its own doors, with no loading screen. `src/interiors/list.ts` lists the buildings. The first is `src/leeds/interior/`: read it as the full example.

- `world.ts` builds the rooms a few milliseconds at a time once the walker is within 70 m, draws them within 160 m, and picks what stops the walker.
- `collider.ts` holds floors, walls, furniture and ceilings as plain triangles. The walker carries a height, so floors can lie above each other. A step of up to 0.36 m is climbed. Use a smooth ramp for a stair, which `flight()` adds by itself. `flight()` also records the drawn steps, and `walker.treads(x, z)` gives the one under a sole on the walker's own level.
- `camera.ts` keeps the camera in the room. Outdoors nothing changes.
- `hollow.ts` cuts the outside model where the rooms are. Nobody edits the outside model for this. A hall from `src/kit/` cannot use `shell` and `hollow`: its rooms open it with `createOpener`, as in `src/interiors/c4c/`.
- `dig.ts` leaves out the ground where `dug` says that floors lie below it.
- `build.ts` and `parts.ts` collect walls, floors, lamps, signs and furniture. `assemble.ts` turns them into a few meshes for each part of the building.
- `surface.ts` lights them. Sunlight is live. Lamps, sky and bounced light are worked out beforehand by `scripts/interiors/bake.mjs` and stored in three pictures. A window drawn as a light needs `sky: true` in its skin, or it stays bright at night.
- `guide.ts` leads the map guide through the rooms to the door that suits the place.

A small building:

```ts
// src/shed/interior/index.ts
const S = { wall: { color: 0xeeeeea }, floor: { color: 0x716b66, polish: 0.04 }, tube: { color: 0xfff6e6, glow: 2 }, oak: { color: 0xc3945a, wood: 0.4 } } satisfies Record<string, Skin>;
export const grid: GridBox = { min: [0, 0, 0], cells: [12, 5, 10], step: 0.85 };
const doors = [{ spec: { x: 5, y: 0, z: 8.1, width: 1.8, way: "z", leaves: 2, name: "Shed, south door" }, leaf: glassLeaf(S.oak, S.oak) }] as const;

export function* collect(b: Builder) {
  // Name, bounds and the point its mirrors are seen from.
  b.enter("hall", [0, 10, 0, 3, 0, 8], [5, 1.5, 4]);
  b.floor(S.floor, 0, 10, 0, 8.7, 0);
  b.ceiling(S.wall, 0, 10, 0, 8, 3);
  // Skin, the axis it faces, where it stands, the side the room is on, from, to, low, high, holes.
  b.wall(S.wall, "z", 8, -1, 0, 10, 0, 3, [[4, 6, 0, 2.4]]);
  b.wall(S.wall, "z", 0, 1, 0, 10, 0, 3);
  b.wall(S.wall, "x", 0, 1, 0, 8, 0, 3);
  b.wall(S.wall, "x", 10, -1, 0, 8, 0, 3);
  strip(b, S.tube, 5, 3, 4, 2.4, "x", 1);
  table(new Piece(b, 3, 0, 4), S.oak, S.oak, 1.6, 0.8, 0.74);
  yield;
}

export const shed: Interior = {
  name: "Shed",
  plan: [[0, 10, 0, 8], [4, 6, 8, 8.8]],                 // rooms, and the doorway to 0.6 m outside
  entry: 0,
  doors: doors.map(({ spec }) => spec),
  shell: ["shed-outside"],                                // the group that draws the outside
  hollow: [[0, 10, -0.1, 3.1, 0, 8], [4, 6, 0, 2.4, 8, 8.5]], // rooms, and each opening through the wall
  dug: [[0.2, 9.8, 0.2, 7.8]],                            // ground not to draw, where floors lie below it
  paths: [[[5, 0, 8.6], [5, 0, 2]]],                      // lines for the map guide
  *build() {
    const builder = new Builder();
    yield* collect(builder);
    return yield* assemble({ builder, grid, doors, light: { light: "...", grid: "...", mirrors: "..." } });
  },
};
```

Rules:

- Add the building to `list.ts`, to `BUILDINGS` in `bake.mjs` and its `tex` folder to `IMPORTED` in `scripts/offline.mjs`. Then run `node --experimental-strip-types scripts/interiors/bake.mjs shed draft`, and without `draft` before you commit. Bake again after any change to walls, lamps, colors or furniture: the pictures only fit the rooms they were made from, and a test checks that.
- `collect` runs in Node for the baker and the tests. It must not touch the page. Anything that needs a renderer comes in through `build(tools)`, as the seated people of Leeds do.
- Outer walls must stop the walker, because the building's outline no longer does inside `plan`. Windows made with `glazing()` stop them too. Give stairs and balconies a `rail()`.
- Set `partial` when only some doors of a building open. The map then keeps the surveyed entrances more than 20 m from an open door. Norlin Library does this for its east side.
- A door is a destination when it has a `name`. Set `place` to the map's name for the building if that differs.
- Copy `src/leeds/interior/route.test.ts`. It walks every line of `paths` both ways, checks the camera, and sends random walkers around to find gaps and drops.

## Where campus changes belong

| Change | Start here |
| --- | --- |
| Buildings, roads, landscape, exterior context | `data/processed/boulder/main-campus/` contains the local records. See [source credits](../THIRD_PARTY.md). |
| Additional districts | `scripts/districts.py` writes the data. `src/districts.ts` defines work fences, crossings and planting. `src/perimeter.ts` and `src/districtFronts.ts` build the exterior mesh. |
| Core buildings | `src/worlds/boulder/main-campus/core/` owns the footprint catalogue, district builders, shared facade parts and render batches. |
| Grounds, trees | The sibling `grounds/` and `landscape/` directories own generation and validation. |
| The list of sites, tree openings, collision | `src/sites.ts`, `src/site.ts`, `src/planting.ts` and `core/hallsSite.ts`. See [Sites](#sites). |
| Leeds and the stadium | `src/leeds/` (Koelbel and Rustandy) with the ground around it in `src/leedsGround.ts`. `src/stadium/` holds the bowl, Dal Ward, Champions Center, Balch and the practice field, joined to the campus by `src/folsom.ts` and `src/dalWard.ts`. Read the [reference brief](MAIN_CAMPUS_REFERENCES.md) first. |
| Every other hall | One file each in `src/halls/`, drawn with the parts in `src/kit/` and listed in `src/halls.ts`. This includes the UMC, Engineering, Kittredge, Fiske, Wolf Law and the Events Center. Halls round the Norlin Quad are in `src/halls/lists/quad.ts`. Their doors, stairs and porches are walked in `src/quad.test.ts`. |
| Grounds beside a hall | `src/umc.ts`, `src/arts.ts`, `src/north.ts`, `src/south.ts`, `src/sewall.ts` and `src/halls/rippon.ts`, the outdoor theater, hold steps, rails, lamps, seating and planting, not the halls. `src/varsitySite.ts` defines the lake and its bridge and `src/varsity.ts` draws them. |
| Rooms and doors | `src/interiors/` and `src/leeds/interior/`. See [Walking inside a building](#walking-inside-a-building). |
| Building names on approach | `src/wayfinding/facing.ts` picks the building ahead. `src/wayfinding/label.ts` shows its name. |
| Environment | `src/surfaces/`, `src/look.ts`, `src/terrain.ts`, `src/perimeter.ts`, `src/foothills.ts`, `src/people.ts`, `src/air.ts`, `src/breeze.ts`, `src/reflections.ts` and `src/programs.ts` |
| Playing together | `src/together/` and `server/`. See [Playing together](#playing-together-in-development). |
| Browser and offline builds | `vite.config.ts`, `scripts/offline.mjs`, `public/` and `THIRD_PARTY.md` |

### Changing a facade

Read the building's ring and entrances in the processed data first. In `core/`, `footprints.ts` exposes that data without a renderer. `buildings.ts` first asks the site that claims a footprint. A site with its own model supplies the whole facade, including entrances. Unclaimed halls use the shared fallback.

Import the shared contract from `facade.ts` in district modules. Append geometry to its material buckets and instances. The dispatcher closes each footprint's material ranges once. `batches.ts` turns the result into shared meshes. This keeps district code independent and lets visibility trim whole buildings. A site with its own mesh claims its `footprints`, which keeps them out of the ordinary wall pass.

Check the doorway both from the path and while jumping away from the wall. The camera, player and visible trim need to agree. Verify from ground level before relying on a map outline.

### Computers only

The campus always shows the same detail, for a keyboard and a mouse or trackpad. Only the number of dots in the picture follows the computer (`src/fit.ts`) or the player's Picture setting. The script at the top of `index.html` decides who gets it. A phone or tablet, whose main pointer is a finger, gets a page of its own with the title film and a button that hands on the link. Nothing after the open `<template>` loads there. A touchscreen laptop still plays. Keep the script and template ahead of every tag that fetches a file. The narrow rules in `src/style.css` are for small windows and zoomed pages.

## Verification sequence

Run from the repository root with the locked dependencies installed.

`npm run look -- hale` draws a hall on the processor, with no browser: south, north, west, east and a slanted view from above, on one labelled sheet. Name several halls, or a list such as `quad`. `--far` draws the distant version. `--photo <file> --view "x,y,z,yaw,pitch,hfov[,roll]"` puts the photo on the left and the hall on the right; `python3 scripts/photo_camera.py` works that camera out from a few points. Panoramas are for measuring only, since `look` draws flat pictures. The ground is the one the game uses. Pictures go in `checks.local/look/`. The drawing has no textures, light or shadows, so the finished hall still needs one look in the game.

1. `npm run check` runs `scripts/check.mjs`, which type-checks the app, runs every `*.test.ts` file under `src` and validates core buildings, landscape and grounds, all at once. The core check also builds district batches on a slope and inspects geometry and visibility ranges. CI deals the tests out over four machines, and `npm run check -- 2/4` runs the second part.
2. `npm run offline` builds the static site and the portable file. It checks relative bundle paths, image bytes and embedded credits. CI runs both steps with Node 22. The single JavaScript chunk exceeds Vite's default warning threshold.
3. `npm run check:open` builds the site into a folder of its own and opens it in Chromium with software WebGPU. It fails on any page, shader or pipeline error, and when the ground or the main walls are not drawn at three places. It takes about half a minute and CI runs it on every pull request. It needs Playwright 1.66 with its Chromium: `npm install --no-save playwright@1.66.1 && npx playwright install --only-shell chromium`. It leaves out trees, shadows and most small materials when drawing, because they take minutes without a graphics card. Their main shaders are still built.
4. For interactive changes use Playwright's WebKit, installed outside the repository. Point `NODE_PATH` at its `node_modules` folder. No browser dependency is bundled with the app.

```sh
npm run check:browser -- "$PWD/checks.local" "dist/CU Boulder Sim.html"
```

The runner serves the production build on loopback, checks keyboard pinning, turning, walking to Norlin, arrival, cancellation, resets, map stops, doors and postcards, then opens the standalone file in a 1280 × 800 window with HTTP requests blocked. Use `GUIDE_ONLY=1` for the desktop walk from the quad to the library, `SKIP_TOUR=1` to omit the extra stills, `PORTABLE_ONLY=1` for the standalone file or `PROFILE=1` for six short route samples. Each map stop must show its own name and place. The default run uses up to four pages at once, so take the frame intervals it prints from `GUIDE_ONLY=1` instead. Run timings sequentially. Callback intervals alone cannot establish sustained frame rate on a physical device.

Use `MOVES_ONLY=1` to check the title screen, skateboard shortcuts, kickflip landing, sprint speed and the dance-off. `JUMPS_ONLY=1` goes inside three buildings from a ride and takes a picture after a jump.

A part that fails says so at once in one line while the others go on. The full errors come at the end, before the browser closes, and the run ends with exit code 1. Chrome can leave its crash handler behind, which used to keep a finished run open, so the runner waits at most 15 seconds for the browser to close.

The runner stops if `dist/` is older than the source it was built from. A portable file from another path skips this check. The runner serves on port 5187, or the next free port when another run has it.

### Verifying the expanded campus

Use a separate output directory for each run. Keep the source checkout and standalone file at the same revision. The cross-campus test reads collision geometry from the loaded game and runs the checkout’s guide and motion functions in Node at a fixed 30 Hz. It does not render the whole walk. The optional per-building sweep resets to the quad before each record, so six threads share it. The 18-leg loop preserves position and velocity between destinations.

```sh
CROSS_CAMPUS=1 EVERY_BUILDING=1 npm run check:browser -- "$PWD/checks.local/walks" "dist/CU Boulder Sim.html"
DISTRICTS=1 npm run check:browser -- "$PWD/checks.local/districts" "dist/CU Boulder Sim.html"
BENCHMARK=districts npm run check:browser -- "$PWD/checks.local/timing" "dist/CU Boulder Sim.html"
```

The district run captures two map scales, every numbered stop and seven extra views at 1440 × 900. For timings, the runner drives one eastbound sprint in each of four districts, with a 10 m warmup followed by 32 m of sampling. Keep timing runs separate from other graphics workloads. Use multiple matched rounds in both orders for comparisons.

### Timing a first visit

After building, use `FIRST_VISIT=1 npm run check:browser -- "$PWD/checks.local/visits"` with the Chromium setup below. The runner measures the browser build over HTTP at 1440 × 900 with automatic resolution scaling. It records the time until the controls unlock, first movement, transferred files, frame intervals, canvas sizes and JavaScript heap use in `visits.json`. The repeat visit uses the local preview server's cache policy.

Run several rounds in sequence. The slower connection and CPU profiles are Chrome simulations on the same GPU. A new browser context clears the HTTP cache, while the OS and driver may reuse work. Frame intervals measure animation callbacks. JavaScript heap size excludes video memory.

### Comparing Norlin Quad rendering

Build each revision separately and save its portable file outside `dist/`. Use the same runner revision for both files and separate absolute output paths. Close other graphics workloads and run each command to completion before starting the next. The runner defaults to headless WebKit. Set `CHROME_PATH` to the Chrome executable and point `NODE_PATH` to a separate installation of playwright-core for Chromium. Set `SERIAL=1` for one regular browser job at a time. The benchmark records the native backend, uses a separate WebGL pass for upload counters and blocks HTTP and HTTPS requests from the portable file.

```sh
BENCHMARK=1 npm run check:browser -- "$PWD/checks.local/before" "$BASELINE_HTML"
BENCHMARK=1 npm run check:browser -- "$PWD/checks.local/after" "dist/CU Boulder Sim.html"
```

The run starts a fresh page at 1440 × 900 and device pixel ratio 1. The app caps its drawing ratio at 2. It holds Shift + W across the lawn, starting at x = −100.75 m and z = −1.12 m facing east. Each of three runs discards 10 m of acceleration and warmup, then samples the next 32 m. The student and pedestrians keep animating.

- `benchmark.json` contains the actual canvas sizes, raw animation callback intervals, positions, main draw counts and triangles. Compare median, 95th percentile and the fractions over 33 and 50 ms. Check the endpoints and variation across trials.
- A fourth run measures WebGL calls separately to keep instrumentation out of timing. Divide the submitted totals by its own frame count. On this path the offscreen draws are sun shadows. Startup totals also include the library reflection. Buffer updates measure bytes submitted through WebGL, excluding textures. Allocation, memory residency, power and GPU time require different measurements.
- `BENCHMARK=stills` captures controls and four frozen views without the sprints. `BENCHMARK=shadows` instead advances the scene clock by 50 ms at each of twelve poses, then holds it for a screenshot. This exercises the live shadow pass after turns, a return view, an oblique approach and the lake mirror. The final five views cross the west end of the quad and return. Compare `approach` with `leaving` for a consistent halfway blend and `east` with `reentry` for the restored sky. Leaves and people can move between captures. Compare each PNG with its counterpart at the same viewport. Never use the controlled clock for timing.

For pedestrians, `dynamicVisibility` puts visible instances first, followed by any others that can cast into the view. Sweeping their bounding spheres along the sunlight preserves shadows from behind the camera. The extra metre covers filtering and normal bias. Uploads include the complete populated portion of each buffer so a turn can expose an already sorted instance. A camera change refreshes the shadow map immediately, which can increase work during stationary turns. The reflection probe and lake retain all local casters.

### Checking startup failures

Run this separately after the production build using the same WebKit installation.

```sh
RECOVERY_ONLY=1 npm run check:browser -- "$PWD/checks.local/recovery" "dist/CU Boulder Sim.html"
```

One case holds the terrain request past the retry prompt, then lets it finish. Three more delay the M3, return a missing file or send invalid compressed data. Each checks walking and jetpack flight. The delayed case also verifies that the player can land and drive without reloading. GitHub Actions runs `check:open` with the car request held until the campus opens.

The cases run at once on separate pages. One checks the foreground canopy in a frozen 1440 × 900 quad view. If the opening camera or landscaping changes, inspect the screenshot before adjusting the upper-left sample. Others return one 404 for each of the stylesheet, module and terrain image in separate sessions. The runner also simulates unavailable WebGL 2 and reduced WebGPU, and dispatches a context loss event with the offline map open. Each failure case checks disabled gameplay, a retry, a rendered avatar and a working map. The event test leaves the host graphics device alone. Two more pages imitate a phone, one for the site and one for the standalone file. They must show the page for phones without requesting any game file. GitHub Actions runs the source and packaging checks and `check:open`. These WebKit checks run locally.

## Coordinating a change

Record the starting revision. Give parallel changes separate branches and worktrees with clear file ownership. Keep shared imports, data conventions and test integration under one owner. Review each diff, integrate on the active task branch, then rerun checks there. Record landed changes in the history with their verification scope. Keep unfinished experiments separate from the playable build.

## Before a release

CI checks source, survey constraints and packaged output. Browser coverage is separate. Record the machine, browser, cold load, first interaction and any console errors. Exercise both the hosted path under a subdirectory and the extracted offline HTML with networking disabled. Compare both sets of assets.
