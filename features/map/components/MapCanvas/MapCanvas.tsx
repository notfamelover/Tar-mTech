"use client";

import { useCallback, useState } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import { FertilityLegend } from "@/features/fertility/components/FertilityLayer";
import type { LatLng } from "@/shared/types/geo";
import { MAP_DEFAULTS } from "../../constants";
import type { MapCanvasProps } from "../../types";
import { MapClickHandler } from "../MapClickHandler/MapClickHandler";
import { MapCursorController } from "../MapCursorController/MapCursorController";
import { MapDragGuard } from "../MapDragGuard/MapDragGuard";
import { MapInteractionToolbar } from "../MapInteractionToolbar/MapInteractionToolbar";
import { MapLocationToolbar } from "../MapLocationToolbar/MapLocationToolbar";
import { MapOverlays } from "../MapOverlays/MapOverlays";
import { MapViewController } from "../MapViewController/MapViewController";
import { RegionInfoPanel } from "../RegionInfoPanel";

export function MapCanvas({
  mode,
  category,
  regions,
  activeRegionId,
  coverageByRegion,
  regionInfoPanel,
  canUndo,
  canRedo,
  geometryEditable,
  runningOperation,
  operationTelemetry,
  fertilityMaps,
  onModeChange,
  onDraftPointAdd,
  onPolygonComplete,
  onStartPointSet,
  onEndPointSet,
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
  onMachineWidthChange,
  onParcelLengthChange,
  onMinPassChange,
  onComputeRoute,
  onClearRoute,
  onUndo,
  onRedo,
  onCloseRegionInfo,
  onClearAll,
  fitBoundsTarget = null,
  onFitBoundsDone,
}: MapCanvasProps) {
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [flyToTarget, setFlyToTarget] = useState<LatLng | null>(null);

  const activeRegion =
    regions.find((region) => region.id === activeRegionId) ?? regions[0]!;
  const draftPoints = activeRegion.draftPoints;
  const canCompute = Boolean(activeRegion.polygon && activeRegion.startPoint);
  const canClearRoute = activeRegion.coverageEnabled;
  const showEnclosureToolbar = category === "enclosure";
  const showRegionInfo = category === "enclosure";
  const lockedRegionIds = new Set(
    runningOperation ? [runningOperation.regionId] : [],
  );

  const handleFlyToDone = useCallback(() => {
    setFlyToTarget(null);
  }, []);

  const handleFitBoundsDone = useCallback(() => {
    onFitBoundsDone?.();
  }, [onFitBoundsDone]);

  return (
    <div className="relative h-full w-full">
      {showRegionInfo && (
        <RegionInfoPanel
          panel={regionInfoPanel}
          regions={regions}
          coverageByRegion={coverageByRegion}
          onClose={onCloseRegionInfo}
          onClearAll={onClearAll}
        />
      )}
      {showEnclosureToolbar && (
        <MapInteractionToolbar
          mode={mode}
          activeRegion={activeRegion}
          canCompute={canCompute && geometryEditable}
          canClearRoute={canClearRoute && geometryEditable}
          canUndo={canUndo && geometryEditable}
          canRedo={canRedo && geometryEditable}
          onModeChange={onModeChange}
          onMachineWidthChange={onMachineWidthChange}
          onParcelLengthChange={onParcelLengthChange}
          onMinPassChange={onMinPassChange}
          onComputeRoute={onComputeRoute}
          onClearRoute={onClearRoute}
          onUndo={onUndo}
          onRedo={onRedo}
        />
      )}
      <MapLocationToolbar
        onFlyTo={setFlyToTarget}
        statusMessage={locationStatus}
        onStatusMessage={setLocationStatus}
      />
      {category === "fertility" && (
        <FertilityLegend maps={fertilityMaps} />
      )}
      <MapContainer
        center={[MAP_DEFAULTS.center.lat, MAP_DEFAULTS.center.lng]}
        zoom={MAP_DEFAULTS.zoom}
        minZoom={MAP_DEFAULTS.minZoom}
        maxZoom={MAP_DEFAULTS.maxZoom}
        className="h-full w-full"
        doubleClickZoom={mode !== "draw"}
        scrollWheelZoom
        zoomControl
      >
        <TileLayer
          attribution={MAP_DEFAULTS.tileAttribution}
          url={MAP_DEFAULTS.tileUrl}
          maxZoom={MAP_DEFAULTS.maxZoom}
          maxNativeZoom={MAP_DEFAULTS.maxNativeZoom}
        />
        <MapCursorController mode={mode} />
        <MapDragGuard mode={mode} />
        <MapViewController
          flyToTarget={flyToTarget}
          onFlyToDone={handleFlyToDone}
          fitBoundsTarget={fitBoundsTarget}
          onFitBoundsDone={handleFitBoundsDone}
        />
        {category === "enclosure" && (
          <MapClickHandler
            mode={mode}
            draftPoints={draftPoints}
            onDraftPointAdd={onDraftPointAdd}
            onPolygonComplete={onPolygonComplete}
            onStartPointSet={onStartPointSet}
            onEndPointSet={onEndPointSet}
          />
        )}
        <MapOverlays
          category={category}
          regions={regions}
          activeRegionId={activeRegionId}
          coverageByRegion={coverageByRegion}
          geometryEditable={geometryEditable}
          lockedRegionIds={lockedRegionIds}
          runningOperation={runningOperation}
          operationTelemetry={operationTelemetry}
          fertilityMaps={fertilityMaps}
          onDraftVertexMove={onDraftVertexMove}
          onDraftVertexDelete={onDraftVertexDelete}
          onDraftPolygonComplete={onDraftPolygonComplete}
          onPolygonVertexMove={onPolygonVertexMove}
          onPolygonVertexDelete={onPolygonVertexDelete}
          onStartPointMove={onStartPointMove}
          onStartPointDelete={onStartPointDelete}
          onStartHeadingChange={onStartHeadingChange}
          onEndPointMove={onEndPointMove}
          onEndPointDelete={onEndPointDelete}
          onEndHeadingChange={onEndHeadingChange}
        />
      </MapContainer>
    </div>
  );
}
