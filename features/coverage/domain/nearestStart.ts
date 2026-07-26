import type { LatLng } from "@/shared/types/geo";
import { haversineMeters, pathLengthMeters } from "@/shared/lib/geoMeasure";

export { pathLengthMeters };

/**
 * @deprecated Cyclic rotation left start-adjacent remnants for the end of the
 * tour. Prefer `planSwaths` open-field ordering.
 */
export function alignPathToEndpoints(
  path: LatLng[],
  start: LatLng,
  end: LatLng | null,
): LatLng[] {
  if (path.length === 0) {
    return end ? [start, end] : [start, start];
  }

  let nearestIndex = 0;
  let nearestDist = Number.POSITIVE_INFINITY;

  path.forEach((vertex, index) => {
    const d = haversineMeters(start, vertex);
    if (d < nearestDist) {
      nearestDist = d;
      nearestIndex = index;
    }
  });

  // Prefer the nearer path end over mid-path rotation when possible.
  const dFirst = haversineMeters(start, path[0]!);
  const dLast = haversineMeters(start, path[path.length - 1]!);
  let ordered = path;
  if (dLast < dFirst && dLast <= nearestDist * 1.05) {
    ordered = [...path].reverse();
  } else if (nearestIndex !== 0 && nearestDist < Math.min(dFirst, dLast) * 0.5) {
    // Only rotate when start is clearly mid-path and much closer than ends.
    ordered = [...path.slice(nearestIndex), ...path.slice(0, nearestIndex)];
  }

  const open: LatLng[] = [start, ...ordered];
  if (end) open.push(end);
  return open;
}

/** @deprecated Prefer alignPathToEndpoints — kept for any residual callers. */
export function alignPathToStart(path: LatLng[], start: LatLng): LatLng[] {
  return alignPathToEndpoints(path, start, start);
}
