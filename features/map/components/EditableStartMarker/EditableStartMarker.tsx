"use client";

import { DivIcon } from "leaflet";
import { useEffect } from "react";
import { Marker, Tooltip, useMap } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { MAP_OVERLAY } from "@/shared/config/theme";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type EditableStartMarkerProps = {
  point: LatLng;
  active: boolean;
  selected: boolean;
  onSelect: () => void;
  onMove: (point: LatLng) => void;
  onDelete: () => void;
};

function createStartIcon(selected: boolean) {
  const size = selected ? 20 : 16;
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${MAP_OVERLAY.startFill};border:3px solid ${MAP_OVERLAY.startStroke};box-shadow:0 0 0 ${selected ? 3 : 0}px rgba(137,215,183,0.8);cursor:grab;"></div>`,
  });
}

export function EditableStartMarker({
  point,
  active,
  selected,
  onSelect,
  onMove,
  onDelete,
}: EditableStartMarkerProps) {
  const map = useMap();

  useEffect(() => {
    if (!active || !selected) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      onDelete();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, selected, onDelete]);

  if (!active) {
    return (
      <Marker
        position={toLeafletLatLng(point)}
        icon={createStartIcon(false)}
        interactive={false}
        keyboard={false}
      />
    );
  }

  return (
    <Marker
      position={toLeafletLatLng(point)}
      icon={createStartIcon(selected)}
      draggable
      eventHandlers={{
        click: (event) => {
          event.originalEvent.stopPropagation();
          onSelect();
        },
        contextmenu: (event) => {
          event.originalEvent.preventDefault();
          event.originalEvent.stopPropagation();
          onDelete();
        },
        dragstart: () => {
          map.dragging.disable();
          onSelect();
        },
        dragend: (event) => {
          map.dragging.enable();
          const { lat, lng } = event.target.getLatLng();
          onMove({ lat, lng });
        },
      }}
    >
      {selected && (
        <Tooltip direction="top" offset={[0, -10]} permanent>
          Başlangıç — sürükle / Del / sağ tık
        </Tooltip>
      )}
    </Marker>
  );
}
