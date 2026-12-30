# Surfaces, light and plants

Import everything from `src/surfaces/index.ts`. See it at `lab.html` with `npm run dev`. Add `?photo` for the sun of the June 2025 Koelbel photo.

## Rules

- Every factory returns a `MeshStandardMaterial` with shader nodes attached. `clone()` and `instanceof` work.
- Calls with the same options share one shader. `color` is a live tint and never makes a new shader.
- Numbers that differ between buildings go on the material with `carry`, where the shader reads them. Written into the shader, each set needs one of its own, and players wait for every shader on a first visit.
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
| `concrete({ boards })` | Cast against upright boards 15 cm wide, or smooth with `boards: false`. |
| `tile({ burnt, blend, around })` | Barrel tile. `burnt` is the share of dark tiles. `blend: mixedBlend` is the mix of many colours on Aden, Brackett and Crosman. |
| `glass({ room, through, mirror })` | Windows with a dim room behind. A `map` is kept as a painted sash. |
| `metal({ color, roughness, metalness })` | Frames, rails, gutters, posts. |
| `walk({ joints, angle })`, `asphalt()`, `lawn()`, `mulch()` | Ground. To blend by a mask, mix the nodes from `walkNodes`, `asphaltNodes`, `lawnNodes` and `mulchNodes`, as `src/ground/paint.ts` does. |
| `plain({ color })` | Paint, plaster and roofing with light wear. `applyLook` gives this to bare materials. |
| `createForest(plantings)` | Ash, maple, locust, elm, oak, linden, pine, spruce, lilac. Full models to 22 m, lighter ones to 44 m, then flat pictures drawn from the models at startup. `turned` and `red` give a tree its autumn colour. `base` is the height where its leaves begin, and `open` a side where they begin higher. Call `prepare(renderer)` once, then `update(camera, seconds)`. |
| `createGrass({ height, cover, edge })` | Blades near the eye over `lawn()`. `edge` gives a clean border along paving. Call `update(camera)`. |
| `createLitter({ trees, height, cover, roofed })` | Fallen leaves within 40 m of the eye, more of them under a turning tree. Call `update(camera)`. |
| `createLight(scene, camera, renderer)` | Sun, shadows, sky, clouds, fill and haze. Call `update()` each frame and `survey(solids, centre, span)` once the buildings are in the scene. |
| `addLight({ at, color, strength, reach, aim, spread, shine })` | A lamp, a fire or a stage light. It shines at night on ground, walls, trees and people. Returns `move`, `set` and `remove`. |
| `createPipeline(renderer, scene, camera)` | Contact shade, smoothing, tone, sharpening. Call `render()` in place of `renderer.render`. |

## Rules learned the hard way

- `MeshLambertMaterial` takes no sky light, so its shaded side is black. Use `plain()` or a standard material.
- WebGPU allows 16 vertex attributes. An instanced mesh already uses 8, because motion needs last frame's matrix.
- A shader that moves its vertices must also set `positionPrevious`, or the smoothing pass smears or flashes. Trees change places in their batch, so they build it from where they stand.
- `applyLook` treats building instances as standing still. Set `userData.moves = true` on an instanced mesh whose own matrices change, such as a ride, and give it its own material.
- `bumpShadow` reads heights inside a branch, only where bumps can be seen. The `height` it is given must read its picture with `.grad(...)`, never with automatic gradients.
- A side picture, such as the lake mirror, must not draw a surface that samples that same picture.

## Textures

`python3 scripts/surfaces/build.py` draws every texture from random numbers and measured sizes. No photo is read. The two barks are the exception: `scripts/surfaces/bark.py` packs two public domain scans, credited in `THIRD_PARTY.md`.
