import type { LatLngExpression } from "leaflet";
import type { LatLng } from "@/shared/types/geo";

export function toLeafletLatLng(point: LatLng): LatLngExpression {
  return [point.lat, point.lng];
}

export function toLeafletLatLngs(points: LatLng[]): LatLngExpression[] {
  return points.map(toLeafletLatLng);
}
