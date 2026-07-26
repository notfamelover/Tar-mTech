import type { LatLng } from "@/shared/types/geo";
import { METERS_PER_DEG_LAT } from "../constants";
import { normalizeHeadingDeg } from "./parallelHeading";

export type LocalFrame = {
  origin: LatLng;
  /** Radians, clockwise from north (matches UI heading). */
  headingRad: number;
};

export type LocalXY = { x: number; y: number };

export function createLocalFrame(
  origin: LatLng,
  headingDeg: number,
): LocalFrame {
  return {
    origin,
    headingRad: (normalizeHeadingDeg(headingDeg) * Math.PI) / 180,
  };
}

/** East/north meters relative to frame origin. */
function toEastNorth(point: LatLng, origin: LatLng): { east: number; north: number } {
  const cosLat = Math.cos((origin.lat * Math.PI) / 180);
  return {
    north: (point.lat - origin.lat) * METERS_PER_DEG_LAT,
    east: (point.lng - origin.lng) * METERS_PER_DEG_LAT * cosLat,
  };
}

function fromEastNorth(
  east: number,
  north: number,
  origin: LatLng,
): LatLng {
  const cosLat = Math.cos((origin.lat * Math.PI) / 180);
  return {
    lat: origin.lat + north / METERS_PER_DEG_LAT,
    lng: origin.lng + east / (METERS_PER_DEG_LAT * cosLat),
  };
}

/**
 * Local frame: +Y along heading, +X to the right of heading (machine cross-track).
 */
export function toLocal(point: LatLng, frame: LocalFrame): LocalXY {
  const { east, north } = toEastNorth(point, frame.origin);
  const c = Math.cos(frame.headingRad);
  const s = Math.sin(frame.headingRad);
  return {
    x: east * c - north * s,
    y: east * s + north * c,
  };
}

export function fromLocal(xy: LocalXY, frame: LocalFrame): LatLng {
  const c = Math.cos(frame.headingRad);
  const s = Math.sin(frame.headingRad);
  const east = xy.x * c + xy.y * s;
  const north = -xy.x * s + xy.y * c;
  return fromEastNorth(east, north, frame.origin);
}

export function polygonCentroid(ring: LatLng[]): LatLng {
  if (ring.length === 0) return { lat: 0, lng: 0 };
  let lat = 0;
  let lng = 0;
  for (const p of ring) {
    lat += p.lat;
    lng += p.lng;
  }
  return { lat: lat / ring.length, lng: lng / ring.length };
}
