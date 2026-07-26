"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import type { LatLng } from "@/shared/types/geo";
import { LOCATION_DEFAULTS } from "../../constants/location";

type MapViewControllerProps = {
  flyToTarget: LatLng | null;
  flyToZoom?: number;
  onFlyToDone: () => void;
  fitBoundsTarget?: LatLng[] | null;
  onFitBoundsDone?: () => void;
};

export function MapViewController({
  flyToTarget,
  flyToZoom = LOCATION_DEFAULTS.flyToZoom,
  onFlyToDone,
  fitBoundsTarget = null,
  onFitBoundsDone,
}: MapViewControllerProps) {
  const map = useMap();
  const onFlyToDoneRef = useRef(onFlyToDone);
  onFlyToDoneRef.current = onFlyToDone;
  const onFitBoundsDoneRef = useRef(onFitBoundsDone);
  onFitBoundsDoneRef.current = onFitBoundsDone;

  useEffect(() => {
    if (!flyToTarget) return;

    map.flyTo([flyToTarget.lat, flyToTarget.lng], flyToZoom, {
      duration: 1.1,
    });
    onFlyToDoneRef.current();
  }, [flyToTarget, flyToZoom, map]);

  useEffect(() => {
    if (!fitBoundsTarget || fitBoundsTarget.length === 0) return;

    if (fitBoundsTarget.length === 1) {
      const point = fitBoundsTarget[0]!;
      map.flyTo([point.lat, point.lng], flyToZoom, { duration: 1.1 });
    } else {
      const bounds = fitBoundsTarget.map(
        (point) => [point.lat, point.lng] as [number, number],
      );
      map.flyToBounds(bounds, {
        padding: [48, 48],
        maxZoom: 18,
        duration: 1.1,
      });
    }
    onFitBoundsDoneRef.current?.();
  }, [fitBoundsTarget, flyToZoom, map]);

  return null;
}
