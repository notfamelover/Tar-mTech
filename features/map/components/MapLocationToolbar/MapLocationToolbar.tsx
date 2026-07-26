"use client";

import type { LatLng } from "@/shared/types/geo";
import { LocateButton } from "../LocateButton/LocateButton";
import { LocationSearch } from "../LocationSearch/LocationSearch";

type MapLocationToolbarProps = {
  onFlyTo: (point: LatLng) => void;
  statusMessage: string | null;
  onStatusMessage: (message: string | null) => void;
};

export function MapLocationToolbar({
  onFlyTo,
  statusMessage,
  onStatusMessage,
}: MapLocationToolbarProps) {
  return (
    <div className="pointer-events-none absolute top-3 right-3 z-[1000] flex flex-col items-end gap-2">
      <div className="pointer-events-auto flex items-start gap-2">
        <LocationSearch
          onSelect={(point) => {
            onStatusMessage(null);
            onFlyTo(point);
          }}
        />
        <LocateButton
          onLocate={(point) => {
            onStatusMessage(null);
            onFlyTo(point);
          }}
          onError={(message) => onStatusMessage(message)}
        />
      </div>
      {statusMessage && (
        <p className="pointer-events-auto max-w-xs rounded-md border border-brand-300/50 bg-brand-50 px-3 py-2 text-xs text-brand-950 shadow-sm">
          {statusMessage}
        </p>
      )}
    </div>
  );
}
