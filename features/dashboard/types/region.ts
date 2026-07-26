import type { LatLng, LatLngPolygon } from "@/shared/types/geo";

export type FarmRegion = {
  id: string;
  name: string;
  polygon: LatLngPolygon | null;
  draftPoints: LatLng[];
  startPoint: LatLng | null;
  /** Degrees clockwise from north (0–360). */
  startHeadingDeg: number;
  endPoint: LatLng | null;
  /** Degrees clockwise from north (0–360); kept parallel to start. */
  endHeadingDeg: number;
  machineWidthMeters: number;
  parcelLengthMeters: number;
  /** Minimum swath pass length before treating as remnant (m). */
  minPassMeters: number;
  coverageEnabled: boolean;
  /** Bumps on each "compute route" to replay path animation. */
  coverageNonce: number;
  visible: boolean;
};
