import {
  bearingDegrees,
  haversineMeters,
} from "@/shared/lib/geoMeasure";
import type { LatLng } from "@/shared/types/geo";

export type PathProgress = {
  position: LatLng;
  headingDeg: number;
  distanceAlongMeters: number;
  remainingMeters: number;
  progressPct: number;
  done: boolean;
};

/** Cumulative distances at each vertex: cum[i] = distance from start to path[i]. */
export function buildPathCumDistances(path: LatLng[]): number[] {
  const cum: number[] = [0];
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1]!;
    const curr = path[i]!;
    cum.push(cum[i - 1]! + haversineMeters(prev, curr));
  }
  return cum;
}

function interpolateLatLng(a: LatLng, b: LatLng, t: number): LatLng {
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
  };
}

/** Point along path at given arc-length distance from start. */
export function pointAlongPath(
  path: LatLng[],
  cum: number[],
  distanceMeters: number,
): PathProgress {
  const total = cum[cum.length - 1] ?? 0;
  if (path.length === 0) {
    return {
      position: { lat: 0, lng: 0 },
      headingDeg: 0,
      distanceAlongMeters: 0,
      remainingMeters: 0,
      progressPct: 0,
      done: true,
    };
  }

  if (path.length === 1 || total <= 0) {
    const only = path[0]!;
    return {
      position: { ...only },
      headingDeg: 0,
      distanceAlongMeters: 0,
      remainingMeters: 0,
      progressPct: 100,
      done: true,
    };
  }

  const clamped = Math.min(Math.max(distanceMeters, 0), total);
  const done = clamped >= total - 1e-6;

  let segIndex = 0;
  for (let i = 1; i < cum.length; i += 1) {
    if (cum[i]! >= clamped) {
      segIndex = i - 1;
      break;
    }
    segIndex = i - 1;
  }

  const a = path[segIndex]!;
  const b = path[Math.min(segIndex + 1, path.length - 1)]!;
  const segStart = cum[segIndex]!;
  const segEnd = cum[segIndex + 1] ?? segStart;
  const segLen = segEnd - segStart;
  const t = segLen > 0 ? (clamped - segStart) / segLen : 0;
  const position = interpolateLatLng(a, b, t);
  const headingDeg = haversineMeters(a, b) > 0.01 ? bearingDegrees(a, b) : 0;

  return {
    position,
    headingDeg,
    distanceAlongMeters: clamped,
    remainingMeters: Math.max(0, total - clamped),
    progressPct: total > 0 ? (clamped / total) * 100 : 100,
    done,
  };
}

/** Trace of path from start up to distanceAlongMeters (for progressive polyline). */
export function pathPrefix(
  path: LatLng[],
  cum: number[],
  distanceMeters: number,
): LatLng[] {
  if (path.length === 0) return [];
  const progress = pointAlongPath(path, cum, distanceMeters);
  if (progress.done) return path.map((p) => ({ ...p }));

  const result: LatLng[] = [];
  for (let i = 0; i < path.length; i += 1) {
    const d = cum[i]!;
    if (d <= distanceMeters) {
      result.push({ ...path[i]! });
    } else {
      break;
    }
  }
  const last = result[result.length - 1];
  if (
    !last ||
    Math.abs(last.lat - progress.position.lat) > 1e-10 ||
    Math.abs(last.lng - progress.position.lng) > 1e-10
  ) {
    result.push({ ...progress.position });
  }
  return result;
}
