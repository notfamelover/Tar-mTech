"use client";

import type { ReactElement } from "react";
import { COVERAGE_DEFAULTS } from "@/features/coverage/constants";
import type { FarmRegion } from "@/features/dashboard/types/region";
import { DASHBOARD_COPY } from "@/features/dashboard/constants";
import { Button } from "@/shared/components/ui/Button";
import type { MapInteractionMode } from "../../constants";

type MapInteractionToolbarProps = {
  mode: MapInteractionMode;
  activeRegion: FarmRegion;
  canCompute: boolean;
  canClearRoute: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onModeChange: (mode: MapInteractionMode) => void;
  onMachineWidthChange: (meters: number) => void;
  onParcelLengthChange: (meters: number) => void;
  onMinPassChange: (meters: number) => void;
  onComputeRoute: () => void;
  onClearRoute: () => void;
  onUndo: () => void;
  onRedo: () => void;
};

function IconPan({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 2v20M2 12h20" strokeLinecap="round" />
      <path d="M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" strokeLinecap="round" />
    </svg>
  );
}

function IconDraw({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 20l4.5-1.5L19 8l-3-3L5.5 15.5 4 20z" strokeLinejoin="round" />
      <path d="M14 7l3 3" strokeLinecap="round" />
    </svg>
  );
}

function IconStart({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5v2M12 17v2M5 12h2M17 12h2" strokeLinecap="round" />
      <path d="M12 9v6" strokeLinecap="round" />
    </svg>
  );
}

function IconEnd({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconUndo({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M9 14L4 9l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9h10a6 6 0 010 12h-3" strokeLinecap="round" />
    </svg>
  );
}

function IconRedo({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M15 14l5-5-5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 9H10a6 6 0 000 12h3" strokeLinecap="round" />
    </svg>
  );
}

type ToolbarIcon = (props: { className?: string }) => ReactElement;

const MODES: {
  id: MapInteractionMode;
  label: string;
  Icon: ToolbarIcon;
}[] = [
  { id: "pan", label: DASHBOARD_COPY.modePan, Icon: IconPan },
  { id: "draw", label: DASHBOARD_COPY.modeDraw, Icon: IconDraw },
  { id: "start", label: DASHBOARD_COPY.modeStart, Icon: IconStart },
  { id: "end", label: DASHBOARD_COPY.modeEnd, Icon: IconEnd },
];

export function MapInteractionToolbar({
  mode,
  activeRegion,
  canCompute,
  canClearRoute,
  canUndo,
  canRedo,
  onModeChange,
  onMachineWidthChange,
  onParcelLengthChange,
  onMinPassChange,
  onComputeRoute,
  onClearRoute,
  onUndo,
  onRedo,
}: MapInteractionToolbarProps) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] flex max-w-[min(100%-1.5rem,36rem)] flex-col gap-2">
      <div className="flex flex-wrap items-start gap-2">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-brand-700/40 bg-brand-950/90 p-1 shadow-lg backdrop-blur-sm">
          {MODES.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              size="sm"
              active={mode === item.id}
              onClick={() => onModeChange(item.id)}
              disabled={
                (item.id === "start" || item.id === "end") &&
                !activeRegion.polygon
              }
              className="px-2"
              title={item.label}
              aria-label={item.label}
            >
              <item.Icon />
            </Button>
          ))}
          <span className="mx-0.5 h-5 w-px shrink-0 bg-brand-700/50" />
          <Button
            variant="ghost"
            size="sm"
            onClick={onUndo}
            disabled={!canUndo}
            className="px-2"
            title={`${DASHBOARD_COPY.undo} (Ctrl+Z)`}
            aria-label={DASHBOARD_COPY.undo}
          >
            <IconUndo />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRedo}
            disabled={!canRedo}
            className="px-2"
            title={`${DASHBOARD_COPY.redo} (Ctrl+Shift+Z)`}
            aria-label={DASHBOARD_COPY.redo}
          >
            <IconRedo />
          </Button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-brand-700/40 bg-brand-950/90 p-1 shadow-lg backdrop-blur-sm">
          <Button size="sm" onClick={onComputeRoute} disabled={!canCompute}>
            {DASHBOARD_COPY.computeRoute}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearRoute}
            disabled={!canClearRoute}
          >
            {DASHBOARD_COPY.clearRoute}
          </Button>
        </div>
      </div>

      <div className="pointer-events-auto flex max-w-[min(100%,42rem)] flex-wrap items-center gap-5 rounded-lg border border-brand-700/40 bg-brand-950/90 px-3 py-2 shadow-lg backdrop-blur-sm">
        <label className="flex min-w-[8rem] flex-1 items-center gap-2 text-[11px] text-brand-300">
          <span className="shrink-0">{DASHBOARD_COPY.machineWidthShort}</span>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <input
              type="range"
              min={COVERAGE_DEFAULTS.minWidthMeters}
              max={COVERAGE_DEFAULTS.maxWidthMeters}
              step={COVERAGE_DEFAULTS.sizeStepMeters}
              value={activeRegion.machineWidthMeters}
              onChange={(event) =>
                onMachineWidthChange(Number(event.target.value))
              }
              className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-brand-700 accent-brand-300"
            />
            <span className="w-8 shrink-0 text-right tabular-nums text-brand-50">
              {activeRegion.machineWidthMeters}
            </span>
          </span>
        </label>
        <label className="flex min-w-[8rem] flex-1 items-center gap-2 text-[11px] text-brand-300">
          <span className="shrink-0">{DASHBOARD_COPY.parcelLengthShort}</span>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <input
              type="range"
              min={COVERAGE_DEFAULTS.minLengthMeters}
              max={COVERAGE_DEFAULTS.maxLengthMeters}
              step={COVERAGE_DEFAULTS.sizeStepMeters}
              value={activeRegion.parcelLengthMeters}
              onChange={(event) =>
                onParcelLengthChange(Number(event.target.value))
              }
              className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-brand-700 accent-brand-300"
            />
            <span className="w-8 shrink-0 text-right tabular-nums text-brand-50">
              {activeRegion.parcelLengthMeters}
            </span>
          </span>
        </label>
        <label
          className="flex min-w-[8rem] flex-1 items-center gap-2 text-[11px] text-brand-300"
          title="Kısa kenar şeritlerinin birleştirme / erken tarama eşiği (m)"
        >
          <span className="shrink-0">{DASHBOARD_COPY.minPassShort}</span>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <input
              type="range"
              min={COVERAGE_DEFAULTS.minPassMetersFloor}
              max={COVERAGE_DEFAULTS.maxPassMeters}
              step={COVERAGE_DEFAULTS.passStepMeters}
              value={activeRegion.minPassMeters}
              onChange={(event) => onMinPassChange(Number(event.target.value))}
              className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-brand-700 accent-brand-300"
            />
            <span className="w-8 shrink-0 text-right tabular-nums text-brand-50">
              {activeRegion.minPassMeters}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}
