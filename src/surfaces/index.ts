// The whole kit in one place. Every factory takes ordinary three material settings plus its own options, returns a
// MeshStandardMaterial, and shares one shader between all calls with the same options. `color` tints: leave it out, or
// pass the game's palette color for that kind, to get the measured tone.

export { sandstone, stonePanels, campusMix, koelbelMix, type StoneMix } from "./stone.ts";
export { limestone, concrete } from "./limestone.ts";
export { mixedBlend, quietBlend, redBlend, tile, type TileBlend } from "./roof.ts";
export { metal } from "./metal.ts";
export { glass, glass as glassMaterial } from "./glass.ts";
export { walk, asphalt, lawn, mulch } from "./ground.ts";
export { barkMaterial as bark, foliageMaterial as leaves } from "./trees/foliage.ts";
export { plain } from "./plain.ts";
export { isGlass, isPainted, SurfaceMaterial, withNodes, type Kind, type Look, type Nodes } from "./material.ts";
export { loadSurfaces, surfacesReady } from "./textures.ts";

export { clearSky, cloudiness, fullSky, groundGlow, haze, hazeRange, daylight, dimmed, hazeShare, inHaze, night, openSky, UNLIT, skyGain, skyLevel, skyline, sunColour, turfSun, zenith } from "./sky.ts";
export { campusTime, createLight, fillStrength, sunAt } from "./light.ts";
export { sunDirection } from "./frame.ts";
export { addLight, type LightOptions, type LocalLight } from "./lamps.ts";
export { createPipeline, sideTarget, exposure, filmCurve } from "./pipeline.ts";

export { createLitter } from "./litter.ts";
export { createGrass, grassWash, type GrassOptions } from "./grass.ts";
export { createForest, type ForestOptions, type Planting } from "./trees/forest.ts";
export type { Species } from "./trees/grow.ts";
export { windBefore, windNow, windStrength } from "./trees/wind.ts";
