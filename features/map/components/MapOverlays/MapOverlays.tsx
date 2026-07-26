"use client";

import { Fragment } from "react";
import { Polygon, Polyline, Tooltip } from "react-leaflet";
import { COVERAGE_DEFAULTS } from "@/features/coverage/constants";
import type { CoverageResult } from "@/features/coverage/types";
import type { DashboardCategory } from "@/features/dashboard/types/category";
import type { FarmRegion } from "@/features/dashboard/types/region";
import { FertilityLayer } from "@/features/fertility/components/FertilityLayer";
import type { FertilityMap } from "@/features/fertility/types";
import { OperationMapLayer } from "@/features/operation/components/OperationMapLayer";
import type {
  Operation,
  OperationTelemetry,
} from "@/features/operation/types";
import { MAP_OVERLAY, regionColorAt } from "@/shared/config/theme";
import type { LatLng } from "@/shared/types/geo";
import { useAnimatedPath } from "../../hooks/useAnimatedPath";
import { toLeafletLatLngs } from "../../lib/toLeaflet";
import { EditableVertexMarkers } from "../EditableVertexMarkers/EditableVertexMarkers";
import { EditableWaypointMarker } from "../EditableWaypointMarker/EditableWaypointMarker";
import { MachineHeadMarker } from "../MachineHeadMarker/MachineHeadMarker";
import { PathDirectionMarkers } from "../PathDirectionMarkers/PathDirectionMarkers";
import { PolygonEdgeLengthLabels } from "../PolygonEdgeLengthLabels/PolygonEdgeLengthLabels";

type MapOverlaysProps = {
  category: DashboardCategory;
  regions: FarmRegion[];
  activeRegionId: string;
  coverageByRegion: Record<string, CoverageResult>;
  geometryEditable: boolean;
  lockedRegionIds: Set<string>;
  runningOperation: Operation | null;
  operationTelemetry: OperationTelemetry;
  fertilityMaps: FertilityMap[];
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
};

function RegionPathLayer({
  path,
  color,
  animate,
  replayKey,
}: {
  path: LatLng[];
  color: string;
  animate: boolean;
  replayKey: number;
}) {
  const { animatedPath, head, isComplete } = useAnimatedPath(
    path,
    animate,
    replayKey,
  );

  if (animatedPath.length < 2 && !head) return null;

  return (
    <>
      {animatedPath.length >= 2 && (
        <Polyline
          positions={toLeafletLatLngs(animatedPath)}
          pathOptions={{
            color,
            weight: 3,
            opacity: isComplete ? 0.95 : 0.75,
            interactive: false,
            className: isComplete
              ? "transition-opacity duration-300"
              : "animate-pulse",
          }}
        />
      )}
      <PathDirectionMarkers
        path={animatedPath}
        color={color}
        visible={isComplete}
      />
      {head && <MachineHeadMarker point={head} color={color} visible />}
    </>
  );
}

