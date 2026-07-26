"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type { MapInteractionMode } from "../../constants";

type MapDragGuardProps = {
  mode: MapInteractionMode;
};

/**
 * Ensures map dragging stays enabled in Gez (pan) mode.
 * Marker drag handlers can leave dragging disabled if remounted mid-drag.
 */
export function MapDragGuard({ mode }: MapDragGuardProps) {
  const map = useMap();

  useEffect(() => {
    if (mode === "pan") {
      map.dragging.enable();
    }
  }, [map, mode]);

  useEffect(() => {
    return () => {
      map.dragging.enable();
    };
  }, [map]);

  return null;
}
