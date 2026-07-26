import type { MapInteractionMode } from "@/features/map/constants";
import type { CoverageResult } from "@/features/coverage/types";
import type { FertilityMap } from "@/features/fertility/types";
import type { Operation, OperationTelemetry, SimulationSpeedMultiplier } from "@/features/operation/types";
import type { DashboardCategory } from "./category";
import type { FarmRegion } from "./region";

export type { FarmRegion } from "./region";
export type { DashboardCategory } from "./category";

export type RegionInfoPanelKind = "coordinates" | "status";

export type RegionInfoPanelState = {
  kind: RegionInfoPanelKind;
  regionId: string;
} | null;

export type SidebarControlsProps = {
  category: DashboardCategory;
  onCategoryChange: (category: DashboardCategory) => void;
  // Enclosure
  regions: FarmRegion[];
  activeRegionId: string;
  coverageByRegion: Record<string, CoverageResult>;
  regionInfoPanel: RegionInfoPanelState;
  lockedRegionIds: Set<string>;
  onSelectRegion: (regionId: string) => void;
  onAddRegion: () => void;
  onRenameRegion: (regionId: string, name: string) => void;
  onDeleteRegion: (regionId: string) => void;
  onToggleRegionVisible: (regionId: string) => void;
  onToggleRegionInfo: (regionId: string, kind: RegionInfoPanelKind) => void;
  // Operation
  operableRegions: {
    id: string;
    name: string;
    colorIndex: number;
    pathLengthMeters: number;
  }[];
  operationSelectedRegionId: string | null;
  runningOperation: Operation | null;
  latestOperationByRegion: Record<string, Operation | undefined>;
  telemetry: OperationTelemetry;
  speedMultiplier: SimulationSpeedMultiplier;
  anyOperationRunning: boolean;
  onSelectOperationRegion: (regionId: string) => void;
  onStartOperation: (regionId: string) => void;
  onCancelOperation: () => void;
  onSpeedMultiplierChange: (value: SimulationSpeedMultiplier) => void;
  // Fertility
  fertilityMaps: FertilityMap[];
  selectedFertilityMapId: string | null;
  onSelectFertilityMap: (mapId: string) => void;
  onToggleFertilityVisible: (mapId: string) => void;
  onDeleteFertilityMap: (mapId: string) => void;
  fertilityBanner: string | null;
};

// Re-export for any leftover imports; modes live on the map toolbar now.
export type { MapInteractionMode };
