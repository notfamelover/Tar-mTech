import distance from "@turf/distance";
import { point as turfPoint } from "@turf/helpers";
import type { LatLng } from "@/shared/types/geo";

/** Great-circle distance in meters (WGS84 sphere / Turf Haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  return distance(
    turfPoint([a.lng, a.lat]),
    turfPoint([b.lng, b.lat]),
    { units: "meters" },
  );
}

/** Initial bearing from `from` to `to`, degrees clockwise from north [0, 360). */
export function bearingDegrees(from: LatLng, to: LatLng): number {
  const dLng = to.lng - from.lng;
  const y =
    Math.sin((dLng * Math.PI) / 180) * Math.cos((to.lat * Math.PI) / 180);
  const x =
    Math.cos((from.lat * Math.PI) / 180) * Math.sin((to.lat * Math.PI) / 180) -
    Math.sin((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.cos((dLng * Math.PI) / 180);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function pathLengthMeters(path: LatLng[]): number {
  if (path.length < 2) return 0;

  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const curr = path[i];
    if (!prev || !curr) continue;
    total += haversineMeters(prev, curr);
  }
  return total;
}

/** Display length: whole meters under 1 km, otherwise km with 2 decimals. */
export function formatMeters(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(2)} km`;
  return `${Math.round(value)} m`;
}
