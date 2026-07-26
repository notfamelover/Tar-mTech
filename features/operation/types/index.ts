import type { LatLng } from "@/shared/types/geo";

export type OperationStatus = "idle" | "running" | "completed" | "cancelled";

export type Operation = {
  id: string;
  regionId: string;
  regionName: string;
  status: OperationStatus;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  pathSnapshot: LatLng[];
  pathLengthMeters: number;
  machineWidthMeters: number;
  plannedSpeedMps: number;
  fuelStartLiters: number;
};

export type OperationTelemetry = {
  position: LatLng | null;
  headingDeg: number;
  speedMps: number;
  progressPct: number;
  distanceTraveledMeters: number;
  remainingMeters: number;
  etaSeconds: number;
  temperatureC: number;
  fuelLiters: number;
  sampleCount: number;
  elapsedSeconds: number;
};

export type FertilitySample = {
  position: LatLng;
  value: number;
  distanceAlongMeters: number;
};

export type SimulationSpeedMultiplier = 1 | 5 | 10 | 100;
