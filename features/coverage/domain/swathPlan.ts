import type { LatLng, LatLngPolygon } from "@/shared/types/geo";
import { haversineMeters, pathLengthMeters } from "@/shared/lib/geoMeasure";
import { defaultMinPassMeters } from "../constants";
import type { Parcel } from "../types";
import {
  clipSwathSegment,
  polygonToLocal,
  type SwathSegment,
} from "./clipSwath";
import {
  createLocalFrame,
  fromLocal,
  polygonCentroid,
  toLocal,
  type LocalFrame,
  type LocalXY,
} from "./localFrame";
import {
  angularDistanceDeg,
  travelHeadingForDirection,
} from "./parallelHeading";

export type SwathPlanOptions = {
  start: LatLng;
  end?: LatLng | null;
  scanHeadingDeg: number;
  endHeadingDeg: number;
  minPassMeters?: number;
  /** Along-track step size (parcel length) — used as clip fallback. */
  lengthMeters: number;
  machineWidthMeters?: number;
  /** Field boundary used to clip swath centerlines edge-to-edge. */
  polygon?: LatLngPolygon | null;
};

export type SwathPlanResult = {
  path: LatLng[];
  pathLengthMeters: number;
  scanHeadingDeg: number;
};

type SwathRun = {
  row: number;
  parcels: Parcel[];
  lengthMeters: number;
  isShort: boolean;
  /** Along-track low end (local y min). */
  entry: LatLng;
  /** Along-track high end (local y max). */
  exit: LatLng;
};

type OrderedPass = {
  run: SwathRun;
  forward: boolean;
};

function fallbackSegment(
  parcels: Parcel[],
  frame: LocalFrame,
  lengthMeters: number,
): SwathSegment {
  const first = parcels[0]!;
  const last = parcels[parcels.length - 1]!;
  const a = toLocal(first.center, frame);
  const b = toLocal(last.center, frame);
  const swathX = (a.x + b.x) / 2;
  const yMin = Math.min(a.y, b.y) - lengthMeters / 2;
  const yMax = Math.max(a.y, b.y) + lengthMeters / 2;
  const entry = fromLocal({ x: swathX, y: yMin }, frame);
  const exit = fromLocal({ x: swathX, y: yMax }, frame);
  return {
    entry,
    exit,
    lengthMeters: Math.max(lengthMeters, yMax - yMin),
  };
}

function segmentForParcels(
  parcels: Parcel[],
  frame: LocalFrame,
  localRing: LocalXY[] | null,
  lengthMeters: number,
): SwathSegment {
  if (parcels.length === 0) {
    return {
      entry: { lat: 0, lng: 0 },
      exit: { lat: 0, lng: 0 },
      lengthMeters: 0,
    };
  }

  const locals = parcels.map((p) => toLocal(p.center, frame));
  const swathX =
    locals.reduce((sum, p) => sum + p.x, 0) / Math.max(1, locals.length);
  const ys = locals.map((p) => p.y);
  const yHintMin = Math.min(...ys) - lengthMeters / 2;
  const yHintMax = Math.max(...ys) + lengthMeters / 2;

  if (localRing && localRing.length >= 3) {
    const clipped = clipSwathSegment(
      localRing,
      frame,
      swathX,
      yHintMin,
      yHintMax,
      lengthMeters,
    );
    if (clipped) return clipped;
  }

  return fallbackSegment(parcels, frame, lengthMeters);
}

function buildRuns(
  parcels: Parcel[],
  lengthMeters: number,
  minPassMeters: number,
  frame: LocalFrame,
  localRing: LocalXY[] | null,
): SwathRun[] {
  const byRow = new Map<number, Parcel[]>();
  for (const parcel of parcels) {
    const list = byRow.get(parcel.row) ?? [];
    list.push(parcel);
    byRow.set(parcel.row, list);
  }

  const runs: SwathRun[] = [];
  for (const row of [...byRow.keys()].sort((a, b) => a - b)) {
    const sorted = [...(byRow.get(row) ?? [])].sort((a, b) => a.col - b.col);
    let current: Parcel[] = [];

    const flush = () => {
      if (current.length === 0) return;
      const segment = segmentForParcels(
        current,
        frame,
        localRing,
        lengthMeters,
      );
      runs.push({
        row,
        parcels: current,
        lengthMeters: segment.lengthMeters,
        isShort: segment.lengthMeters < minPassMeters,
        entry: segment.entry,
        exit: segment.exit,
      });
      current = [];
    };

    for (const parcel of sorted) {
      const prev = current[current.length - 1];
      if (prev && parcel.col > prev.col + 1) flush();
      current.push(parcel);
    }
    flush();
  }
  return runs;
}