export function MapOverlays({
  category,
  regions,
  activeRegionId,
  coverageByRegion,
  geometryEditable,
  lockedRegionIds,
  runningOperation,
  operationTelemetry,
  fertilityMaps,
  onDraftVertexMove,
  onDraftVertexDelete,
  onDraftPolygonComplete,
  onPolygonVertexMove,
  onPolygonVertexDelete,
  onStartPointMove,
  onStartPointDelete,
  onStartHeadingChange,
  onEndPointMove,
  onEndPointDelete,
  onEndHeadingChange,
}: MapOverlaysProps) {
  const showEnclosureLayers = category === "enclosure" || category === "operation";
  const showFertility = category === "fertility";
  const showCoveragePath = category === "enclosure";
  const showParcelsGrid = category === "enclosure";
  const showOperationPreviewPath = category === "operation";

  return (
    <>
      {showFertility && <FertilityLayer maps={fertilityMaps} />}

      {showEnclosureLayers &&
        regions.map((region, regionIndex) => {
          if (!region.visible) return null;

          const color = regionColorAt(regionIndex);
          const isActive = region.id === activeRegionId;
          const coverage = coverageByRegion[region.id];
          const editable =
            geometryEditable &&
            isActive &&
            !lockedRegionIds.has(region.id);
          const showParcels =
            showParcelsGrid &&
            Boolean(coverage) &&
            coverage!.parcels.length <= COVERAGE_DEFAULTS.maxVisibleParcels;
          const opacity = isActive ? 1 : 0.45;
          const fillOpacity = isActive ? 0.28 : 0.12;
          const isOpRegion =
            runningOperation?.regionId === region.id &&
            category === "operation";

          return (
            <Fragment key={region.id}>
              {region.draftPoints.length > 0 && category === "enclosure" && (
                <>
                  <Polyline
                    positions={toLeafletLatLngs(region.draftPoints)}
                    pathOptions={{
                      color,
                      weight: 2,
                      dashArray: "6 6",
                      opacity,
                      interactive: false,
                    }}
                  />
                  <EditableVertexMarkers
                    points={region.draftPoints}
                    color={color}
                    active={editable}
                    onMove={(index, point) =>
                      onDraftVertexMove(region.id, index, point)
                    }
                    onDelete={(index) =>
                      onDraftVertexDelete(region.id, index)
                    }
                    onFirstVertexClick={() => {
                      if (region.draftPoints.length >= 3) {
                        onDraftPolygonComplete(region.id, region.draftPoints);
                      }
                    }}
                  />
                </>
              )}

              {region.polygon && region.polygon.length >= 3 && (
                <>
                  <Polygon
                    positions={toLeafletLatLngs(region.polygon)}
                    pathOptions={{
                      color,
                      weight: isActive ? 2.5 : 1.5,
                      fillColor: color,
                      fillOpacity: showFertility ? 0.08 : fillOpacity,
                      opacity,
                      interactive: false,
                    }}
                  >
                    <Tooltip
                      direction="center"
                      permanent={isActive}
                      opacity={0.95}
                    >
                      {region.name}
                    </Tooltip>
                  </Polygon>
                  {category === "enclosure" && (
                    <>
                      <EditableVertexMarkers
                        points={region.polygon}
                        color={color}
                        active={editable}
                        onMove={(index, point) =>
                          onPolygonVertexMove(region.id, index, point)
                        }
                        onDelete={(index) =>
                          onPolygonVertexDelete(region.id, index)
                        }
                      />
                      <PolygonEdgeLengthLabels
                        ring={region.polygon}
                        color={color}
                        opacity={isActive ? 1 : 0.55}
                      />
                    </>
                  )}
                </>
              )}

              {showParcels &&
                coverage!.parcels.map((parcel) => (
                  <Polygon
                    key={`${region.id}-${parcel.id}`}
                    positions={toLeafletLatLngs(parcel.ring)}
                    pathOptions={{
                      color: MAP_OVERLAY.parcelStroke,
                      weight: 1,
                      fillColor: color,
                      fillOpacity: isActive ? 0.18 : 0.08,
                      opacity: isActive ? 0.5 : 0.25,
                      interactive: false,
                    }}
                  />
                ))}

              {showCoveragePath &&
                coverage &&
                coverage.path.length >= 2 &&
                !isOpRegion && (
                  <RegionPathLayer
                    path={coverage.path}
                    color={color}
                    animate={isActive}
                    replayKey={region.coverageNonce}
                  />
                )}

              {showOperationPreviewPath &&
                !isOpRegion &&
                isActive &&
                coverage &&
                coverage.path.length >= 2 && (
                  <Polyline
                    positions={toLeafletLatLngs(coverage.path)}
                    pathOptions={{
                      color,
                      weight: 2.5,
                      opacity: 0.7,
                      dashArray: "6 8",
                      interactive: false,
                    }}
                  />
                )}

              {isOpRegion && runningOperation && (
                <OperationMapLayer
                  fullPath={runningOperation.pathSnapshot}
                  telemetry={operationTelemetry}
                  color={color}
                  active
                />
              )}

              {category === "enclosure" && region.startPoint && (
                <EditableWaypointMarker
                  point={region.startPoint}
                  headingDeg={region.startHeadingDeg}
                  active={editable}
                  label="Başlangıç"
                  fill={MAP_OVERLAY.startFill}
                  stroke={MAP_OVERLAY.startStroke}
                  onMove={(point) => onStartPointMove(region.id, point)}
                  onHeadingChange={(heading) =>
                    onStartHeadingChange(region.id, heading)
                  }
                  onDelete={() => onStartPointDelete(region.id)}
                />
              )}

              {category === "enclosure" && region.endPoint && (
                <EditableWaypointMarker
                  point={region.endPoint}
                  headingDeg={region.endHeadingDeg}
                  active={editable}
                  label="Bitiş"
                  fill={MAP_OVERLAY.endFill}
                  stroke={MAP_OVERLAY.endStroke}
                  onMove={(point) => onEndPointMove(region.id, point)}
                  onHeadingChange={(heading) =>
                    onEndHeadingChange(region.id, heading)
                  }
                  onDelete={() => onEndPointDelete(region.id)}
                />
              )}
            </Fragment>
          );
        })}

      {showFertility &&
        regions.map((region, regionIndex) => {
          if (!region.visible || !region.polygon || region.polygon.length < 3) {
            return null;
          }
          const hasMap = fertilityMaps.some(
            (m) => m.regionId === region.id && m.visible,
          );
          if (hasMap) return null;
          const color = regionColorAt(regionIndex);
          return (
            <Polygon
              key={`fert-outline-${region.id}`}
              positions={toLeafletLatLngs(region.polygon)}
              pathOptions={{
                color,
                weight: 1.5,
                fillOpacity: 0.05,
                opacity: 0.4,
                interactive: false,
              }}
            />
          );
        })}
    </>
  );
}
