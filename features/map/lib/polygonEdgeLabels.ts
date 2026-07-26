import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import {
  bearingDegrees,
  formatMeters,
  haversineMeters,
} from "@/shared/lib/geoMeasure";

export type PolygonEdgeLabel = {
  id: string;
  midpoint: LatLng;
  lengthMeters: number;
  label: string;
  /** CSS rotation so text sits parallel to the edge and remains upright. */
  rotationDeg: number;
};

/**
 * Keep label readable: flip 180° when the edge bearing would put text upside-down.
 */
export function readableEdgeRotation(bearingDeg: number): number {
  let rotation = bearingDeg;
  if (rotation > 90 && rotation <= 270) {
    rotation = (rotation + 180) % 360;
  }
  return rotation;
}

/** Per-edge length labels for a closed polygon ring (no duplicate closing vertex). */
export function buildPolygonEdgeLabels(
  ring: LatLngPolygon,
): PolygonEdgeLabel[] {
  if (ring.length < 3) return [];

  const labels: PolygonEdgeLabel[] = [];
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const lengthMeters = haversineMeters(a, b);
    if (lengthMeters < 0.05) continue;

    const bearing = bearingDegrees(a, b);
    labels.push({
      id: `edge-${i}`,
      midpoint: {
        lat: (a.lat + b.lat) / 2,
        lng: (a.lng + b.lng) / 2,
      },
      lengthMeters,
      label: formatMeters(lengthMeters),
      rotationDeg: readableEdgeRotation(bearing),
    });
  }
  return labels;
}
