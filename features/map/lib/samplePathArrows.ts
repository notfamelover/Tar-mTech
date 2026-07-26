import type { LatLng } from "@/shared/types/geo";
import { bearingDegrees, haversineMeters } from "@/shared/lib/geoMeasure";
import {
  PATH_ARROW_MAX_COUNT,
  PATH_ARROW_MIN_SEGMENT_METERS,
  PATH_ARROW_SPACING_METERS,
} from "../constants";

export type PathArrow = {
  id: string;
  point: LatLng;
  bearing: number;
};

/**
 * Sample direction arrows along a path at fixed spacing.
 * Skips very short connector segments so bearings stay aligned with swaths.
 */
export function samplePathArrows(path: LatLng[]): PathArrow[] {
  if (path.length < 2) return [];

  const arrows: PathArrow[] = [];
  let traveled = 0;
  let nextAt = PATH_ARROW_SPACING_METERS / 2;

  for (let i = 1; i < path.length; i += 1) {
    const from = path[i - 1]!;
    const to = path[i]!;
    const segLen = haversineMeters(from, to);
    if (segLen < 0.01) continue;

    const isShortConnector = segLen < PATH_ARROW_MIN_SEGMENT_METERS;

    if (!isShortConnector) {
      while (
        traveled + segLen >= nextAt &&
        arrows.length < PATH_ARROW_MAX_COUNT
      ) {
        const remain = nextAt - traveled;
        const t = Math.min(1, Math.max(0, remain / segLen));
        const point: LatLng = {
          lat: from.lat + (to.lat - from.lat) * t,
          lng: from.lng + (to.lng - from.lng) * t,
        };
        arrows.push({
          id: `arrow-${arrows.length}`,
          point,
          bearing: bearingDegrees(from, to),
        });
        nextAt += PATH_ARROW_SPACING_METERS;
      }
    }

    traveled += segLen;
  }

  return arrows;
}
