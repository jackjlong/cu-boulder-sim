# Surfaces, light and plants

Import everything from `src/surfaces/index.ts`. See it at `lab.html` with `npm run dev`. Add `?photo` for the sun of the June 2025 Koelbel photo.

## Rules

- Every factory returns a `MeshStandardMaterial` with shader nodes attached. `clone()` and `instanceof` work.
- Calls with the same options share one shader. `color` is a live tint and never makes a new shader.
- Patterns are placed in world metres. Geometry needs normals but no texture coordinates. Joints follow world height, so they meet at corners. Build walls at real size and do not move them after they are drawn.
- Leave `color` out, or pass the palette color for that kind, to get the measured tone.
- For drums and domes pass `around: { x, z, radius, y }`. Leave `y` out for a drum.
- Call `await surfacesReady()` before the first frame.

## Factories

| Call | Use |
| --- | --- |
| `sandstone({ mix })` | Lyons sandstone. `campusMix` is the default, `koelbelMix` is the cooler 2007 front. |
| `stonePanels({ wide, high })` | Dressed slabs with thin joints. |
| `limestone({ joint, from })` | Trim, columns, balconies. A `map` is kept as carved lettering. |
| `concrete({ boards })` | Board-formed, or smooth with `boards: false`. |
| `tile({ burnt, around })` | Barrel tile. `burnt` is the share of dark tiles. |
| `glass({ room, through, mirror })` | Windows with a dim room behind. A `map` is kept as a painted sash. |
| `metal({ color, roughness, metalness })` | Frames, rails, gutters, posts. |
| `walk({ joints, angle })`, `asphalt()`, `lawn()`, `mulch()` | Ground. To blend by a mask, mix their `colorNode`. |
| `createForest(plantings)` | Ash, maple, locust, pine, spruce, lilac. Call `prepare(renderer)` once, then `update(camera, seconds)`. |
| `createGrass({ height, cover })` | Blades near the eye over `lawn()`. Call `update(camera)`. |
| `createLight(scene, camera, renderer)` | Sun, shadows, sky, clouds, fill and haze. Call `update()` each frame, `reshape()` after a resize, and `survey(solids, centre, span)` once the buildings are in the scene. |
| `createPipeline(renderer, scene, camera)` | Contact shade, smoothing, tone, sharpening. Call `render()` in place of `renderer.render`. |

## What replaces what in the WebGPU game

| Game | Here |
| --- | --- |
| `surfaces.ts` `sandstone`, `limestone`, `tile`, `concrete`, `metal`, `glass`, `glassMaterial`, `isGlass` | Same names |
| `surfaces.ts` `ground(look, colorNode)` | `lawn`, `walk`, `asphalt`, `mulch`, blended in `terrain.ts` |
| `surfaces.ts` `bark(look)`, `leaves(...)` | `bark(species)`, `leaves(species)`, normally through `createForest` and `createGrass` |
| `surfaces.ts` `paintFinish` and the textures in `masonry.ts` | Nothing. Sandstone and tile ignore `map`. |
| `atmosphere.ts` `paintedSky(ray)` | `fullSky(ray)`, or `clearSky(ray).mul(skyGain)` without clouds |
| `atmosphere.ts` `addHaze`, `inHaze` | `haze()`, set up by `createLight` |
| `atmosphere.ts` `toneCurve`, `setTone` | `filmCurve` and `exposure`, set up by `createPipeline` |
| `daylight.ts` `campusDaylight`, `prepareSky`, `outdoorEnvironment` | `createLight` |
| `palette.ts` `sunOffset` | `sunDirection.value`, from `sunAt(campusTime)` |
| `palette.ts` `light`, `sky`, `air` | `fillStrength`, `zenith`, `skyGain`, `cloudiness`, `hazeRange` |

`atmosphere.ts` `sightline`, `spotHash` and `lumps` can stay for the builders that use them.

## Textures

`python3 scripts/surfaces/build.py` draws every texture from random numbers and measured sizes. No photo is read.
