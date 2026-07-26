"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OPERATION_DEFAULTS } from "../constants";
import { MachineBridge } from "../lib/machineBridge";
import {
  buildPathCumDistances,
  pointAlongPath,
} from "../lib/pathProgress";
import type {
  Operation,
  OperationTelemetry,
  SimulationSpeedMultiplier,
} from "../types";

const EMPTY_TELEMETRY: OperationTelemetry = {
  position: null,
  headingDeg: 0,
  speedMps: 0,
  progressPct: 0,
  distanceTraveledMeters: 0,
  remainingMeters: 0,
  etaSeconds: 0,
  temperatureC: OPERATION_DEFAULTS.baseTemperatureC,
  fuelLiters: OPERATION_DEFAULTS.fuelStartLiters,
  sampleCount: 0,
  elapsedSeconds: 0,
};

const UI_FLUSH_MS = 1000 / OPERATION_DEFAULTS.uiFlushHz;

type UseOperationSimulationArgs = {
  operation: Operation | null;
  speedMultiplier: SimulationSpeedMultiplier;
  onComplete: (payload: { operationId: string }) => void;
};

/**
 * Distance-based path follower.
 *
 * Critical for RAM: React state is flushed ~10 Hz with only a small telemetry
 * object (position + scalars). We do NOT rebuild growing polylines or sample
 * buffers every frame — that was melting memory at 60fps.
 */
export function useOperationSimulation({
  operation,
  speedMultiplier,
  onComplete,
}: UseOperationSimulationArgs) {
  const [telemetry, setTelemetry] = useState<OperationTelemetry>(EMPTY_TELEMETRY);

  const distanceRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);
  const lastFlushRef = useRef(0);
  const completedRef = useRef(false);
  const pathRef = useRef(operation?.pathSnapshot ?? []);
  const cumRef = useRef<number[]>([]);
  const totalRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;
  const operationRef = useRef(operation);
  operationRef.current = operation;

  const isRunning = operation?.status === "running";
  const operationId = operation?.status === "running" ? operation.id : null;

  useEffect(() => {
    if (!operationId || !operation || operation.status !== "running") {
      setTelemetry(EMPTY_TELEMETRY);
      distanceRef.current = 0;
      lastTsRef.current = null;
      lastFlushRef.current = 0;
      completedRef.current = false;
      pathRef.current = [];
      cumRef.current = [];
      totalRef.current = 0;
      return;
    }

    // Hold path in a ref for the RAF loop — do not copy into React state.
    pathRef.current = operation.pathSnapshot;
    cumRef.current = buildPathCumDistances(operation.pathSnapshot);
    totalRef.current = cumRef.current[cumRef.current.length - 1] ?? 0;
    distanceRef.current = 0;
    lastTsRef.current = null;
    lastFlushRef.current = 0;
    completedRef.current = false;
    MachineBridge.start(operation.id);

    const start = operation.pathSnapshot[0];
    setTelemetry({
      ...EMPTY_TELEMETRY,
      position: start ? { lat: start.lat, lng: start.lng } : null,
      remainingMeters: operation.pathLengthMeters,
      fuelLiters: operation.fuelStartLiters,
      speedMps: operation.plannedSpeedMps * speedRef.current,
    });
  }, [operationId]);

  useEffect(() => {
    if (!isRunning || !operationId) return;

    let raf = 0;
    let alive = true;

    const flushUi = (force: boolean) => {
      const op = operationRef.current;
      if (!op) return;
      const now =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      if (!force && now - lastFlushRef.current < UI_FLUSH_MS) return;
      lastFlushRef.current = now;

      const path = pathRef.current;
      const cum = cumRef.current;
      const distance = distanceRef.current;
      const speed = op.plannedSpeedMps * speedRef.current;
      const progress = pointAlongPath(path, cum, distance);

      setTelemetry({
        position: progress.position,
        headingDeg: progress.headingDeg,
        speedMps: speed,
        progressPct: progress.progressPct,
        distanceTraveledMeters: progress.distanceAlongMeters,
        remainingMeters: progress.remainingMeters,
        etaSeconds:
          progress.remainingMeters > 0 && speed > 0
            ? progress.remainingMeters / speed
            : 0,
        temperatureC:
          OPERATION_DEFAULTS.baseTemperatureC +
          Math.sin(distance / 25) * 3 +
          (speedRef.current - 1) * 0.05,
        fuelLiters: Math.max(
          0,
          op.fuelStartLiters -
            distance * OPERATION_DEFAULTS.fuelBurnLitersPerMeter,
        ),
        sampleCount: 0,
        elapsedSeconds:
          op.plannedSpeedMps > 0 ? distance / op.plannedSpeedMps : 0,
      });
    };

    const tick = (ts: number) => {
      if (!alive || completedRef.current) return;

      const op = operationRef.current;
      if (!op || op.status !== "running") return;

      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
        raf = requestAnimationFrame(tick);
        return;
      }

      // Cap dt so a background-tab resume cannot jump the whole route at once.
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;

      const total = totalRef.current;
      const speed = op.plannedSpeedMps * speedRef.current;
      distanceRef.current = Math.min(total, distanceRef.current + speed * dt);

      const done = distanceRef.current >= total - 1e-6;
      flushUi(done);

      if (done) {
        completedRef.current = true;
        MachineBridge.complete(op.id);
        onCompleteRef.current({ operationId: op.id });
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [isRunning, operationId]);

  const cancel = useCallback(() => {
    const op = operationRef.current;
    if (!op) return;
    MachineBridge.stop(op.id);
    completedRef.current = true;
  }, []);

  return { telemetry, cancel };
}
