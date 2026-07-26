import { defaultMinPassMeters } from "@/features/coverage/constants";
import {
  INITIAL_MACHINE_WIDTH,
  INITIAL_PARCEL_LENGTH,
} from "../constants";
import type { FarmRegion } from "../types/region";

let regionSeq = 0;

export function createFarmRegion(name?: string): FarmRegion {
  regionSeq += 1;
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `region-${Date.now()}-${regionSeq}`;

  return {
    id,
    name: name ?? `Bölge ${regionSeq}`,
    polygon: null,
    draftPoints: [],
    startPoint: null,
    startHeadingDeg: 0,
    endPoint: null,
    endHeadingDeg: 0,
    machineWidthMeters: INITIAL_MACHINE_WIDTH,
    parcelLengthMeters: INITIAL_PARCEL_LENGTH,
    minPassMeters: defaultMinPassMeters(INITIAL_MACHINE_WIDTH),
    coverageEnabled: false,
    coverageNonce: 0,
    visible: true,
  };
}
