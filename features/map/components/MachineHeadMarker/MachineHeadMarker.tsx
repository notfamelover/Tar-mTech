"use client";

import { DivIcon } from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type MachineHeadMarkerProps = {
  point: LatLng;
  color: string;
  visible: boolean;
};

function createMachineIcon(color: string) {
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="width:18px;height:18px;border-radius:4px;background:${color};border:2px solid #1A312C;box-shadow:0 0 0 3px rgba(255,244,225,0.45);transform:rotate(45deg);pointer-events:none;"></div>`,
  });
}

export function MachineHeadMarker({
  point,
  color,
  visible,
}: MachineHeadMarkerProps) {
  const icon = useMemo(() => createMachineIcon(color), [color]);

  if (!visible) return null;

  return (
    <Marker
      position={toLeafletLatLng(point)}
      icon={icon}
      interactive={false}
      keyboard={false}
      zIndexOffset={800}
    />
  );
}
