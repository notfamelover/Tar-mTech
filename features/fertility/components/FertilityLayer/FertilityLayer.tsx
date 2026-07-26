"use client";

import { Polygon, Tooltip } from "react-leaflet";
import { toLeafletLatLngs } from "@/features/map/lib/toLeaflet";
import { fertilityColor } from "../../lib/buildFertilityMap";
import type { FertilityMap } from "../../types";
import { FERTILITY_COPY } from "../../constants";

type FertilityLayerProps = {
  maps: FertilityMap[];
};

export function FertilityLayer({ maps }: FertilityLayerProps) {
  const visible = maps.filter((m) => m.visible && m.cells.length > 0);
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((map) =>
        map.cells.map((cell) => {
          const fill = fertilityColor(
            cell.value,
            map.legend.min,
            map.legend.max,
          );
          return (
            <Polygon
              key={`${map.id}-${cell.parcelId}`}
              positions={toLeafletLatLngs(cell.ring)}
              pathOptions={{
                color: fill,
                weight: 1,
                fillColor: fill,
                fillOpacity: 0.55,
                opacity: 0.8,
                interactive: true,
              }}
            >
              <Tooltip direction="center" opacity={0.95}>
                {`${map.regionName}: ${cell.value.toFixed(0)}`}
              </Tooltip>
            </Polygon>
          );
        }),
      )}
    </>
  );
}

type FertilityLegendProps = {
  maps: FertilityMap[];
};

export function FertilityLegend({ maps }: FertilityLegendProps) {
  const visible = maps.filter((m) => m.visible && m.cells.length > 0);
  if (visible.length === 0) return null;

  const mins = visible.map((m) => m.legend.min);
  const maxs = visible.map((m) => m.legend.max);
  const min = Math.min(...mins);
  const max = Math.max(...maxs);

  return (
    <div className="pointer-events-none absolute bottom-6 left-1/2 z-[1000] -translate-x-1/2 rounded-md border border-brand-700/50 bg-brand-950/90 px-4 py-2 shadow-lg backdrop-blur-sm">
      <p className="mb-1.5 text-center text-[11px] font-medium uppercase tracking-wide text-brand-300">
        Verimlilik indeksi
      </p>
      <div
        className="h-2.5 w-48 rounded-full"
        style={{
          background:
            "linear-gradient(90deg, #dc2626 0%, #eab308 50%, #16a34a 100%)",
        }}
      />
      <div className="mt-1 flex justify-between text-[10px] text-brand-50">
        <span>
          {FERTILITY_COPY.legendLow} ({min.toFixed(0)})
        </span>
        <span>
          {FERTILITY_COPY.legendHigh} ({max.toFixed(0)})
        </span>
      </div>
    </div>
  );
}
