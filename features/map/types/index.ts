import type { FarmRegion } from "@/features/dashboard/types/region";
import type { RegionInfoPanelState } from "@/features/dashboard/types";
import type { DashboardCategory } from "@/features/dashboard/types/category";
import type { CoverageResult } from "@/features/coverage/types";
import type { FertilityMap } from "@/features/fertility/types";
import type {
  Operation,
  OperationTelemetry,
} from "@/features/operation/types";
import type { LatLng } from "@/shared/types/geo";
import type { MapInteractionMode } from "../constants";

export type MapCanvasProps = {
  mode: MapInteractionMode;
  category: DashboardCategory;
  regions: FarmRegion[];
  activeRegionId: string;
  coverageByRegion: Record<string, CoverageResult>;
  regionInfoPanel: RegionInfoPanelState;
  canUndo: boolean;
  canRedo: boolean;
  geometryEditable: boolean;
  // Operation overlays
  runningOperation: Operation | null;
  operationTelemetry: OperationTelemetry;
  // Fertility
  fertilityMaps: FertilityMap[];
  onModeChange: (mode: MapInteractionMode) => void;
  onDraftPointAdd: (point: LatLng) => void;
  onPolygonComplete: (polygon: LatLng[]) => void;
  onStartPointSet: (point: LatLng) => void;
  onEndPointSet: (point: LatLng) => void;
  onDraftVertexMove: (regionId: string, index: number, point: LatLng) => void;
  onDraftVertexDelete: (regionId: string, index: number) => void;
  onDraftPolygonComplete: (regionId: string, points: LatLng[]) => void;
  onPolygonVertexMove: (regionId: string, index: number, point: LatLng) => void;
  onPolygonVertexDelete: (regionId: string, index: number) => void;
  onStartPointMove: (regionId: string, point: LatLng) => void;
  onStartPointDelete: (regionId: string) => void;
  onStartHeadingChange: (regionId: string, headingDeg: number) => void;
  onEndPointMove: (regionId: string, point: LatLng) => void;
  onEndPointDelete: (regionId: string) => void;
  onEndHeadingChange: (regionId: string, headingDeg: number) => void;
  onMachineWidthChange: (meters: number) => void;
  onParcelLengthChange: (meters: number) => void;
  onMinPassChange: (meters: number) => void;
  onComputeRoute: () => void;
  onClearRoute: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCloseRegionInfo: () => void;
  onClearAll: () => void;
  fitBoundsTarget?: LatLng[] | null;
  onFitBoundsDone?: () => void;
};
