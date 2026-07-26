import { useMemo } from "react";
import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import { bestLawnmowerPath } from "../domain/bestLawnmowerPath";
import { parcelize } from "../domain/parcelize";
import type { CoverageResult } from "../types";

type UseCoveragePlannerArgs = {
  polygon: LatLngPolygon | null;
  startPoint: LatLng | null;
  machineWidthMeters: number;
  parcelLengthMeters: number;
  startHeadingDeg?: number;
  endPoint?: LatLng | null;
  endHeadingDeg?: number;
  enabled: boolean;
};

export function useCoveragePlanner({
  polygon,
  startPoint,
  machineWidthMeters,
  parcelLengthMeters,
  startHeadingDeg = 0,
  endPoint = null,
  endHeadingDeg = 0,
  enabled,
}: UseCoveragePlannerArgs): CoverageResult | null {
  return useMemo(() => {
    if (!enabled || !polygon || polygon.length < 3 || !startPoint) {
      return null;
    }

    const parcels = parcelize(polygon, {
      widthMeters: machineWidthMeters,
      lengthMeters: parcelLengthMeters,
      scanHeadingDeg: startHeadingDeg,
    });
    const best = bestLawnmowerPath(parcels, startPoint, {
      end: endPoint,
      startHeadingDeg,
      endHeadingDeg,
      lengthMeters: parcelLengthMeters,
      machineWidthMeters,
      polygon,
    });

    return {
      parcels,
      path: best.path,
      pathLengthMeters: best.pathLengthMeters,
      scanHeadingDeg: best.scanHeadingDeg,
    };
  }, [
    enabled,
    polygon,
    startPoint,
    machineWidthMeters,
    parcelLengthMeters,
    startHeadingDeg,
    endPoint,
    endHeadingDeg,
  ]);
}
