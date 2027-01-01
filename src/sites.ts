import { MathUtils } from "three";
import { sites as westShops } from "./hill/west.ts";
import { lodgeSite } from "./lodge.ts";
import { artsSite } from "./arts.ts";
import { bicyclesSite } from "./bicycles.ts";
import { sites as eastShops } from "./hill/east.ts";
import { courtsSite } from "./courts.ts";
import { dalWardSite } from "./dalWard.ts";
import { banks, rails, ringOf, wallsWithout } from "./districts.ts";
import { farrandFieldSite, franklinFieldSite } from "./fields.ts";
import { halls } from "./halls.ts";
import { theaterSite } from "./halls/rippon.ts";
import { standing } from "./halls/parts/quad.ts";
import { folsomSite } from "./folsom.ts";
import { sites as collegeSites } from "./hill/college.ts";
import { doorways, type Doorway } from "./kit/hall.ts";
import type { HallSite } from "./kit/site.ts";
import { leedsSite } from "./leeds/index.ts";
import { northSite } from "./north.ts";
import { sewallSite } from "./sewall.ts";
import { sigmaNuGrounds } from "./sigmaNu.ts";
import { sigmaNuYard } from "./sigmaNuYard.ts";
import { sigmaNuParty } from "./sigmaNuParty.ts";
import type { Elevation, Outlines, Props, Ring, Site, Treads } from "./site.ts";
import { southSite } from "./south.ts";
import { norlinPlazaSite } from "./terrace.ts";
import { umcSite } from "./umc.ts";
import { varsitySite } from "./varsity.ts";
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";
import { hallsSite } from "./worlds/boulder/main-campus/core/hallsSite.ts";
import { balch } from "./stadium/balch.ts";
import { practice } from "./stadium/practice.ts";
import { bridgeSite } from "./ground/bridges.ts";
import { underLandings } from "./ground/landings.ts";
import { wallSite } from "./ground/walls.ts";
import { streetFurniture } from "./hill/furniture.ts";
import { pennsylvania } from "./hill/pennsylvania.ts";

/**
 * Every site on campus. To add a building, add its line at the end. To replace
 * one, edit its own file. The order settles a few ties, so do not sort it:
 * - which of two touching surfaces is drawn last, by the order materials are made
 * - which of two touching walls pushes the walker first (Macky's hedges, then its steps)
 * - which `grade` or `walk` wins where two overlap, since a later one wraps an earlier one
 * - the order hand-placed trees are stored in
 */
export const campusSites: readonly Site[] = [
  ...westShops,
  varsitySite,
  bicyclesSite,
  norlinPlazaSite,
  artsSite,
  theaterSite,
  northSite,
  southSite,
  ...eastShops,
  courtsSite,
  sewallSite,
  folsomSite,
  ...collegeSites,
  leedsSite,
  dalWardSite,
  umcSite,
  hallsSite,
  farrandFieldSite,
  franklinFieldSite,
  balch,
  practice,
  bridgeSite,
  wallSite,
  ...halls,
  lodgeSite,
  sigmaNuGrounds,
  sigmaNuYard,
  sigmaNuParty,
  ...pennsylvania,
  streetFurniture,
];

/** Porches measured by hand. Some stand over rooms, which the camera then keeps out of. */
export const porches = campusSites.flatMap((site) => site.covers ?? []);
const covers = [...porches, ...campusSites.flatMap((site) => site.hoods ?? [])];

/** Keep the lens below a low roof, easing back up as the camera clears the eave. */
export function cameraCeiling(x: number, z: number, roofs = covers) {
  let limit = Infinity;
  for (const [west, east, north, south, beam] of roofs) {
    if (x < west - 2.5 || x > east + 2.5) continue;
    const gap = Math.max(west - x, x - east, north - z, z - south);
    if (gap < 2.5) limit = Math.min(limit, beam - 0.19 + 2 * Math.max(0, gap - 0.28) ** 2);
  }
  return limit;
}

/** Whether a low roof is here, over a floor at this height: 1 under one of less than 3.07 m and for a metre in front of its
 * eave, 0 under one above 3.23 m and from 2.5 m away. Hardly any roof on campus lies between the two heights. */
