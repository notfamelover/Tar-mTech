"use client";

import { Button } from "@/shared/components/ui/Button";
import { formatMeters } from "@/shared/lib/geoMeasure";
import { regionColorAt } from "@/shared/config/theme";
import { OPERATION_COPY, OPERATION_DEFAULTS } from "../../constants";
import type {
  Operation,
  OperationTelemetry,
  SimulationSpeedMultiplier,
} from "../../types";

type OperationSidebarProps = {
  operableRegions: {
    id: string;
    name: string;
    colorIndex: number;
    pathLengthMeters: number;
  }[];
  selectedRegionId: string | null;
  runningOperation: Operation | null;
  latestByRegion: Record<string, Operation | undefined>;
  telemetry: OperationTelemetry;
  speedMultiplier: SimulationSpeedMultiplier;
  anyRunning: boolean;
  onSelectRegion: (regionId: string) => void;
  onStart: (regionId: string) => void;
  onCancel: () => void;
  onSpeedMultiplierChange: (value: SimulationSpeedMultiplier) => void;
};

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  const s = Math.round(seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m <= 0) return `${r} sn`;
  return `${m} dk ${r.toString().padStart(2, "0")} sn`;
}

function formatSpeed(mps: number): string {
  return `${(mps * 3.6).toFixed(1)} km/h`;
}

function statusLabel(status: Operation["status"] | undefined): string {
  switch (status) {
    case "running":
      return OPERATION_COPY.running;
    case "completed":
      return OPERATION_COPY.completed;
    case "cancelled":
      return OPERATION_COPY.cancelled;
    default:
      return OPERATION_COPY.ready;
  }
}

export function OperationSidebar({
  operableRegions,
  selectedRegionId,
  runningOperation,
  latestByRegion,
  telemetry,
  speedMultiplier,
  anyRunning,
  onSelectRegion,
  onStart,
  onCancel,
  onSpeedMultiplierChange,
}: OperationSidebarProps) {
  const selectedRunning =
    runningOperation?.regionId === selectedRegionId ? runningOperation : null;

  return (
    <section className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
        {OPERATION_COPY.title}
      </p>

      {operableRegions.length === 0 ? (
        <p className="rounded-md border border-brand-700/40 bg-brand-700/10 px-3 py-3 text-sm text-brand-300">
          {OPERATION_COPY.needRoute}
        </p>
      ) : (
        <ul className="space-y-2">
          {operableRegions.map((region) => {
            const isSelected = region.id === selectedRegionId;
            const latest = latestByRegion[region.id];
            const isThisRunning = runningOperation?.regionId === region.id;
            const color = regionColorAt(region.colorIndex);
            return (
              <li
                key={region.id}
                className={`rounded-md border p-2 transition-colors ${
                  isSelected
                    ? "border-brand-300/60 bg-brand-700/30"
                    : "border-brand-700/40 bg-brand-700/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRegion(region.id)}
                  className="flex w-full items-center gap-2 text-left"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-brand-50">
                    {region.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-brand-300">
                    {statusLabel(isThisRunning ? "running" : latest?.status)}
                  </span>
                </button>
                <p className="mt-1 text-[11px] text-brand-300/80">
                  Rota {formatMeters(region.pathLengthMeters)}
                </p>
                {isSelected && (
                  <div className="mt-2 flex gap-2">
                    {isThisRunning ? (
                      <Button
                        variant="danger"
                        size="sm"
                        className="flex-1"
                        onClick={onCancel}
                      >
                        {OPERATION_COPY.cancel}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        disabled={anyRunning}
                        title={
                          anyRunning ? OPERATION_COPY.anotherRunning : undefined
                        }
                        onClick={() => onStart(region.id)}
                      >
                        {OPERATION_COPY.start}
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="space-y-2 rounded-md border border-brand-700/40 bg-brand-700/10 p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
          {OPERATION_COPY.speedMultiplier}
        </p>
        <div className="flex gap-1">
          {OPERATION_DEFAULTS.speedMultipliers.map((mult) => (
            <Button
              key={mult}
              variant="ghost"
              size="sm"
              active={speedMultiplier === mult}
              className="flex-1"
              onClick={() => onSpeedMultiplierChange(mult)}
            >
              {mult}x
            </Button>
          ))}
        </div>
      </div>

      {(selectedRunning || telemetry.position) && selectedRunning && (
        <div className="space-y-2 rounded-md border border-brand-300/40 bg-brand-700/20 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
            Telemetri
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-brand-950">
            <div
              className="h-full rounded-full bg-brand-300 transition-[width] duration-100"
              style={{ width: `${Math.min(100, telemetry.progressPct)}%` }}
            />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <dt className="text-brand-300">{OPERATION_COPY.progress}</dt>
            <dd className="text-right text-brand-50">
              {telemetry.progressPct.toFixed(0)}%
            </dd>
            <dt className="text-brand-300">{OPERATION_COPY.speed}</dt>
            <dd className="text-right text-brand-50">
              {formatSpeed(telemetry.speedMps)}
            </dd>
            <dt className="text-brand-300">{OPERATION_COPY.temperature}</dt>
            <dd className="text-right text-brand-50">
              {telemetry.temperatureC.toFixed(1)} °C
            </dd>
            <dt className="text-brand-300">{OPERATION_COPY.fuel}</dt>
            <dd className="text-right text-brand-50">
              {telemetry.fuelLiters.toFixed(1)} L
            </dd>
            <dt className="text-brand-300">{OPERATION_COPY.remaining}</dt>
            <dd className="text-right text-brand-50">
              {formatMeters(telemetry.remainingMeters)}
            </dd>
            <dt className="text-brand-300">{OPERATION_COPY.eta}</dt>
            <dd className="text-right text-brand-50">
              {formatEta(telemetry.etaSeconds)}
            </dd>
          </dl>
        </div>
      )}
    </section>
  );
}
