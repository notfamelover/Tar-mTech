"use client";

import { DivIcon } from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { LatLngPolygon } from "@/shared/types/geo";
import { buildPolygonEdgeLabels } from "../../lib/polygonEdgeLabels";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type PolygonEdgeLengthLabelsProps = {
  ring: LatLngPolygon;
  color: string;
  opacity?: number;
};

function createLengthIcon(
  text: string,
  rotationDeg: number,
  color: string,
  opacity: number,
) {
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [72, 20],
    iconAnchor: [36, 10],
    html: `<div style="width:72px;height:20px;display:flex;align-items:center;justify-content:center;transform:rotate(${rotationDeg}deg);pointer-events:none;opacity:${opacity};">
      <span style="font:600 11px/1 ui-sans-serif,system-ui,sans-serif;color:${color};text-shadow:0 0 3px rgba(26,49,44,0.95),0 1px 2px rgba(26,49,44,0.8);white-space:nowrap;letter-spacing:0.02em;">${text}</span>
    </div>`,
  });
}

export function PolygonEdgeLengthLabels({
  ring,
  color,
  opacity = 1,
}: PolygonEdgeLengthLabelsProps) {
  const labels = useMemo(() => buildPolygonEdgeLabels(ring), [ring]);

  if (labels.length === 0) return null;

  return (
    <>
      {labels.map((edge) => (
        <Marker
          key={edge.id}
          position={toLeafletLatLng(edge.midpoint)}
          icon={createLengthIcon(edge.label, edge.rotationDeg, color, opacity)}
          interactive={false}
          keyboard={false}
        />
      ))}
    </>
  );
}