function mergeShortRuns(
  runs: SwathRun[],
  minPassMeters: number,
  frame: LocalFrame,
  localRing: LocalXY[] | null,
  lengthMeters: number,
): SwathRun[] {
  const byRow = new Map<number, SwathRun[]>();
  for (const run of runs) {
    const list = byRow.get(run.row) ?? [];
    list.push(run);
    byRow.set(run.row, list);
  }

  const merged: SwathRun[] = [];
  for (const row of [...byRow.keys()].sort((a, b) => a - b)) {
    const rowRuns = byRow.get(row) ?? [];
    let i = 0;
    while (i < rowRuns.length) {
      let acc = rowRuns[i]!;
      i += 1;
      while (i < rowRuns.length) {
        const next = rowRuns[i]!;
        const gap =
          next.parcels[0]!.col - acc.parcels[acc.parcels.length - 1]!.col - 1;
        if (
          gap <= 2 &&
          (acc.isShort || next.isShort || acc.lengthMeters < minPassMeters * 1.5)
        ) {
          const parcels = [...acc.parcels, ...next.parcels];
          const segment = segmentForParcels(
            parcels,
            frame,
            localRing,
            lengthMeters,
          );
          acc = {
            row,
            parcels,
            lengthMeters: segment.lengthMeters,
            isShort: segment.lengthMeters < minPassMeters,
            entry: segment.entry,
            exit: segment.exit,
          };
          i += 1;
        } else {
          break;
        }
      }
      merged.push(acc);
    }
  }
  return merged;
}

function endpoints(
  run: SwathRun,
  forward: boolean,
): { start: LatLng; end: LatLng } {
  if (forward) return { start: run.entry, end: run.exit };
  return { start: run.exit, end: run.entry };
}

function passPath(run: SwathRun, forward: boolean): LatLng[] {
  const { start, end } = endpoints(run, forward);
  return [start, end];
}

/**
 * Continuous boustrophedon over rows. Short remnants on adjacent rows are
 * inserted as soon as the machine finishes a nearby pass (not left for the end).
 */
function orderRuns(
  runs: SwathRun[],
  ascendingRows: boolean,
  firstForward: boolean,
): OrderedPass[] {
  if (runs.length === 0) return [];

  const primary = runs.filter((r) => !r.isShort);
  const remnants = runs.filter((r) => r.isShort);
  const main = primary.length > 0 ? primary : runs;
  const leftover = primary.length > 0 ? [...remnants] : [];

  const byRow = new Map<number, SwathRun[]>();
  for (const run of main) {
    const list = byRow.get(run.row) ?? [];
    list.push(run);
    byRow.set(run.row, list);
  }

  let rows = [...byRow.keys()].sort((a, b) => a - b);
  if (!ascendingRows) rows = rows.reverse();

  const ordered: OrderedPass[] = [];
  const visitedRemnant = new Set<SwathRun>();
  let forward = firstForward;

  const insertNearbyRemnants = (currentRow: number, at: LatLng) => {
    const candidates = leftover
      .filter((r) => !visitedRemnant.has(r))
      .map((r) => {
        const d = Math.min(
          haversineMeters(at, r.entry),
          haversineMeters(at, r.exit),
        );
        return { run: r, d, rowDist: Math.abs(r.row - currentRow) };
      })
      .filter((c) => c.rowDist <= 1)
      .sort((a, b) => a.d - b.d || a.rowDist - b.rowDist);

    for (const c of candidates) {
      const fwd =
        haversineMeters(at, c.run.entry) <= haversineMeters(at, c.run.exit);
      ordered.push({ run: c.run, forward: fwd });
      visitedRemnant.add(c.run);
    }
  };

  for (const row of rows) {
    const rowRuns = [...(byRow.get(row) ?? [])].sort((a, b) => {
      const a0 = a.parcels[0]!.col;
      const b0 = b.parcels[0]!.col;
      return forward ? a0 - b0 : b0 - a0;
    });

    for (const run of rowRuns) {
      ordered.push({ run, forward });
      const { end } = endpoints(run, forward);
      insertNearbyRemnants(row, end);
      forward = !forward;
    }
  }

  let lastPt =
    ordered.length > 0
      ? endpoints(
          ordered[ordered.length - 1]!.run,
          ordered[ordered.length - 1]!.forward,
        ).end
      : null;

  const remaining = leftover.filter((r) => !visitedRemnant.has(r));
  while (remaining.length > 0 && lastPt) {
    let bestIdx = 0;
    let best = Number.POSITIVE_INFINITY;
    remaining.forEach((run, idx) => {
      const d = Math.min(
        haversineMeters(lastPt!, run.entry),
        haversineMeters(lastPt!, run.exit),
      );
      if (d < best) {
        best = d;
        bestIdx = idx;
      }
    });
    const run = remaining.splice(bestIdx, 1)[0]!;
    const fwd =
      haversineMeters(lastPt, run.entry) <= haversineMeters(lastPt, run.exit);
    ordered.push({ run, forward: fwd });
    visitedRemnant.add(run);
    lastPt = endpoints(run, fwd).end;
  }

  return ordered;
}

