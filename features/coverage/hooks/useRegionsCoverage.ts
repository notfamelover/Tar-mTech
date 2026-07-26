import { useMemo } from "react";
import type { FarmRegion } from "@/features/dashboard/types/region";
import { bestLawnmowerPath } from "../domain/bestLawnmowerPath";
import { parcelize } from "../domain/parcelize";
import type { CoverageResult } from "../types";

export type RegionsCoverageMap = Record<string, CoverageResult>;

export function useRegionsCoverage(regions: FarmRegion[]): RegionsCoverageMap {
  return useMemo(() => {
    const results: RegionsCoverageMap = {};

    for (const region of regions) {
      if (
        !region.coverageEnabled ||
        !region.polygon ||
        region.polygon.length < 3 ||
        !region.startPoint
      ) {
        continue;
      }

      const parcels = parcelize(region.polygon, {
        widthMeters: region.machineWidthMeters,
        lengthMeters: region.parcelLengthMeters,
        scanHeadingDeg: region.startHeadingDeg,
      });
      const best = bestLawnmowerPath(parcels, region.startPoint, {
        end: region.endPoint,
        startHeadingDeg: region.startHeadingDeg,
        endHeadingDeg: region.endHeadingDeg,
        minPassMeters: region.minPassMeters,
        lengthMeters: region.parcelLengthMeters,
        machineWidthMeters: region.machineWidthMeters,
        polygon: region.polygon,
      });

      results[region.id] = {
        parcels,
        path: best.path,
        pathLengthMeters: best.pathLengthMeters,
        scanHeadingDeg: best.scanHeadingDeg,
      };
    }

    return results;
  }, [regions]);
}
