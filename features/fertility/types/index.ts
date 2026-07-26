import type { LatLng, LatLngPolygon } from "@/shared/types/geo";

export type FertilityCell = {
  parcelId: string;
  ring: LatLngPolygon;
  center: LatLng;
  value: number;
};

export type FertilityMap = {
  id: string;
  operationId: string;
  regionId: string;
  regionName: string;
  createdAt: string;
  visible: boolean;
  cells: FertilityCell[];
  legend: { min: number; max: number };
};
