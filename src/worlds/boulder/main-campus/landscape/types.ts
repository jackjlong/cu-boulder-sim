import type { Species } from "../../../../surfaces/index.ts"

/** GeoJSON coordinates are [x, z]: east meters, south meters. */
export interface GeoJsonPolygon {
  type: "Polygon"
  coordinates: number[][][]
}

export interface GeoJsonMultiPolygon {
  type: "MultiPolygon"
  coordinates: number[][][][]
}

export interface GeoJsonPoint {
  type: "Point"
  coordinates: number[]
}

export interface Feature<G, P> {
  type: "Feature"
  geometry: G
  properties: P
}

export interface FeatureCollection<G, P> {
  type: "FeatureCollection"
  features: Feature<G, P>[]
}

export interface ZoneProperties {
  kind: "quad-interior" | "quad-edge" | "garden" | "grove" | "lawn" | "row" | string
  spacing: number
  conifer: number
  name?: string
  areaM2?: number
}

export interface MappedTreeProperties {
  osm?: string
  leaf?: string | null
  cycle?: string | null
  mapped?: boolean
}

export interface GreenProperties {
  name?: string
  kind?: string
  areaM2?: number
  note?: string
}

export interface TreeInstance {
  x: number
  z: number
  /** Total height, meters, from the ground to the top of the crown. */
  height: number
  /** Horizontal crown radius, meters. */
  crown: number
  /** Trunk radius at the base, meters. */
  trunk: number
  form: "broadleaf" | "conifer"
  /** Known from a photograph or the city's inventory. */
  species?: Species
  /** A maple of a sort that turns red. */
  red?: boolean
  /** 0 summer green to 1 fully turned. Chosen by place when left out. */
  turned?: number
  /** Metres from the ground to the lowest leaves, where they were measured. */
  base?: number
  /** A side where they begin higher, and the way it faces, in meters east and south. */
  open?: { base: number; x: number; z: number }
  mapped: boolean
}

export type ZoneCollection = FeatureCollection<GeoJsonPolygon | GeoJsonMultiPolygon, ZoneProperties>
export type MappedTreeCollection = FeatureCollection<GeoJsonPoint, MappedTreeProperties>
export type GreenCollection = FeatureCollection<GeoJsonPolygon | GeoJsonMultiPolygon, GreenProperties>
