import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import {
  fromLocal,
  toLocal,
  type LocalFrame,
  type LocalXY,
} from "./localFrame";

export type SwathSegment = {
  /** Along-track low end (smaller local y). */
  entry: LatLng;
  /** Along-track high end (larger local y). */
  exit: LatLng;
  lengthMeters: number;
};

function closeLocalRing(ring: LocalXY[]): LocalXY[] {
  if (ring.length === 0) return ring;
  const first = ring[0]!;
  const last = ring[ring.length - 1]!;
  if (first.x === last.x && first.y === last.y) return ring;
  return [...ring, { ...first }];
}

/** Ray-cast point-in-polygon in local XY meters. */
function localPointInPolygon(point: LocalXY, ring: LocalXY[]): boolean {
  const closed = closeLocalRing(ring);
  let inside = false;
  for (let i = 0, j = closed.length - 1; i < closed.length; j = i++) {
    const a = closed[i]!;
    const b = closed[j]!;
    const intersect =
      a.y > point.y !== b.y > point.y &&
      point.x <
        ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y + Number.EPSILON) + a.x;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Intersection y of edge a→b with vertical line x = swathX.
 * Endpoints counted once (t in [0, 1)).
 */
function edgeIntersectY(a: LocalXY, b: LocalXY, swathX: number): number | null {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 1e-9) return null;
  const t = (swathX - a.x) / dx;
  if (t < 0 || t >= 1) return null;
  return a.y + t * (b.y - a.y);
}

/**
 * Y-intervals where the swath centerline (x = swathX) lies inside the polygon.
 */
export function swathYIntervals(
  localRing: LocalXY[],
  swathX: number,
): { yMin: number; yMax: number }[] {
  const closed = closeLocalRing(localRing);
  if (closed.length < 4) return [];

  const ys: number[] = [];
  for (let i = 0; i < closed.length - 1; i += 1) {
    const a = closed[i]!;
    const b = closed[i + 1]!;
    const y = edgeIntersectY(a, b, swathX);
    if (y !== null) ys.push(y);
  }

  ys.sort((a, b) => a - b);

  const unique: number[] = [];
  for (const y of ys) {
    const prev = unique[unique.length - 1];
    if (prev === undefined || Math.abs(y - prev) > 1e-6) unique.push(y);
  }

  const intervals: { yMin: number; yMax: number }[] = [];
  for (let i = 0; i + 1 < unique.length; i += 1) {
    const yMin = unique[i]!;
    const yMax = unique[i + 1]!;
    if (yMax - yMin < 1e-6) continue;
    const mid: LocalXY = { x: swathX, y: (yMin + yMax) / 2 };
    if (localPointInPolygon(mid, localRing)) {
      intervals.push({ yMin, yMax });
    }
  }
  return intervals;
}

/**
 * Clip swath centerline at `swathX` to the polygon, preferring the interval
 * that overlaps `[yHintMin, yHintMax]` (parcel extent along-track).
 *
 * Extends to the true polygon edge when the parcel hint reaches within
 * `edgeSnapMeters` of that edge; otherwise stays within the parcel span so
 * split runs on the same row do not steal each other's length.
 */
export function clipSwathSegment(
  localRing: LocalXY[],
  frame: LocalFrame,
  swathX: number,
  yHintMin: number,
  yHintMax: number,
  edgeSnapMeters = 0,
): SwathSegment | null {
  const intervals = swathYIntervals(localRing, swathX);
  if (intervals.length === 0) return null;

  let best = intervals[0]!;
  let bestOverlap = -1;
  for (const interval of intervals) {
    const overlap =
      Math.min(interval.yMax, yHintMax) - Math.max(interval.yMin, yHintMin);
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      best = interval;
    }
  }

  // If no overlap, pick nearest interval by midpoint distance.
  if (bestOverlap < 0) {
    const hintMid = (yHintMin + yHintMax) / 2;
    best = intervals.reduce((a, b) => {
      const da = Math.abs((a.yMin + a.yMax) / 2 - hintMid);
      const db = Math.abs((b.yMin + b.yMax) / 2 - hintMid);
      return da <= db ? a : b;
    });
  }

  let yMin = Math.max(best.yMin, yHintMin);
  let yMax = Math.min(best.yMax, yHintMax);
  if (yMax <= yMin) {
    yMin = best.yMin;
    yMax = best.yMax;
  } else {
    if (yHintMin - best.yMin <= edgeSnapMeters) yMin = best.yMin;
    if (best.yMax - yHintMax <= edgeSnapMeters) yMax = best.yMax;
  }

  const entry = fromLocal({ x: swathX, y: yMin }, frame);
  const exit = fromLocal({ x: swathX, y: yMax }, frame);
  return {
    entry,
    exit,
    lengthMeters: yMax - yMin,
  };
}

/** Local XY ring for a lat/lng polygon in the given frame. */
export function polygonToLocal(
  ring: LatLngPolygon,
  frame: LocalFrame,
): LocalXY[] {
  return ring.map((p) => toLocal(p, frame));
}
