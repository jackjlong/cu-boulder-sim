# Style guide

One look covers the whole campus: Boulder as a camera would show it on a clear late September afternoon. `src/surfaces/` holds the light, sky, film tone, materials and plants. `src/palette.ts` holds the paint colors. This page explains the rules behind the numbers.

## Rules

- **Photographs measure, they never decorate.** Read sizes, positions and colors from them. No part of a photograph goes into the game as a texture, sign or model.
- **One palette.** Start from a color in `palette`. A builder may mix a close variant when a photograph shows one, as Champions Center does with its buff stone. `applyLook` pulls strays toward their family before the first frame.
- **Real light.** A white card facing the sun measures 1. Shade gets its light from the sky and the ground, so it is blue and soft, and no wall is ever black. Do not brighten a material to fix a dark picture.
- **One sun.** The almanac places it for a day in late September. The game opens at 5:40 pm, the golden hour, and Settings has other hours. `campusTime` is the afternoon one, 2:40 pm. The light, the sky and the lake use the same direction.
- **A low sun is another light.** `setHour` works out the color and strength of sun, sky and ground from the height of the sun: clear air takes the blue out of a low sun, turf catches it, and the camera opens up a little. Never tint the picture to make an evening.
- **Night is dark but readable.** The moon gives soft light and real shadows, about a fifth of the sun after the eye gets used to it. Lamps win over it. A player must be able to see where they walk without one.
- **Haze separates, it does not erase.** Distance fades toward the sky just above the horizon, so far hills end in the sky.
- **Measured colors for materials.** Stone, tile, limestone and ground come from `src/surfaces/` with their own color. Pass `color` only to tint them.
- **Stone keeps its courses.** Sandstone, tile and board-formed concrete stay readable from across a quad and calm down far away.
- **Glass mirrors the sky** over a dim room, so windows read as openings.
- **Plain where unknown.** If no photograph shows a side, continue the known pattern simply and say in a comment that it is a guess.
- **No sponsor boards or team artwork** beyond the CU buffalo at midfield, on the south scoreboard and in the logo of the game.

## Words on the screen

The title screen sets the tone: the film, the logo in the middle, one gold button and as few words as possible.

- The logo is always `public/logo.svg`, never stretched or typed in another face. The words are Archivo, in `src/title.woff2`, which has the basic Latin letters only.
- Shade goes behind the words, and the edges of the picture stay bright. Small text keeps a contrast of 4.5 to 1 on the brightest frame of the film.
- One filled button on a screen. Everything else is plain text.

## Matching a photograph

1. Find where the photographer stood. Use surveyed corners or painted field lines, and let two photographs share one solve when you can.
2. Measure massing and roofs first, then heights, window rhythm, entrances and color.
3. Render from the same camera, with the sun of the hour the photograph was taken, and put the two pictures side by side. With `?inspect`, `campusLight(when, exposure)` sets both. Passing checks is not a match.
4. Look from two or three other places for floating parts, holes, and surfaces that flicker because they share a plane.
