"use client";

import { useMapEvents } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import type { MapInteractionMode } from "../../constants";

/** Screen-pixel radius to close polygon by clicking the first vertex. */
const CLOSE_HIT_PX = 14;

type MapClickHandlerProps = {
  mode: MapInteractionMode;
  draftPoints: LatLng[];
  onDraftPointAdd: (point: LatLng) => void;
  onPolygonComplete: (polygon: LatLng[]) => void;
  onStartPointSet: (point: LatLng) => void;
  onEndPointSet: (point: LatLng) => void;
};

export function MapClickHandler({
  mode,
  draftPoints,
  onDraftPointAdd,
  onPolygonComplete,
  onStartPointSet,
  onEndPointSet,
}: MapClickHandlerProps) {
  useMapEvents({
    click(event) {
      const point: LatLng = {
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      };

      if (mode === "draw") {
        const first = draftPoints[0];
        if (draftPoints.length >= 3 && first) {
          const firstPx = event.target.latLngToContainerPoint([
            first.lat,
            first.lng,
          ]);
          const clickPx = event.containerPoint;
          const dx = firstPx.x - clickPx.x;
          const dy = firstPx.y - clickPx.y;
          if (Math.hypot(dx, dy) <= CLOSE_HIT_PX) {
            onPolygonComplete(draftPoints);
            return;
          }
        }
        onDraftPointAdd(point);
        return;
      }

      if (mode === "start") {
        onStartPointSet(point);
        return;
      }

      if (mode === "end") {
        onEndPointSet(point);
      }
    },
    dblclick(event) {
      if (mode !== "draw") return;
      event.originalEvent.preventDefault();
      if (draftPoints.length >= 3) {
        onPolygonComplete(draftPoints);
      }
    },
  });

  return null;
}
