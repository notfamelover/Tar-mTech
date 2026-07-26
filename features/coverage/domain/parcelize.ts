import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { polygon as turfPolygon, point as turfPoint } from "@turf/helpers";
import type { LatLngPolygon } from "@/shared/types/geo";
import type { Parcel, ParcelizeOptions } from "../types";
import {
  createLocalFrame,
  fromLocal,
  polygonCentroid,
  toLocal,
  type LocalFrame,
  type LocalXY,
} from "./localFrame";

function toTurfCoords(ring: LatLngPolygon): [number, number][] {
  const coords = ring.map((p) => [p.lng, p.lat] as [number, number]);
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (!first || !last) return coords;
  if (first[0] !== last[0] || first[1] !== last[1]) {
    coords.push([...first]);
  }
  return coords;
}

function localBBox(points: LocalXY[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

function cellRing(
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  frame: LocalFrame,
): LatLngPolygon {
  return [
    fromLocal({ x: x0, y: y0 }, frame),
    fromLocal({ x: x0 + dx, y: y0 }, frame),
    fromLocal({ x: x0 + dx, y: y0 + dy }, frame),
    fromLocal({ x: x0, y: y0 + dy }, frame),
  ];
}

/**
 * Split a polygon into width×length meter parcels aligned to `scanHeadingDeg`.
 * Local +Y = along heading; +X = right of heading (swath index).
 * `Parcel.row` = swath index (X); `Parcel.col` = along-track index (Y).
 */
export function parcelize(
  ring: LatLngPolygon,
  { widthMeters, lengthMeters, scanHeadingDeg = 0 }: ParcelizeOptions,
): Parcel[] {
  if (ring.length < 3) return [];
  if (widthMeters <= 0 || lengthMeters <= 0) return [];

  const coords = toTurfCoords(ring);
  const poly = turfPolygon([coords]);
  const origin = polygonCentroid(ring);
  const frame = createLocalFrame(origin, scanHeadingDeg);
  const localRing = ring.map((p) => toLocal(p, frame));
  const { minX, maxX, minY, maxY } = localBBox(localRing);

  const parcels: Parcel[] = [];
  let row = 0;

  for (let x = minX; x < maxX; x += widthMeters, row += 1) {
    let col = 0;
    for (let y = minY; y < maxY; y += lengthMeters, col += 1) {
      const centerLocal: LocalXY = {
        x: x + widthMeters / 2,
        y: y + lengthMeters / 2,
      };
      const center = fromLocal(centerLocal, frame);

      if (!booleanPointInPolygon(turfPoint([center.lng, center.lat]), poly)) {
        continue;
      }

      parcels.push({
        id: `${row}-${col}`,
        ring: cellRing(x, y, widthMeters, lengthMeters, frame),
        center,
        row,
        col,
      });
    }
  }

  return parcels;
}
