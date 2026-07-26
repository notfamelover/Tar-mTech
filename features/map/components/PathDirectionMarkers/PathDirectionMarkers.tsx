"use client";

import { DivIcon } from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { samplePathArrows } from "../../lib/samplePathArrows";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type PathDirectionMarkersProps = {
  path: LatLng[];
  color: string;
  visible: boolean;
};

function createArrowIcon(bearing: number, color: string) {
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div style="width:18px;height:18px;display:flex;align-items:center;justify-content:center;transform:rotate(${bearing}deg);pointer-events:none;">
      <svg width="14" height="14" viewBox="0 0 14 14" xmlns="http://www.w3.org/2000/svg">
        <path d="M7 1 L13 11 L7 8.5 L1 11 Z" fill="${color}" stroke="#1A312C" stroke-width="1"/>
      </svg>
    </div>`,
  });
}

function createEndIcon(color: string) {
  return new DivIcon({
    className: "animate-pulse !border-0 !bg-transparent",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    html: `<div style="width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid #1A312C;box-shadow:0 0 0 3px rgba(255,244,225,0.55);pointer-events:none;"></div>`,
  });
}

export function PathDirectionMarkers({
  path,
  color,
  visible,
}: PathDirectionMarkersProps) {
  const arrows = useMemo(() => samplePathArrows(path), [path]);
  const end = path.length >= 2 ? path[path.length - 1]! : null;

  if (!visible || path.length < 2) return null;

  return (
    <>
      {arrows.map((arrow) => (
        <Marker
          key={arrow.id}
          position={toLeafletLatLng(arrow.point)}
          icon={createArrowIcon(arrow.bearing, color)}
          interactive={false}
          keyboard={false}
        />
      ))}
      {end && (
        <Marker
          position={toLeafletLatLng(end)}
          icon={createEndIcon(color)}
          interactive={false}
          keyboard={false}
        />
      )}
    </>
  );
}
