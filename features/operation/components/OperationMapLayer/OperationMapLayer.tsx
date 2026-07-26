"use client";

import { memo } from "react";
import { Polyline } from "react-leaflet";
import { MachineHeadMarker } from "@/features/map/components/MachineHeadMarker/MachineHeadMarker";
import { toLeafletLatLngs } from "@/features/map/lib/toLeaflet";
import type { LatLng } from "@/shared/types/geo";
import type { OperationTelemetry } from "../../types";

type OperationMapLayerProps = {
  fullPath: LatLng[];
  telemetry: OperationTelemetry;
  color: string;
  active: boolean;
};

function OperationMapLayerInner({
  fullPath,
  telemetry,
  color,
  active,
}: OperationMapLayerProps) {
  if (!active) return null;

  return (
    <>
      {fullPath.length >= 2 && (
        <Polyline
          positions={toLeafletLatLngs(fullPath)}
          pathOptions={{
            color,
            weight: 3,
            opacity: 0.55,
            dashArray: "6 8",
            interactive: false,
          }}
        />
      )}
      {telemetry.position && (
        <MachineHeadMarker
          point={telemetry.position}
          color={color}
          visible
        />
      )}
    </>
  );
}

/** Static planned path + moving head — no growing traveled polyline (RAM). */
export const OperationMapLayer = memo(OperationMapLayerInner);
