import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import { defaultMinPassMeters } from "../constants";
import type { Parcel } from "../types";
import { planSwaths, type SwathPlanResult } from "./swathPlan";

export type BestLawnmowerResult = SwathPlanResult & {
  /** @deprecated Use scanHeadingDeg. */
  orientation?: "row" | "col";
};

export type BestLawnmowerOptions = {
  end?: LatLng | null;
  startHeadingDeg?: number;
  endHeadingDeg?: number;
  minPassMeters?: number;
  lengthMeters?: number;
  machineWidthMeters?: number;
  /** Field boundary for edge-to-edge swath clipping. */
  polygon?: LatLngPolygon | null;
};

/**
 * Plan coverage along `startHeadingDeg` with min-pass handling.
 */
export function bestLawnmowerPath(
  parcels: Parcel[],
  start: LatLng,
  options: BestLawnmowerOptions = {},
): BestLawnmowerResult {
  const scanHeadingDeg = options.startHeadingDeg ?? 0;
  const machineWidthMeters = options.machineWidthMeters ?? 4;
  return planSwaths(parcels, {
    start,
    end: options.end ?? null,
    scanHeadingDeg,
    endHeadingDeg: options.endHeadingDeg ?? scanHeadingDeg,
    minPassMeters:
      options.minPassMeters ?? defaultMinPassMeters(machineWidthMeters),
    lengthMeters: options.lengthMeters ?? 1,
    machineWidthMeters,
    polygon: options.polygon ?? null,
  });
}
