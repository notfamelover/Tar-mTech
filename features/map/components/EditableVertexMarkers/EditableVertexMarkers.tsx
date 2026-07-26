"use client";

import { DivIcon } from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { Marker, useMap } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type EditableVertexMarkersProps = {
  points: LatLng[];
  color: string;
  active: boolean;
  onMove: (index: number, point: LatLng) => void;
  onDelete: (index: number) => void;
  /** Pen-tool close: click first vertex (without Ctrl) when ≥3 points. */
  onFirstVertexClick?: () => void;
};

function createVertexIcon(color: string, movable: boolean) {
  const size = 12;
  const cursor = movable ? "move" : "pointer";
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #FFF4E1;box-shadow:0 0 0 1px #1A312C;cursor:${cursor};"></div>`,
  });
}

export function EditableVertexMarkers({
  points,
  color,
  active,
  onMove,
  onDelete,
  onFirstVertexClick,
}: EditableVertexMarkersProps) {
  const map = useMap();
  const [ctrlHeld, setCtrlHeld] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Control") setCtrlHeld(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Control") setCtrlHeld(false);
    };
    const onBlur = () => setCtrlHeld(false);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useEffect(() => {
    return () => {
      map.dragging.enable();
    };
  }, [map]);

  const iconIdle = useMemo(() => createVertexIcon(color, false), [color]);
  const iconMove = useMemo(() => createVertexIcon(color, true), [color]);
  const icon = ctrlHeld ? iconMove : iconIdle;

  if (!active) {
    return (
      <>
        {points.map((point, index) => (
          <Marker
            key={`v-ro-${index}`}
            position={toLeafletLatLng(point)}
            icon={iconIdle}
            interactive={false}
            keyboard={false}
          />
        ))}
      </>
    );
  }

  return (
    <>
      {points.map((point, index) => (
        <Marker
          key={`v-${index}`}
          position={toLeafletLatLng(point)}
          icon={icon}
          draggable={ctrlHeld}
          eventHandlers={{
            click: (event) => {
              event.originalEvent.stopPropagation();
              if (event.originalEvent.ctrlKey) return;
              if (
                index === 0 &&
                points.length >= 3 &&
                onFirstVertexClick
              ) {
                onFirstVertexClick();
              }
            },
            contextmenu: (event) => {
              event.originalEvent.preventDefault();
              event.originalEvent.stopPropagation();
              onDelete(index);
            },
            dragstart: () => {
              map.dragging.disable();
            },
            dragend: (event) => {
              map.dragging.enable();
              const { lat, lng } = event.target.getLatLng();
              onMove(index, { lat, lng });
            },
          }}
        />
      ))}
    </>
  );
}
