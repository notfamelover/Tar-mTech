"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { snapToParallelAxis } from "@/features/coverage/domain/parallelHeading";
import { useRegionsCoverage } from "@/features/coverage/hooks/useRegionsCoverage";
import { FERTILITY_COPY } from "@/features/fertility/constants";
import { buildFertilityMap } from "@/features/fertility/lib/buildFertilityMap";
import type { FertilityMap } from "@/features/fertility/types";
import { OPERATION_DEFAULTS } from "@/features/operation/constants";
import { useOperationSimulation } from "@/features/operation/hooks/useOperationSimulation";
import type {
  Operation,
  SimulationSpeedMultiplier,
} from "@/features/operation/types";
import { MapCanvasDynamic } from "@/features/map/components/MapCanvas";
import type { MapInteractionMode } from "@/features/map/constants";
import { AppShell } from "@/shared/components/layout/AppShell";
import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import { SidebarControls } from "../components/SidebarControls";
import { INITIAL_MODE } from "../constants";
import { createFarmRegion } from "../lib/createFarmRegion";
import { regionFocusPoints } from "../lib/regionFocusPoints";
import type { FarmRegion } from "../types/region";
import type {
  DashboardCategory,
  RegionInfoPanelKind,
  RegionInfoPanelState,
} from "../types";

const MAX_UNDO = 80;
const SAVE_DEBOUNCE_MS = 400;

type GeometrySnapshot = {
  regionId: string;
  draftPoints: LatLng[];
  polygon: LatLngPolygon | null;
  startPoint: LatLng | null;
  startHeadingDeg: number;
  endPoint: LatLng | null;
  endHeadingDeg: number;
};

function updateRegion(
  regions: FarmRegion[],
  regionId: string,
  updater: (region: FarmRegion) => FarmRegion,
): FarmRegion[] {
  return regions.map((region) =>
    region.id === regionId ? updater(region) : region,
  );
}

function snapshotGeometry(region: FarmRegion): GeometrySnapshot {
  return {
    regionId: region.id,
    draftPoints: region.draftPoints.map((p) => ({ ...p })),
    polygon: region.polygon ? region.polygon.map((p) => ({ ...p })) : null,
    startPoint: region.startPoint ? { ...region.startPoint } : null,
    startHeadingDeg: region.startHeadingDeg,
    endPoint: region.endPoint ? { ...region.endPoint } : null,
    endHeadingDeg: region.endHeadingDeg,
  };
}

function applyGeometrySnapshot(
  region: FarmRegion,
  snap: GeometrySnapshot,
): FarmRegion {
  return {
    ...region,
    draftPoints: snap.draftPoints.map((p) => ({ ...p })),
    polygon: snap.polygon ? snap.polygon.map((p) => ({ ...p })) : null,
    startPoint: snap.startPoint ? { ...snap.startPoint } : null,
    startHeadingDeg: snap.startHeadingDeg,
    endPoint: snap.endPoint ? { ...snap.endPoint } : null,
    endHeadingDeg: snap.endHeadingDeg,
    coverageEnabled: false,
  };
}

