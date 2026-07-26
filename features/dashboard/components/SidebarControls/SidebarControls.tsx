"use client";

import type { ReactNode } from "react";
import { FertilitySidebar } from "@/features/fertility/components/FertilitySidebar";
import { OperationSidebar } from "@/features/operation/components/OperationSidebar";
import { Button } from "@/shared/components/ui/Button";
import { regionColorAt } from "@/shared/config/theme";
import { DASHBOARD_COPY } from "../../constants";
import type {
  DashboardCategory,
  RegionInfoPanelKind,
  SidebarControlsProps,
} from "../../types";

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.8 21.8 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.9 21.9 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function CoordinatesIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}

function StatusIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M8 6h13M8 12h13M8 18h13" strokeLinecap="round" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M3 6h18" strokeLinecap="round" />
      <path d="M8 6V4h8v2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M19 6l-1 14H6L5 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </svg>
  );
}

function IconToggleButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded p-1 transition-colors hover:bg-brand-700/40 ${
        active
          ? "bg-brand-700/60 text-brand-50"
          : "text-brand-300 hover:text-brand-50"
      }`}
    >
      {children}
    </button>
  );
}

const CATEGORIES: { id: DashboardCategory; label: string }[] = [
  { id: "enclosure", label: DASHBOARD_COPY.categoryEnclosure },
  { id: "operation", label: DASHBOARD_COPY.categoryOperation },
  { id: "fertility", label: DASHBOARD_COPY.categoryFertility },
];

function EnclosurePanel({
  regions,
  activeRegionId,
  coverageByRegion,
  regionInfoPanel,
  lockedRegionIds,
  onSelectRegion,
  onAddRegion,
  onRenameRegion,
  onDeleteRegion,
  onToggleRegionVisible,
  onToggleRegionInfo,
}: Pick<
  SidebarControlsProps,
  | "regions"
  | "activeRegionId"
  | "coverageByRegion"
  | "regionInfoPanel"
  | "lockedRegionIds"
  | "onSelectRegion"
  | "onAddRegion"
  | "onRenameRegion"
  | "onDeleteRegion"
  | "onToggleRegionVisible"
  | "onToggleRegionInfo"
>) {
  const isInfoActive = (regionId: string, kind: RegionInfoPanelKind) =>
    regionInfoPanel?.regionId === regionId && regionInfoPanel.kind === kind;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-300">
          {DASHBOARD_COPY.regions}
        </p>
        <Button variant="ghost" size="sm" onClick={onAddRegion}>
          {DASHBOARD_COPY.addRegion}
        </Button>
      </div>
      <ul className="space-y-2">
        {regions.map((region, index) => {
          const isActive = region.id === activeRegionId;
          const color = regionColorAt(index);
          const locked = lockedRegionIds.has(region.id);
          return (
            <li
              key={region.id}
              className={`rounded-md border p-2 transition-colors ${
                isActive
                  ? "border-brand-300/60 bg-brand-700/30"
                  : "border-brand-700/40 bg-brand-700/10"
              } ${region.visible ? "" : "opacity-60"}`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`${region.name} seç`}
                  onClick={() => onSelectRegion(region.id)}
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <input
                  type="text"
                  value={region.name}
                  disabled={locked}
                  onChange={(event) =>
                    onRenameRegion(region.id, event.target.value)
                  }
                  onFocus={() => onSelectRegion(region.id)}
                  className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-brand-50 outline-none focus:border-brand-300/50 disabled:opacity-70"
                />
                <IconToggleButton
                  label={DASHBOARD_COPY.coordinates}
                  active={isInfoActive(region.id, "coordinates")}
                  onClick={() => onToggleRegionInfo(region.id, "coordinates")}
                >
                  <CoordinatesIcon />
                </IconToggleButton>
                <IconToggleButton
                  label={DASHBOARD_COPY.status}
                  active={isInfoActive(region.id, "status")}
                  onClick={() => onToggleRegionInfo(region.id, "status")}
                >
                  <StatusIcon />
                </IconToggleButton>
                <button
                  type="button"
                  aria-label={
                    region.visible
                      ? DASHBOARD_COPY.hideRegion
                      : DASHBOARD_COPY.showRegion
                  }
                  title={
                    region.visible
                      ? DASHBOARD_COPY.hideRegion
                      : DASHBOARD_COPY.showRegion
                  }
                  onClick={() => onToggleRegionVisible(region.id)}
                  className="shrink-0 rounded p-1 text-brand-300 transition-colors hover:bg-brand-700/40 hover:text-brand-50"
                >
                  <EyeIcon open={region.visible} />
                </button>
                <button
                  type="button"
                  aria-label={DASHBOARD_COPY.deleteRegion}
                  title={
                    locked
                      ? DASHBOARD_COPY.regionLocked
                      : DASHBOARD_COPY.deleteRegion
                  }
                  disabled={locked}
                  onClick={() => onDeleteRegion(region.id)}
                  className="shrink-0 rounded p-1 text-red-500 transition-colors hover:bg-red-500/15 hover:text-red-400 disabled:opacity-40"
                >
                  <TrashIcon />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onSelectRegion(region.id)}
                className="mt-1 w-full text-left text-[11px] text-brand-300/80"
              >
                {region.polygon
                  ? `${region.polygon.length} köşe`
                  : region.draftPoints.length > 0
                    ? `çiziliyor (${region.draftPoints.length})`
                    : DASHBOARD_COPY.emptyRegion}
                {region.startPoint ? " · başlangıç" : ""}
                {region.endPoint ? " · bitiş" : ""}
                {coverageByRegion[region.id] ? " · rota" : ""}
                {!region.visible ? " · gizli" : ""}
                {locked ? " · kilitli" : ""}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SidebarControls(props: SidebarControlsProps) {
  const { category, onCategoryChange, fertilityBanner } = props;

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-5">
      <header className="space-y-1">
        <p className="font-[family-name:var(--font-dm-sans)] text-2xl font-semibold tracking-tight text-brand-50">
          {DASHBOARD_COPY.brand}
        </p>
        <p className="text-sm text-brand-300">{DASHBOARD_COPY.tagline}</p>
      </header>

      <div
        role="tablist"
        aria-label="Dashboard kategorileri"
        className="grid grid-cols-3 gap-1 rounded-md border border-brand-700/40 bg-brand-700/10 p-1"
      >
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={category === item.id}
            onClick={() => onCategoryChange(item.id)}
            className={`rounded px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
              category === item.id
                ? "bg-brand-700 text-brand-50"
                : "text-brand-300 hover:bg-brand-700/40 hover:text-brand-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {fertilityBanner && (
        <p className="rounded-md border border-brand-300/40 bg-brand-700/25 px-3 py-2 text-xs text-brand-50">
          {fertilityBanner}
        </p>
      )}

      {category === "enclosure" && (
        <EnclosurePanel
          regions={props.regions}
          activeRegionId={props.activeRegionId}
          coverageByRegion={props.coverageByRegion}
          regionInfoPanel={props.regionInfoPanel}
          lockedRegionIds={props.lockedRegionIds}
          onSelectRegion={props.onSelectRegion}
          onAddRegion={props.onAddRegion}
          onRenameRegion={props.onRenameRegion}
          onDeleteRegion={props.onDeleteRegion}
          onToggleRegionVisible={props.onToggleRegionVisible}
          onToggleRegionInfo={props.onToggleRegionInfo}
        />
      )}

      {category === "operation" && (
        <OperationSidebar
          operableRegions={props.operableRegions}
          selectedRegionId={props.operationSelectedRegionId}
          runningOperation={props.runningOperation}
          latestByRegion={props.latestOperationByRegion}
          telemetry={props.telemetry}
          speedMultiplier={props.speedMultiplier}
          anyRunning={props.anyOperationRunning}
          onSelectRegion={props.onSelectOperationRegion}
          onStart={props.onStartOperation}
          onCancel={props.onCancelOperation}
          onSpeedMultiplierChange={props.onSpeedMultiplierChange}
        />
      )}

      {category === "fertility" && (
        <FertilitySidebar
          maps={props.fertilityMaps}
          selectedMapId={props.selectedFertilityMapId}
          onSelectMap={props.onSelectFertilityMap}
          onToggleVisible={props.onToggleFertilityVisible}
          onDeleteMap={props.onDeleteFertilityMap}
        />
      )}
    </div>
  );
}
