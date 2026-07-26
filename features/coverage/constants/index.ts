export const COVERAGE_DEFAULTS = {
  machineWidthMeters: 4,
  parcelLengthMeters: 1,
  minWidthMeters: 0.5,
  maxWidthMeters: 20,
  minLengthMeters: 0.5,
  maxLengthMeters: 10,
  sizeStepMeters: 0.5,
  /** Skip drawing individual parcel polygons above this count. */
  maxVisibleParcels: 1500,
  /** Minimum swath pass length (UI slider). */
  minPassMetersFloor: 5,
  maxPassMeters: 200,
  passStepMeters: 1,
} as const;

/** Approximate meters per degree at mid-latitudes (Turkey ~39°). */
export const METERS_PER_DEG_LAT = 111_320;

/** Default min pass: max(3 × width, 20 m), clamped. */
export function defaultMinPassMeters(machineWidthMeters: number): number {
  const raw = Math.max(3 * machineWidthMeters, 20);
  return Math.min(
    COVERAGE_DEFAULTS.maxPassMeters,
    Math.max(COVERAGE_DEFAULTS.minPassMetersFloor, raw),
  );
}
