"use client";

import { DivIcon, type LeafletMouseEvent } from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Marker, useMap } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { toLeafletLatLng } from "../../lib/toLeaflet";

type EditableWaypointMarkerProps = {
  point: LatLng;
  headingDeg: number;
  active: boolean;
  label: string;
  fill: string;
  stroke: string;
  onMove: (point: LatLng) => void;
  onHeadingChange: (headingDeg: number) => void;
  onDelete: () => void;
};

function normalizeHeading(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function bearingFromPoints(from: LatLng, to: LatLng): number {
  const dLng = to.lng - from.lng;
  const y =
    Math.sin(dLng * (Math.PI / 180)) * Math.cos(to.lat * (Math.PI / 180));
  const x =
    Math.cos(from.lat * (Math.PI / 180)) * Math.sin(to.lat * (Math.PI / 180)) -
    Math.sin(from.lat * (Math.PI / 180)) *
      Math.cos(to.lat * (Math.PI / 180)) *
      Math.cos(dLng * (Math.PI / 180));
  return normalizeHeading((Math.atan2(y, x) * 180) / Math.PI);
}

function createWaypointIcon(
  fill: string,
  stroke: string,
  headingDeg: number,
  movable: boolean,
) {
  const size = 40;
  const hub = 14;
  const cursor = movable ? "move" : "pointer";
  return new DivIcon({
    className: "!border-0 !bg-transparent",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;position:relative;transform:rotate(${headingDeg}deg);">
      <div style="position:absolute;left:50%;top:2px;transform:translateX(-50%);width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:12px solid ${stroke};pointer-events:none;"></div>
      <div data-heading-handle="1" style="position:absolute;left:50%;top:0;transform:translate(-50%,-2px);width:12px;height:12px;border-radius:9999px;background:${fill};border:2px solid ${stroke};cursor:grab;z-index:2;"></div>
      <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${hub}px;height:${hub}px;border-radius:9999px;background:${fill};border:3px solid ${stroke};cursor:${cursor};"></div>
    </div>`,
  });
}

export function EditableWaypointMarker({
  point,
  headingDeg,
  active,
  fill,
  stroke,
  onMove,
  onHeadingChange,
  onDelete,
}: EditableWaypointMarkerProps) {
  const map = useMap();
  const rotatingRef = useRef(false);
  const pointRef = useRef(point);
  pointRef.current = point;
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

  const icon = useMemo(
    () => createWaypointIcon(fill, stroke, headingDeg, ctrlHeld),
    [fill, stroke, headingDeg, ctrlHeld],
  );

  useEffect(() => {
    return () => {
      map.dragging.enable();
    };
  }, [map]);

  const startHeadingDrag = useCallback(
    (event: LeafletMouseEvent) => {
      event.originalEvent.preventDefault();
      event.originalEvent.stopPropagation();
      rotatingRef.current = true;
      map.dragging.disable();

      const onMoveMap = (moveEvent: LeafletMouseEvent) => {
        if (!rotatingRef.current) return;
        const next = bearingFromPoints(pointRef.current, {
          lat: moveEvent.latlng.lat,
          lng: moveEvent.latlng.lng,
        });
        onHeadingChange(next);
      };

      const onUp = () => {
        rotatingRef.current = false;
        map.dragging.enable();
        map.off("mousemove", onMoveMap);
        map.off("mouseup", onUp);
        window.removeEventListener("mouseup", onUp);
      };

      map.on("mousemove", onMoveMap);
      map.on("mouseup", onUp);
      window.addEventListener("mouseup", onUp);
    },
    [map, onHeadingChange],
  );

  if (!active) {
    return (
      <Marker
        position={toLeafletLatLng(point)}
        icon={createWaypointIcon(fill, stroke, headingDeg, false)}
        interactive={false}
        keyboard={false}
      />
    );
  }

  return (
    <Marker
      position={toLeafletLatLng(point)}
      icon={icon}
      draggable={ctrlHeld}
      eventHandlers={{
        click: (event) => {
          const target = event.originalEvent.target as HTMLElement | null;
          if (target?.closest?.("[data-heading-handle]")) {
            event.originalEvent.preventDefault();
            event.originalEvent.stopPropagation();
            startHeadingDrag(event);
            return;
          }
          event.originalEvent.stopPropagation();
        },
        mousedown: (event) => {
          const target = event.originalEvent.target as HTMLElement | null;
          if (target?.closest?.("[data-heading-handle]")) {
            startHeadingDrag(event);
          }
        },
        contextmenu: (event) => {
          event.originalEvent.preventDefault();
          event.originalEvent.stopPropagation();
          onDelete();
        },
        dragstart: () => {
          if (rotatingRef.current) return;
          map.dragging.disable();
        },
        dragend: (event) => {
          map.dragging.enable();
          const { lat, lng } = event.target.getLatLng();
          onMove({ lat, lng });
        },
      }}
    />
  );
}