function buildPathFromPasses(
  passes: OrderedPass[],
  start: LatLng,
  end: LatLng | null,
): LatLng[] {
  if (passes.length === 0) {
    return end ? [start, end] : [start, start];
  }

  const path: LatLng[] = [start];

  for (const pass of passes) {
    path.push(...passPath(pass.run, pass.forward));
  }

  if (end) path.push(end);
  return path;
}

function entryCost(
  passes: OrderedPass[],
  start: LatLng,
  scanHeadingDeg: number,
  preferredEntryHeading: number,
): number {
  if (passes.length === 0) return 0;
  const first = passes[0]!;
  const { start: entry } = endpoints(first.run, first.forward);
  const travel = travelHeadingForDirection(scanHeadingDeg, first.forward);
  return (
    haversineMeters(start, entry) +
    angularDistanceDeg(travel, preferredEntryHeading) * 2
  );
}

function exitCost(
  passes: OrderedPass[],
  end: LatLng | null,
  scanHeadingDeg: number,
  preferredExitHeading: number,
): number {
  if (passes.length === 0) return 0;
  const last = passes[passes.length - 1]!;
  const { end: exit } = endpoints(last.run, last.forward);
  const travel = travelHeadingForDirection(scanHeadingDeg, last.forward);
  return (
    (end ? haversineMeters(exit, end) : 0) +
    angularDistanceDeg(travel, preferredExitHeading) * 2
  );
}

/**
 * Plan an open coverage path: heading-aligned swaths clipped edge-to-edge,
 * min-pass merge, and remnant-aware ordering (straight connectors between passes).
 */
export function planSwaths(
  parcels: Parcel[],
  options: SwathPlanOptions,
): SwathPlanResult {
  const {
    start,
    end = null,
    scanHeadingDeg,
    endHeadingDeg,
    lengthMeters,
    machineWidthMeters = 4,
    polygon = null,
  } = options;

  const minPassMeters =
    options.minPassMeters ?? defaultMinPassMeters(machineWidthMeters);

  if (parcels.length === 0) {
    const path = end ? [start, end] : [start, start];
    return {
      path,
      pathLengthMeters: pathLengthMeters(path),
      scanHeadingDeg,
    };
  }

  const origin =
    polygon && polygon.length >= 3
      ? polygonCentroid(polygon)
      : polygonCentroid(parcels.map((p) => p.center));
  const frame = createLocalFrame(origin, scanHeadingDeg);
  const localRing =
    polygon && polygon.length >= 3 ? polygonToLocal(polygon, frame) : null;

  const runs = mergeShortRuns(
    buildRuns(parcels, lengthMeters, minPassMeters, frame, localRing),
    minPassMeters,
    frame,
    localRing,
    lengthMeters,
  );

  let best: SwathPlanResult | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const ascending of [true, false]) {
    for (const firstForward of [true, false]) {
      const passes = orderRuns(runs, ascending, firstForward);
      const path = buildPathFromPasses(passes, start, end);
      const length = pathLengthMeters(path);
      const score =
        length +
        entryCost(passes, start, scanHeadingDeg, scanHeadingDeg) +
        exitCost(passes, end, scanHeadingDeg, endHeadingDeg);

      if (score < bestScore) {
        bestScore = score;
        best = { path, pathLengthMeters: length, scanHeadingDeg };
      }
    }
  }

  return (
    best ?? {
      path: end ? [start, end] : [start, start],
      pathLengthMeters: 0,
      scanHeadingDeg,
    }
  );
}