export function lowRoof(x: number, z: number, floor: number, roofs = covers) {
  let low = 0;
  for (const [west, east, north, south, beam] of roofs) {
    const gap = Math.max(west - x, x - east, north - z, z - south);
    if (gap < 2.5) low = Math.max(low, (1 - MathUtils.smoothstep(gap, 1, 2.5)) * (1 - MathUtils.smoothstep(beam - floor, 3.07, 3.23)));
  }
  return low;
}

/** The site that draws each claimed footprint, by core name, core id or district number. */
export function claims(sites = campusSites) {
  const owners = new Map<string | number, Site>();
  for (const site of sites)
    for (const footprint of site.footprints ?? []) {
      const owner = owners.get(footprint);
      if (owner) throw new Error(`${owner.name} and ${site.name} both claim ${footprint}`);
      owners.set(footprint, site);
    }
  return owners;
}

type Built = { site: Site; props?: Props };

export const buildProps = (ground: Elevation, sites = campusSites): Built[] =>
  sites.map((site) => ({ site, props: site.props?.(ground) }));

/** The ground after every site has dug or levelled its part of it. */
export const gradedGround = (base: Elevation, sites = campusSites) =>
  underLandings(sites.reduce((ground, site) => site.grade?.(ground) ?? ground, base));

/** The doorways of the halls with a floor or a step in front of them. The others are balconies and windows without glass. */
export const openDoors = (surface: Elevation, sites = campusSites): Doorway[] =>
  sites.flatMap((site) => ("plan" in site ? doorways((site as HallSite).plan) : []))
    .filter(({ x, y, z, nx, nz }) => Math.abs(surface(x + nx, z + nz) - y) < 0.3);

/** The surface the walker stands on. */
export const walkingSurface = (ground: Elevation, built: Built[]) =>
  built.reduce((under, { site, props }) => {
    const over = site.walk?.(under) ?? under;
    return props?.walk?.(over) ?? over;
  }, ground);

/**
 * The drawn step under a sole outdoors. A site whose walking surface is a slope gives its steps in `treads`. Where the
 * surface itself goes up in steps, those are found from it: level ground with an edge within a stride.
 */
export function drawnTreads(ground: Elevation, built: Built[]): Treads {
  const known = built.flatMap(({ site, props }) => [site.treads, props?.treads]).flatMap((make) => (make ? [make(ground)] : []));
  const surface = walkingSurface(ground, built);
  return (x, z) => {
    for (const treads of known) {
      const y = treads(x, z);
      if (y !== null) return y;
    }
    const y = surface(x, z);
    for (const [dx, dz] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) {
      const edge = Math.abs(surface(x + dx, z + dz) - y);
      if (edge > 0.08 && edge < 0.4 && Math.abs(surface(x + dx * 0.05, z + dz * 0.05) - y) < 0.004) return y;
    }
    return null;
  };
}

/** Everything that stops the walker or the camera, or shades the ground. */
export function collisionRings(built: Built[]) {
  const outlines = built.flatMap(({ site, props }): Outlines[] => (props ? [site, props] : [site]));
  const all = (pick: (o: Outlines) => Ring[] | undefined) => outlines.flatMap((o) => pick(o) ?? []);
  const without = (left: (site: Site) => boolean | undefined) => {
    const gone = new Set(built.flatMap(({ site }) => (left(site) ? (site.footprints ?? []) : [])));
    return [coreBuildings.filter(({ id, name }) => !gone.has(id) && !gone.has(name)).map(({ ring }) => ringOf(ring)), wallsWithout(gone)];
  };
  const [halls, districtWalls] = without((site) => site.ownWalls);
  // A hall is drawn from the scan and photographs, so its walls can stand metres outside the outline on the map.
  const drawn = built.flatMap(({ site }) => ("plan" in site && !site.ownWalls ? standing((site as HallSite).plan.masses) : []));
  const near = [...halls, ...all((o) => o.rings)];
  const walls = [...without((site) => site.ownWalls || site.asDrawn).flat(), ...all((o) => o.rings)];
  return {
    /** Walls that trees keep off. The outer districts have a planting pass of their own. */
    planting: [...near, ...drawn],
    shade: [...halls, ...all((o) => o.shade ?? o.rings), ...districtWalls],
    camera: [...walls, ...all((o) => o.high)],
    walker: [...walls, ...banks, ...rails.map(ringOf), ...all((o) => o.low)],
  };
}
