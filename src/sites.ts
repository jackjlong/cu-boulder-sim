import { artsSite } from "./arts.ts";
import { bicyclesSite } from "./bicycles.ts";
import { courtsSite } from "./courts.ts";
import { dalWardSite } from "./dalWard.ts";
import { banks, rails, ringOf, wallsWithout } from "./districts.ts";
import { engineeringSite } from "./engineering.ts";
import { eventsCenterSite } from "./eventsCenter.ts";
import { farrandFieldSite, franklinFieldSite } from "./fields.ts";
import { halls } from "./halls.ts";
import { fiskeSite } from "./fiske.ts";
import { folsomSite } from "./folsom.ts";
import { historicSite } from "./historic.ts";
import { kittredgeSite } from "./kittredge.ts";
import { leedsSite } from "./leeds/index.ts";
import { northSite } from "./north.ts";
import { oldMainSite } from "./oldMain.ts";
import { sewallSite } from "./sewall.ts";
import type { Elevation, Outlines, Props, Ring, Site, Treads } from "./site.ts";
import { southSite } from "./south.ts";
import { norlinPlazaSite } from "./terrace.ts";
import { umcSite } from "./umc.ts";
import { varsitySite } from "./varsity.ts";
import { wolfLawSite } from "./wolfLaw.ts";
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";
import { hallsSite } from "./worlds/boulder/main-campus/core/hallsSite.ts";
import { norlinSite } from "./worlds/boulder/main-campus/core/norlin.ts";
import { mackySite } from "./worlds/boulder/main-campus/core/quad.ts";
import { balch } from "./stadium/balch.ts";
import { practice } from "./stadium/practice.ts";
import { bridgeSite } from "./ground/bridges.ts";

/**
 * Every site on campus. To add a building, add its line at the end. To replace
 * one, edit its own file. The order settles a few ties, so do not sort it:
 * - which of two touching surfaces is drawn last, by the order materials are made
 * - which of two touching walls pushes the walker first (Macky's steps, then its beds)
 * - which `grade` or `walk` wins where two overlap, since a later one wraps an earlier one
 * - the order hand-placed trees are stored in
 */
export const campusSites: readonly Site[] = [
  varsitySite,
  bicyclesSite,
  norlinPlazaSite,
  oldMainSite,
  artsSite,
  historicSite,
  northSite,
  southSite,
  norlinSite,
  mackySite,
  courtsSite,
  sewallSite,
  folsomSite,
  leedsSite,
  engineeringSite,
  dalWardSite,
  eventsCenterSite,
  fiskeSite,
  kittredgeSite,
  wolfLawSite,
  umcSite,
  hallsSite,
  farrandFieldSite,
  franklinFieldSite,
  balch,
  practice,
  bridgeSite,
  ...halls,
];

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
  sites.reduce((ground, site) => site.grade?.(ground) ?? ground, base);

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
  const own = new Set(built.flatMap(({ site }) => (site.ownWalls ? (site.footprints ?? []) : [])));
  const halls = coreBuildings.filter(({ id, name }) => !own.has(id) && !own.has(name)).map(({ ring }) => ringOf(ring));
  const districtWalls = wallsWithout(own);
  const near = [...halls, ...all((o) => o.rings)];
  const walls = [...near, ...districtWalls];
  return {
    /** Walls that trees keep off. The outer districts have a planting pass of their own. */
    planting: near,
    shade: [...halls, ...all((o) => o.shade ?? o.rings), ...districtWalls],
    camera: [...walls, ...all((o) => o.high)],
    walker: [...walls, ...banks, ...rails.map(ringOf), ...all((o) => o.low)],
  };
}
