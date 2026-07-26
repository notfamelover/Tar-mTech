import type { LatLng } from "@/shared/types/geo";
import type { FarmRegion } from "../types/region";

/** Points used to focus the map on a region (polygon > draft > waypoints). */
export function regionFocusPoints(region: FarmRegion): LatLng[] {
  if (region.polygon && region.polygon.length > 0) {
    return region.polygon;
  }
  if (region.draftPoints.length > 0) {
    return region.draftPoints;
  }
  const points: LatLng[] = [];
  if (region.startPoint) points.push(region.startPoint);
  if (region.endPoint) points.push(region.endPoint);
  return points;
}
