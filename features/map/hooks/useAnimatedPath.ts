"use client";

import { useEffect, useMemo, useState } from "react";
import type { LatLng } from "@/shared/types/geo";

const POINTS_PER_FRAME = 4;

type UseAnimatedPathResult = {
  animatedPath: LatLng[];
  head: LatLng | null;
  isComplete: boolean;
};

/**
 * Reveals a path segment-by-segment via rAF (no custom CSS).
 * Resets only when pathKey or animate changes — not on path reference churn.
 */
export function useAnimatedPath(
  path: LatLng[],
  animate: boolean,
  replayKey = 0,
): UseAnimatedPathResult {
  const pathKey = useMemo(
    () =>
      path.length === 0
        ? ""
        : `${path.length}:${path[0]?.lat},${path[0]?.lng}:${path[path.length - 1]?.lat},${path[path.length - 1]?.lng}:${path[Math.floor(path.length / 2)]?.lat}`,
    [path],
  );

  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (path.length < 2) {
      setVisibleCount(0);
      return;
    }

    if (!animate) {
      setVisibleCount(path.length);
      return;
    }

    let count = 1;
    setVisibleCount(1);
    let frameId = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      count = Math.min(path.length, count + POINTS_PER_FRAME);
      setVisibleCount(count);
      if (count < path.length) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
    };
    // path.length is encoded in pathKey; omit `path` to avoid restart on new refs
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: pathKey/replayKey gate resets
  }, [pathKey, animate, replayKey]);

  const count = Math.min(visibleCount, path.length);
  const animatedPath = count >= 2 ? path.slice(0, count) : [];
  const head = count >= 1 ? (path[count - 1] ?? null) : null;
  const isComplete = path.length >= 2 && count >= path.length;

  return { animatedPath, head, isComplete };
}
