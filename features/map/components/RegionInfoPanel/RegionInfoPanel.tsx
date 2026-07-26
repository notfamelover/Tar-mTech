"use client";

import type { CoverageResult } from "@/features/coverage/types";
import { COORD_DECIMALS, DASHBOARD_COPY } from "@/features/dashboard/constants";
import type {
  RegionInfoPanelKind,
  RegionInfoPanelState,
} from "@/features/dashboard/types";
import type { FarmRegion } from "@/features/dashboard/types/region";
import { Button } from "@/shared/components/ui/Button";
import { formatMeters } from "@/shared/lib/geoMeasure";
import type { LatLng } from "@/shared/types/geo";

type RegionInfoPanelProps = {
  panel: RegionInfoPanelState;
  regions: FarmRegion[];
  coverageByRegion: Record<string, CoverageResult>;
  onClose: () => void;
  onClearAll: () => void;
};

function formatCoord(point: LatLng) {
  return `${point.lat.toFixed(COORD_DECIMALS)}, ${point.lng.toFixed(COORD_DECIMALS)}`;
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
    </svg>
  );
}

function CoordinatesContent({ region }: { region: FarmRegion }) {
  const vertexSource =
    region.polygon && region.polygon.length > 0
      ? region.polygon
      : region.draftPoints;

  return (
    <div className="max-h-72 space-y-3 overflow-y-auto text-[11px] leading-relaxed">
      <div>
        <p className="mb-1 font-medium text-brand-300">
          {DASHBOARD_COPY.vertices}
          {region.polygon
            ? ""
            : region.draftPoints.length > 0
              ? " (taslak)"
              : ""}
        </p>
        {vertexSource.length === 0 ? (
          <p className="text-brand-300/70">—</p>
        ) : (
          <ol className="space-y-1 font-mono tabular-nums text-brand-50">
            {vertexSource.map((point, index) => (
              <li key={`v-${index}`}>
                {index + 1}. {formatCoord(point)}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div>
        <p className="mb-1 font-medium text-brand-300">
          {DASHBOARD_COPY.startPoint}
        </p>
        {region.startPoint ? (
          <p className="font-mono tabular-nums text-brand-50">
            {formatCoord(region.startPoint)}
            <span className="ml-2 text-brand-300">
              {Math.round(region.startHeadingDeg)}°
            </span>
          </p>
        ) : (
          <p className="text-brand-300/70">—</p>
        )}
      </div>
      <div>
        <p className="mb-1 font-medium text-brand-300">
          {DASHBOARD_COPY.endPoint}
        </p>
        {region.endPoint ? (
          <p className="font-mono tabular-nums text-brand-50">
            {formatCoord(region.endPoint)}
            <span className="ml-2 text-brand-300">
              {Math.round(region.endHeadingDeg)}°
            </span>
          </p>
        ) : (
          <p className="text-brand-300/70">—</p>
        )}
      </div>
    </div>
  );
}

function StatusContent({
  region,
  coverage,
  onClearAll,
}: {
  region: FarmRegion;
  coverage: CoverageResult | null;
  onClearAll: () => void;
}) {
  const orientationLabel =
    coverage != null ? `${Math.round(coverage.scanHeadingDeg)}°` : "—";

  return (
    <div className="space-y-2 text-sm">
      <ul className="space-y-1 text-brand-50">
        <li>
          Poligon:{" "}
          {region.polygon
            ? `${region.polygon.length} köşe`
            : region.draftPoints.length > 0
              ? `çiziliyor (${region.draftPoints.length})`
              : "yok"}
        </li>
        <li>Başlangıç: {region.startPoint ? "seçildi" : "yok"}</li>
        <li>Bitiş: {region.endPoint ? "seçildi" : "yok"}</li>
        <li>Parsel: {coverage ? coverage.parcels.length : "—"}</li>
        <li>
          {DASHBOARD_COPY.scanHeading}: {orientationLabel}
        </li>
        <li>
          Rota: {coverage ? formatMeters(coverage.pathLengthMeters) : "—"}
        </li>
      </ul>
      <Button variant="ghost" size="sm" onClick={onClearAll} className="mt-2 w-full">
        {DASHBOARD_COPY.clearAll}
      </Button>
    </div>
  );
}

function panelTitle(kind: RegionInfoPanelKind, regionName: string) {
  const label =
    kind === "coordinates" ? DASHBOARD_COPY.coordinates : DASHBOARD_COPY.status;
  return `${label} — ${regionName}`;
}

export function RegionInfoPanel({
  panel,
  regions,
  coverageByRegion,
  onClose,
  onClearAll,
}: RegionInfoPanelProps) {
  if (!panel) return null;

  const region = regions.find((item) => item.id === panel.regionId);
  if (!region) return null;

  const coverage = coverageByRegion[region.id] ?? null;

  return (
    <div className="pointer-events-auto absolute top-3 left-3 z-[1100] w-[min(100%-1.5rem,20rem)] rounded-lg border border-brand-700/40 bg-brand-950/95 p-3 shadow-lg backdrop-blur-sm">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
          {panelTitle(panel.kind, region.name)}
        </p>
        <button
          type="button"
          aria-label={DASHBOARD_COPY.closePanel}
          title={DASHBOARD_COPY.closePanel}
          onClick={onClose}
          className="shrink-0 rounded p-1 text-brand-300 transition-colors hover:bg-brand-700/40 hover:text-brand-50"
        >
          <CloseIcon />
        </button>
      </div>
      {panel.kind === "coordinates" ? (
        <CoordinatesContent region={region} />
      ) : (
        <StatusContent
          region={region}
          coverage={coverage}
          onClearAll={onClearAll}
        />
      )}
    </div>
  );
}