function createInitialState(): {
  regions: FarmRegion[];
  activeRegionId: string;
} {
  const region = createFarmRegion("Bölge 1");
  return { regions: [region], activeRegionId: region.id };
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

export function DashboardPage() {
  const [initial] = useState(createInitialState);
  const [category, setCategory] = useState<DashboardCategory>("enclosure");
  const [mode, setMode] = useState<MapInteractionMode>(INITIAL_MODE);
  const [regions, setRegions] = useState<FarmRegion[]>(initial.regions);
  const [activeRegionId, setActiveRegionId] = useState(initial.activeRegionId);
  const [undoStack, setUndoStack] = useState<GeometrySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<GeometrySnapshot[]>([]);
  const [regionInfoPanel, setRegionInfoPanel] =
    useState<RegionInfoPanelState>(null);
  const [hydrated, setHydrated] = useState(false);
  const [fitBoundsTarget, setFitBoundsTarget] = useState<LatLng[] | null>(null);

  const [operations, setOperations] = useState<Operation[]>([]);
  const [fertilityMaps, setFertilityMaps] = useState<FertilityMap[]>([]);
  const [operationSelectedRegionId, setOperationSelectedRegionId] = useState<
    string | null
  >(null);
  const [selectedFertilityMapId, setSelectedFertilityMapId] = useState<
    string | null
  >(null);
  const [speedMultiplier, setSpeedMultiplier] =
    useState<SimulationSpeedMultiplier>(100);
  const [fertilityBanner, setFertilityBanner] = useState<string | null>(null);

  const regionsRef = useRef(regions);
  regionsRef.current = regions;
  const activeRegionIdRef = useRef(activeRegionId);
  activeRegionIdRef.current = activeRegionId;
  const coverageRef = useRef<ReturnType<typeof useRegionsCoverage>>({});
  const operationsRef = useRef<Operation[]>([]);
  const fertilityMapsHydrated = useRef(false);
  const operationsHydrated = useRef(false);

  const coverageByRegion = useRegionsCoverage(regions);
  coverageRef.current = coverageByRegion;
  operationsRef.current = operations;

  const activeRegion =
    regions.find((region) => region.id === activeRegionId) ?? regions[0]!;

  const runningOperation =
    operations.find((op) => op.status === "running") ?? null;

  const lockedRegionIds = useMemo(() => {
    const ids = new Set<string>();
    if (runningOperation) ids.add(runningOperation.regionId);
    return ids;
  }, [runningOperation]);

  const geometryEditable =
    category === "enclosure" && !lockedRegionIds.has(activeRegionId);

  const operableRegions = useMemo(() => {
    return regions
      .map((region, index) => {
        const coverage = coverageByRegion[region.id];
        if (!coverage || coverage.path.length < 2) return null;
        return {
          id: region.id,
          name: region.name,
          colorIndex: index,
          pathLengthMeters: coverage.pathLengthMeters,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [regions, coverageByRegion]);

  const latestOperationByRegion = useMemo(() => {
    const map: Record<string, Operation | undefined> = {};
    for (const op of operations) {
      const prev = map[op.regionId];
      if (!prev || op.createdAt >= prev.createdAt) {
        map[op.regionId] = op;
      }
    }
    return map;
  }, [operations]);

  const handleOperationComplete = useCallback(
    (payload: { operationId: string }) => {
      const op = operationsRef.current.find((o) => o.id === payload.operationId);
      if (!op) return;

      const coverage = coverageRef.current[op.regionId];
      const region = regionsRef.current.find((r) => r.id === op.regionId);
      const parcels = coverage?.parcels ?? [];

      // Parcel centers + seeded noise — no per-frame sample buffer needed.
      const fertilityMap = buildFertilityMap({
        operationId: op.id,
        regionId: op.regionId,
        regionName: op.regionName,
        parcels,
        samples: [],
        seed: `${op.regionId}:${op.id}`,
      });

      setOperations((prev) =>
        prev.map((item) =>
          item.id === payload.operationId
            ? {
                ...item,
                status: "completed",
                completedAt: new Date().toISOString(),
                // Drop route vertices from memory after run (heatmap doesn't need them).
                pathSnapshot: [],
              }
            : item,
        ),
      );

      setFertilityMaps((prev) => [fertilityMap, ...prev]);
      setSelectedFertilityMapId(fertilityMap.id);
      setFertilityBanner(FERTILITY_COPY.completedBanner);
      setCategory("fertility");
      setMode("pan");

      if (region) {
        const focus = regionFocusPoints(region);
        if (focus.length > 0) setFitBoundsTarget(focus);
      }
    },
    [],
  );

  const { telemetry, cancel: cancelSimulation } =
    useOperationSimulation({
      operation: runningOperation,
      speedMultiplier,
      onComplete: handleOperationComplete,
    });

  // Hydrate regions + operations + fertility
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const [regionsRes, opsRes, fertRes] = await Promise.all([
          fetch("/api/regions"),
          fetch("/api/operations"),
          fetch("/api/fertility-maps"),
        ]);

        if (regionsRes.ok) {
          const data = (await regionsRes.json()) as { regions?: FarmRegion[] };
          if (!cancelled && Array.isArray(data.regions) && data.regions.length > 0) {
            const loaded = data.regions.map((region) => ({
              ...region,
              coverageNonce: 0,
            }));
            setRegions(loaded);
            setActiveRegionId(loaded[0]!.id);
            const focus = regionFocusPoints(loaded[0]!);
            if (focus.length > 0) setFitBoundsTarget(focus);
          }
        }

        if (opsRes.ok) {
          const data = (await opsRes.json()) as { operations?: Operation[] };
          if (!cancelled && Array.isArray(data.operations)) {
            // Resume incomplete runs as cancelled (page reload mid-sim).
            const normalized = data.operations.map((op) =>
              op.status === "running"
                ? {
                    ...op,
                    status: "cancelled" as const,
                    completedAt: new Date().toISOString(),
                  }
                : op,
            );
            setOperations(normalized);
          }
        }
        operationsHydrated.current = true;

        if (fertRes.ok) {
          const data = (await fertRes.json()) as {
            fertilityMaps?: FertilityMap[];
          };
          if (!cancelled && Array.isArray(data.fertilityMaps)) {
            setFertilityMaps(data.fertilityMaps);
            if (data.fertilityMaps[0]) {
              setSelectedFertilityMapId(data.fertilityMaps[0].id);
            }
          }
        }
        fertilityMapsHydrated.current = true;
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
        operationsHydrated.current = true;
        fertilityMapsHydrated.current = true;
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/regions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: 1, regions }),
      }).catch((error) => {
        console.error("Failed to save regions:", error);
      });
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [regions, hydrated]);

  useEffect(() => {
    if (!hydrated || !operationsHydrated.current) return;
    const timer = window.setTimeout(() => {
      const slim = operations.map((op) => ({
        ...op,
        pathSnapshot: [] as Operation["pathSnapshot"],
      }));
      void fetch("/api/operations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: 1, operations: slim }),
      }).catch((error) => {
        console.error("Failed to save operations:", error);
      });
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [operations, hydrated]);

  useEffect(() => {
    if (!hydrated || !fertilityMapsHydrated.current) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/fertility-maps", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: 1, fertilityMaps }),
      }).catch((error) => {
        console.error("Failed to save fertility maps:", error);
      });
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [fertilityMaps, hydrated]);

  // Default operation selection when operable list changes.
  useEffect(() => {
    if (operableRegions.length === 0) {
      setOperationSelectedRegionId(null);
      return;
    }
    setOperationSelectedRegionId((prev) => {
      if (prev && operableRegions.some((r) => r.id === prev)) return prev;
      return operableRegions[0]!.id;
    });
  }, [operableRegions]);

  // Force pan mode outside enclosure.
  useEffect(() => {
    if (category !== "enclosure" && mode !== "pan") {
      setMode("pan");
    }
  }, [category, mode]);

  useEffect(() => {
    if (category !== "fertility") setFertilityBanner(null);
  }, [category]);

  const handleFitBoundsDone = useCallback(() => {
    setFitBoundsTarget(null);
  }, []);

  const pushUndo = useCallback((regionId?: string) => {
    const id = regionId ?? activeRegionIdRef.current;
    const region = regionsRef.current.find((r) => r.id === id);
    if (!region) return;
    if (lockedRegionIds.has(id)) return;
    const snap = snapshotGeometry(region);
    setUndoStack((prev) => [...prev.slice(-(MAX_UNDO - 1)), snap]);
    setRedoStack([]);
  }, [lockedRegionIds]);

  const handleUndo = useCallback(() => {
    if (category !== "enclosure") return;
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const snap = prev[prev.length - 1]!;
      if (lockedRegionIds.has(snap.regionId)) return prev;
      const current = regionsRef.current.find((r) => r.id === snap.regionId);
      if (current) {
        setRedoStack((redo) => [...redo, snapshotGeometry(current)]);
      }
      setRegions((regionsPrev) =>
        updateRegion(regionsPrev, snap.regionId, (region) =>
          applyGeometrySnapshot(region, snap),
        ),
      );
      setActiveRegionId(snap.regionId);
      return prev.slice(0, -1);
    });
  }, [category, lockedRegionIds]);

  const handleRedo = useCallback(() => {
    if (category !== "enclosure") return;
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const snap = prev[prev.length - 1]!;
      if (lockedRegionIds.has(snap.regionId)) return prev;
      const current = regionsRef.current.find((r) => r.id === snap.regionId);
      if (current) {
        setUndoStack((undo) => [...undo, snapshotGeometry(current)]);
      }
      setRegions((regionsPrev) =>
        updateRegion(regionsPrev, snap.regionId, (region) =>
          applyGeometrySnapshot(region, snap),
        ),
      );
      setActiveRegionId(snap.regionId);
      return prev.slice(0, -1);
    });
  }, [category, lockedRegionIds]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;

      const key = event.key.toLowerCase();
      if (key === "z" && event.shiftKey) {
        event.preventDefault();
        handleRedo();
        return;
      }
      if (key === "z") {
        event.preventDefault();
        handleUndo();
        return;
      }
      if (key === "y") {
        event.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleCategoryChange = useCallback((next: DashboardCategory) => {
    setCategory(next);
    setMode("pan");
    if (next !== "enclosure") setRegionInfoPanel(null);
  }, []);

  const handleModeChange = useCallback(
    (next: MapInteractionMode) => {
      if (category !== "enclosure") {
        setMode("pan");
        return;
      }
      if (lockedRegionIds.has(activeRegionId) && next !== "pan") return;
      setMode(next);
    },
    [category, lockedRegionIds, activeRegionId],
  );

  const handleSelectRegion = useCallback((regionId: string) => {
    setActiveRegionId(regionId);
    setRegions((prev) =>
      updateRegion(prev, regionId, (region) =>
        region.visible ? region : { ...region, visible: true },
      ),
    );
    setMode("pan");
  }, []);

  const handleToggleRegionInfo = useCallback(
    (regionId: string, kind: RegionInfoPanelKind) => {
      setRegionInfoPanel((prev) => {
        if (prev?.regionId === regionId && prev.kind === kind) {
          return null;
        }
        return { kind, regionId };
      });
      setActiveRegionId(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) =>
          region.visible ? region : { ...region, visible: true },
        ),
      );
    },
    [],
  );

  const handleCloseRegionInfo = useCallback(() => {
    setRegionInfoPanel(null);
  }, []);

  const handleAddRegion = useCallback(() => {
    setRegions((prev) => {
      const next = createFarmRegion(`Bölge ${prev.length + 1}`);
      setActiveRegionId(next.id);
      return [...prev, next];
    });
    setCategory("enclosure");
    setMode("draw");
  }, []);

  const handleRenameRegion = useCallback(
    (regionId: string, name: string) => {
      if (lockedRegionIds.has(regionId)) return;
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({ ...region, name })),
      );
    },
    [lockedRegionIds],
  );

  const handleToggleRegionVisible = useCallback((regionId: string) => {
    setRegions((prev) =>
      updateRegion(prev, regionId, (region) => ({
        ...region,
        visible: !region.visible,
      })),
    );
  }, []);

  const handleDeleteRegion = useCallback(
    (regionId: string) => {
      if (lockedRegionIds.has(regionId)) return;
      setRegionInfoPanel((panel) =>
        panel?.regionId === regionId ? null : panel,
      );
      setRegions((prev) => {
        if (prev.length <= 1) {
          const reset = createFarmRegion("Bölge 1");
          setActiveRegionId(reset.id);
          setMode("pan");
          setUndoStack([]);
          setRedoStack([]);
          return [reset];
        }
        const next = prev.filter((region) => region.id !== regionId);
        if (regionId === activeRegionId) {
          setActiveRegionId(next[0]!.id);
          setMode("pan");
        }
        return next;
      });
    },
    [activeRegionId, lockedRegionIds],
  );

  const guardGeometry = useCallback(
    (regionId: string) =>
      category === "enclosure" && !lockedRegionIds.has(regionId),
    [category, lockedRegionIds],
  );

  const handleDraftPointAdd = useCallback(
    (point: LatLng) => {
      if (!guardGeometry(activeRegionId)) return;
      pushUndo();
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => {
          const redrawing =
            Boolean(region.polygon) && region.draftPoints.length === 0;
          return {
            ...region,
            polygon: redrawing ? null : region.polygon,
            startPoint: redrawing ? null : region.startPoint,
            endPoint: redrawing ? null : region.endPoint,
            draftPoints: [...(redrawing ? [] : region.draftPoints), point],
            coverageEnabled: false,
            visible: true,
          };
        }),
      );
    },
    [activeRegionId, pushUndo, guardGeometry],
  );

  const handlePolygonComplete = useCallback(
    (points: LatLngPolygon) => {
      if (!guardGeometry(activeRegionId)) return;
      pushUndo();
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          polygon: points,
          draftPoints: [],
          startPoint: null,
          endPoint: null,
          coverageEnabled: false,
        })),
      );
      setMode("start");
    },
    [activeRegionId, pushUndo, guardGeometry],
  );

  const handleDraftPolygonComplete = useCallback(
    (regionId: string, points: LatLng[]) => {
      if (points.length < 3) return;
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          polygon: points,
          draftPoints: [],
          startPoint: null,
          endPoint: null,
          coverageEnabled: false,
        })),
      );
      setActiveRegionId(regionId);
      setMode("start");
    },
    [pushUndo, guardGeometry],
  );

  const handleStartPointSet = useCallback(
    (point: LatLng) => {
      if (!guardGeometry(activeRegionId)) return;
      pushUndo();
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          startPoint: point,
          coverageEnabled: false,
          visible: true,
        })),
      );
      setMode("pan");
    },
    [activeRegionId, pushUndo, guardGeometry],
  );

  const handleEndPointSet = useCallback(
    (point: LatLng) => {
      if (!guardGeometry(activeRegionId)) return;
      pushUndo();
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          endPoint: point,
          endHeadingDeg: snapToParallelAxis(
            region.endHeadingDeg,
            region.startHeadingDeg,
          ),
          coverageEnabled: false,
          visible: true,
        })),
      );
      setMode("pan");
    },
    [activeRegionId, pushUndo, guardGeometry],
  );

  const handleComputeRoute = useCallback(() => {
    if (!geometryEditable) return;
    if (!activeRegion.polygon || !activeRegion.startPoint) return;
    setRegions((prev) =>
      updateRegion(prev, activeRegionId, (region) => ({
        ...region,
        coverageEnabled: true,
        coverageNonce: region.coverageNonce + 1,
        visible: true,
      })),
    );
    setMode("pan");
  }, [
    activeRegion.polygon,
    activeRegion.startPoint,
    activeRegionId,
    geometryEditable,
  ]);

  const handleClearRoute = useCallback(() => {
    if (!geometryEditable) return;
    setRegions((prev) =>
      updateRegion(prev, activeRegionId, (region) => ({
        ...region,
        coverageEnabled: false,
      })),
    );
  }, [activeRegionId, geometryEditable]);

  const handleClearAll = useCallback(() => {
    if (runningOperation) return;
    const reset = createFarmRegion("Bölge 1");
    setRegions([reset]);
    setActiveRegionId(reset.id);
    setMode("pan");
    setUndoStack([]);
    setRedoStack([]);
    setRegionInfoPanel(null);
  }, [runningOperation]);

  const handleMachineWidthChange = useCallback(
    (meters: number) => {
      if (!geometryEditable) return;
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          machineWidthMeters: meters,
          coverageEnabled: false,
        })),
      );
    },
    [activeRegionId, geometryEditable],
  );

  const handleParcelLengthChange = useCallback(
    (meters: number) => {
      if (!geometryEditable) return;
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          parcelLengthMeters: meters,
          coverageEnabled: false,
        })),
      );
    },
    [activeRegionId, geometryEditable],
  );

  const handleMinPassChange = useCallback(
    (meters: number) => {
      if (!geometryEditable) return;
      setRegions((prev) =>
        updateRegion(prev, activeRegionId, (region) => ({
          ...region,
          minPassMeters: meters,
          coverageEnabled: false,
        })),
      );
    },
    [activeRegionId, geometryEditable],
  );

  const handleDraftVertexMove = useCallback(
    (regionId: string, index: number, point: LatLng) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => {
          const draftPoints = [...region.draftPoints];
          draftPoints[index] = point;
          return { ...region, draftPoints, coverageEnabled: false };
        }),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleDraftVertexDelete = useCallback(
    (regionId: string, index: number) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          draftPoints: region.draftPoints.filter((_, i) => i !== index),
          coverageEnabled: false,
        })),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handlePolygonVertexMove = useCallback(
    (regionId: string, index: number, point: LatLng) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => {
          if (!region.polygon) return region;
          const polygon = [...region.polygon];
          polygon[index] = point;
          return { ...region, polygon, coverageEnabled: false };
        }),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handlePolygonVertexDelete = useCallback(
    (regionId: string, index: number) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => {
          if (!region.polygon) return region;
          const polygon = region.polygon.filter((_, i) => i !== index);
          if (polygon.length < 3) {
            return {
              ...region,
              polygon: null,
              draftPoints: polygon,
              startPoint: null,
              endPoint: null,
              coverageEnabled: false,
            };
          }
          return { ...region, polygon, coverageEnabled: false };
        }),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleStartPointMove = useCallback(
    (regionId: string, point: LatLng) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          startPoint: point,
          coverageEnabled: false,
        })),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleStartPointDelete = useCallback(
    (regionId: string) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          startPoint: null,
          coverageEnabled: false,
        })),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleStartHeadingChange = useCallback(
    (regionId: string, headingDeg: number) => {
      if (!guardGeometry(regionId)) return;
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          startHeadingDeg: headingDeg,
          endHeadingDeg: snapToParallelAxis(region.endHeadingDeg, headingDeg),
          coverageEnabled: false,
        })),
      );
    },
    [guardGeometry],
  );

  const handleEndPointMove = useCallback(
    (regionId: string, point: LatLng) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          endPoint: point,
          coverageEnabled: false,
        })),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleEndPointDelete = useCallback(
    (regionId: string) => {
      if (!guardGeometry(regionId)) return;
      pushUndo(regionId);
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          endPoint: null,
          coverageEnabled: false,
        })),
      );
    },
    [pushUndo, guardGeometry],
  );

  const handleEndHeadingChange = useCallback(
    (regionId: string, headingDeg: number) => {
      if (!guardGeometry(regionId)) return;
      setRegions((prev) =>
        updateRegion(prev, regionId, (region) => ({
          ...region,
          endHeadingDeg: headingDeg,
          startHeadingDeg: snapToParallelAxis(
            region.startHeadingDeg,
            headingDeg,
          ),
          coverageEnabled: false,
        })),
      );
    },
    [guardGeometry],
  );

  const headingUndoArmed = useRef(true);

  useEffect(() => {
    const rearm = () => {
      headingUndoArmed.current = true;
    };
    window.addEventListener("mouseup", rearm);
    return () => window.removeEventListener("mouseup", rearm);
  }, []);

  const handleStartHeadingChangeWithUndo = useCallback(
    (regionId: string, headingDeg: number) => {
      if (headingUndoArmed.current) {
        pushUndo(regionId);
        headingUndoArmed.current = false;
      }
      handleStartHeadingChange(regionId, headingDeg);
    },
    [handleStartHeadingChange, pushUndo],
  );

  const handleEndHeadingChangeWithUndo = useCallback(
    (regionId: string, headingDeg: number) => {
      if (headingUndoArmed.current) {
        pushUndo(regionId);
        headingUndoArmed.current = false;
      }
      handleEndHeadingChange(regionId, headingDeg);
    },
    [handleEndHeadingChange, pushUndo],
  );

  const handleSelectOperationRegion = useCallback((regionId: string) => {
    setOperationSelectedRegionId(regionId);
    setActiveRegionId(regionId);
    setRegions((prev) =>
      updateRegion(prev, regionId, (region) =>
        region.visible ? region : { ...region, visible: true },
      ),
    );
  }, []);

  const handleStartOperation = useCallback(
    (regionId: string) => {
      if (runningOperation) return;
      const region = regionsRef.current.find((r) => r.id === regionId);
      const coverage = coverageRef.current[regionId];
      if (!region || !coverage || coverage.path.length < 2) return;

      const now = new Date().toISOString();
      const operation: Operation = {
        id: crypto.randomUUID(),
        regionId,
        regionName: region.name,
        status: "running",
        createdAt: now,
        startedAt: now,
        completedAt: null,
        pathSnapshot: coverage.path.slice(),
        pathLengthMeters: coverage.pathLengthMeters,
        machineWidthMeters: region.machineWidthMeters,
        plannedSpeedMps: OPERATION_DEFAULTS.plannedSpeedMps,
        fuelStartLiters: OPERATION_DEFAULTS.fuelStartLiters,
      };

      setOperations((prev) => [operation, ...prev]);
      setActiveRegionId(regionId);
      setOperationSelectedRegionId(regionId);
      setCategory("operation");
      setMode("pan");
    },
    [runningOperation],
  );

  const handleCancelOperation = useCallback(() => {
    if (!runningOperation) return;
    cancelSimulation();
    setOperations((prev) =>
      prev.map((op) =>
        op.id === runningOperation.id
          ? {
              ...op,
              status: "cancelled",
              completedAt: new Date().toISOString(),
              pathSnapshot: [],
            }
          : op,
      ),
    );
  }, [runningOperation, cancelSimulation]);

  const handleSelectFertilityMap = useCallback(
    (mapId: string) => {
      setSelectedFertilityMapId(mapId);
      const map = fertilityMaps.find((m) => m.id === mapId);
      if (!map) return;
      setActiveRegionId(map.regionId);
      const region = regionsRef.current.find((r) => r.id === map.regionId);
      if (region) {
        const focus =
          map.cells.length > 0
            ? map.cells.flatMap((c) => c.ring)
            : regionFocusPoints(region);
        if (focus.length > 0) setFitBoundsTarget(focus);
      }
      setFertilityMaps((prev) =>
        prev.map((item) =>
          item.id === mapId ? { ...item, visible: true } : item,
        ),
      );
    },
    [fertilityMaps],
  );

  const handleToggleFertilityVisible = useCallback((mapId: string) => {
    setFertilityMaps((prev) =>
      prev.map((item) =>
        item.id === mapId ? { ...item, visible: !item.visible } : item,
      ),
    );
  }, []);

  const handleDeleteFertilityMap = useCallback((mapId: string) => {
    setFertilityMaps((prev) => prev.filter((item) => item.id !== mapId));
    setSelectedFertilityMapId((prev) => (prev === mapId ? null : prev));
  }, []);

  return (
    <AppShell
      sidebar={
        <SidebarControls
          category={category}
          onCategoryChange={handleCategoryChange}
          regions={regions}
          activeRegionId={activeRegionId}
          coverageByRegion={coverageByRegion}
          regionInfoPanel={regionInfoPanel}
          lockedRegionIds={lockedRegionIds}
          onSelectRegion={handleSelectRegion}
          onAddRegion={handleAddRegion}
          onRenameRegion={handleRenameRegion}
          onDeleteRegion={handleDeleteRegion}
          onToggleRegionVisible={handleToggleRegionVisible}
          onToggleRegionInfo={handleToggleRegionInfo}
          operableRegions={operableRegions}
          operationSelectedRegionId={operationSelectedRegionId}
          runningOperation={runningOperation}
          latestOperationByRegion={latestOperationByRegion}
          telemetry={telemetry}
          speedMultiplier={speedMultiplier}
          anyOperationRunning={Boolean(runningOperation)}
          onSelectOperationRegion={handleSelectOperationRegion}
          onStartOperation={handleStartOperation}
          onCancelOperation={handleCancelOperation}
          onSpeedMultiplierChange={setSpeedMultiplier}
          fertilityMaps={fertilityMaps}
          selectedFertilityMapId={selectedFertilityMapId}
          onSelectFertilityMap={handleSelectFertilityMap}
          onToggleFertilityVisible={handleToggleFertilityVisible}
          onDeleteFertilityMap={handleDeleteFertilityMap}
          fertilityBanner={fertilityBanner}
        />
      }
    >
      <MapCanvasDynamic
        mode={mode}
        category={category}
        regions={regions}
        activeRegionId={activeRegionId}
        coverageByRegion={coverageByRegion}
        regionInfoPanel={regionInfoPanel}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        geometryEditable={geometryEditable}
        runningOperation={runningOperation}
        operationTelemetry={telemetry}
        fertilityMaps={fertilityMaps}
        onModeChange={handleModeChange}
        onDraftPointAdd={handleDraftPointAdd}
        onPolygonComplete={handlePolygonComplete}
        onStartPointSet={handleStartPointSet}
        onEndPointSet={handleEndPointSet}
        onDraftVertexMove={handleDraftVertexMove}
        onDraftVertexDelete={handleDraftVertexDelete}
        onDraftPolygonComplete={handleDraftPolygonComplete}
        onPolygonVertexMove={handlePolygonVertexMove}
        onPolygonVertexDelete={handlePolygonVertexDelete}
        onStartPointMove={handleStartPointMove}
        onStartPointDelete={handleStartPointDelete}
        onStartHeadingChange={handleStartHeadingChangeWithUndo}
        onEndPointMove={handleEndPointMove}
        onEndPointDelete={handleEndPointDelete}
        onEndHeadingChange={handleEndHeadingChangeWithUndo}
        onMachineWidthChange={handleMachineWidthChange}
        onParcelLengthChange={handleParcelLengthChange}
        onMinPassChange={handleMinPassChange}
        onComputeRoute={handleComputeRoute}
        onClearRoute={handleClearRoute}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onCloseRegionInfo={handleCloseRegionInfo}
        onClearAll={handleClearAll}
        fitBoundsTarget={fitBoundsTarget}
        onFitBoundsDone={handleFitBoundsDone}
      />
    </AppShell>
  );
}
