import type { LatLng, LatLngPolygon } from "@/shared/types/geo";

export type Parcel = {
  id: string;
  /** Cell corners in geographic order. */
  ring: LatLngPolygon;
  center: LatLng;
  /** Swath index (cross-track / local X). */
  row: number;
  /** Along-track index (local Y). */
  col: number;
};

/** @deprecated Prefer scanHeadingDeg on CoverageResult. */
export type LawnmowerOrientation = "row" | "col";

export type CoverageResult = {
  parcels: Parcel[];
  path: LatLng[];
  pathLengthMeters: number;
  /** Scan axis degrees clockwise from north. */
  scanHeadingDeg: number;
};

export type ParcelizeOptions = {
  widthMeters: number;
  lengthMeters: number;
  /** Align swaths to this heading (along-track = local +Y). */
  scanHeadingDeg?: number;
};
