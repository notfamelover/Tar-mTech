import type { Parcel } from "@/features/coverage/types";
import type { FertilitySample } from "@/features/operation/types";
import { haversineMeters } from "@/shared/lib/geoMeasure";
import type { LatLng } from "@/shared/types/geo";
import type { FertilityCell, FertilityMap } from "../types";

/** Deterministic 0–1 hash from string. */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function hash2(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

type SoilAnomaly = {
  lat: number;
  lng: number;
  /** Major-axis radius in meters. */
  radiusM: number;
  /** 0.45–1 → ellipse squish. */
  aspect: number;
  /** Rotation radians. */
  angle: number;
  /** Signed fertility delta (−45…+45). */
  strength: number;
  /** Falloff sharpness (1 soft … 3 harder rim). */
  power: number;
};

type SoilField = {
  base: number;
  anomalies: SoilAnomaly[];
  /** Meters per degree (approx at field latitude). */
  mPerDegLat: number;
  mPerDegLng: number;
};

function metersPerDegree(lat: number): { mPerDegLat: number; mPerDegLng: number } {
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * Math.cos((lat * Math.PI) / 180);
  return { mPerDegLat, mPerDegLng: Math.max(mPerDegLng, 1e-6) };
}

function bboxOfParcels(parcels: Parcel[]): {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
} | null {
  if (parcels.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const parcel of parcels) {
    const { lat, lng } = parcel.center;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return { minLat, maxLat, minLng, maxLng };
}

/**
 * Build a patchy soil-fertility field: scattered elliptical hot/cold zones,
 * clustered blobs, and fine speckles — not a smooth sine gradient.
 */
function buildSoilField(parcels: Parcel[], seed: string): SoilField {
  const bbox = bboxOfParcels(parcels);
  const midLat = bbox ? (bbox.minLat + bbox.maxLat) / 2 : 0;
  const { mPerDegLat, mPerDegLng } = metersPerDegree(midLat);

  const base = 42 + hashString(`${seed}:base`) * 22; // ~42–64

  if (!bbox) {
    return { base, anomalies: [], mPerDegLat, mPerDegLng };
  }

  const widthM = Math.max(20, (bbox.maxLng - bbox.minLng) * mPerDegLng);
  const heightM = Math.max(20, (bbox.maxLat - bbox.minLat) * mPerDegLat);
  const fieldSpan = Math.max(widthM, heightM);

  // Patch count scales with field size; always a mix of rich & poor spots.
  const patchCount = Math.min(
    22,
    Math.max(7, Math.round(6 + fieldSpan / 45)),
  );

  const anomalies: SoilAnomaly[] = [];

  for (let i = 0; i < patchCount; i += 1) {
    const u = hashString(`${seed}:patch:${i}`);
    const v = hashString(`${seed}:patchY:${i}`);
    const w = hashString(`${seed}:patchW:${i}`);
    const s = hashString(`${seed}:patchS:${i}`);
    const a = hashString(`${seed}:patchA:${i}`);
    const p = hashString(`${seed}:patchP:${i}`);

    // Prefer interior placement with slight edge bias for realism.
    const jitterU = 0.08 + u * 0.84;
    const jitterV = 0.08 + v * 0.84;
    const lat = bbox.minLat + (bbox.maxLat - bbox.minLat) * jitterV;
    const lng = bbox.minLng + (bbox.maxLng - bbox.minLng) * jitterU;

    // Radii: mostly mid-size blobs, occasional large / tiny speckles.
    const sizeRoll = w;
    let radiusM: number;
    if (sizeRoll < 0.18) {
      radiusM = fieldSpan * (0.04 + u * 0.05); // small speckles
    } else if (sizeRoll > 0.82) {
      radiusM = fieldSpan * (0.18 + v * 0.16); // larger zones
    } else {
      radiusM = fieldSpan * (0.08 + w * 0.12);
    }
    radiusM = Math.min(Math.max(radiusM, 8), fieldSpan * 0.45);

    // ~55% poor / depleted, ~45% rich — soil maps often show stress patches.
    const isPoor = s < 0.55;
    const magnitude = 18 + a * 28; // 18–46
    const strength = isPoor ? -magnitude : magnitude * 0.9;

    anomalies.push({
      lat,
      lng,
      radiusM,
      aspect: 0.5 + hashString(`${seed}:asp:${i}`) * 0.5,
      angle: hashString(`${seed}:ang:${i}`) * Math.PI * 2,
      strength,
      power: 1.2 + p * 1.8,
    });
  }

  // Extra twin centers near some patches → irregular / merged blob shapes.
  const twinCount = Math.min(6, Math.floor(patchCount / 3));
  for (let i = 0; i < twinCount; i += 1) {
    const parent = anomalies[i]!;
    const t = hashString(`${seed}:twin:${i}`);
    const offsetM = parent.radiusM * (0.35 + t * 0.55);
    const bearing = hashString(`${seed}:twinB:${i}`) * Math.PI * 2;
    const dLat = (Math.cos(bearing) * offsetM) / mPerDegLat;
    const dLng = (Math.sin(bearing) * offsetM) / mPerDegLng;
    anomalies.push({
      ...parent,
      lat: parent.lat + dLat,
      lng: parent.lng + dLng,
      radiusM: parent.radiusM * (0.55 + t * 0.35),
      strength: parent.strength * (0.65 + t * 0.3),
      angle: parent.angle + 0.4,
      aspect: Math.min(1, parent.aspect + 0.15),
    });
  }

  return { base, anomalies, mPerDegLat, mPerDegLng };
}

function anomalyInfluence(
  position: LatLng,
  anomaly: SoilAnomaly,
  mPerDegLat: number,
  mPerDegLng: number,
): number {
  const dx = (position.lng - anomaly.lng) * mPerDegLng;
  const dy = (position.lat - anomaly.lat) * mPerDegLat;
  const cos = Math.cos(anomaly.angle);
  const sin = Math.sin(anomaly.angle);
  // Rotate into ellipse frame.
  const xr = dx * cos + dy * sin;
  const yr = -dx * sin + dy * cos;
  const nx = xr / anomaly.radiusM;
  const ny = yr / (anomaly.radiusM * anomaly.aspect);
  const d = Math.sqrt(nx * nx + ny * ny);
  if (d >= 1) return 0;
  // Soft blob: high in core, fades to rim (not a hard circle).
  const t = 1 - d;
  return anomaly.strength * t ** anomaly.power;
}

/** Evaluate soil fertility index 0–100 at a geographic point. */
export function fertilityAt(
  position: LatLng,
  seed: string,
  field?: SoilField,
): number {
  const soil =
    field ??
    ({
      base: 50,
      anomalies: [],
      ...metersPerDegree(position.lat),
    } satisfies SoilField);

  let value = soil.base;

  for (const anomaly of soil.anomalies) {
    value += anomalyInfluence(
      position,
      anomaly,
      soil.mPerDegLat,
      soil.mPerDegLng,
    );
  }

  // Fine-scale scatter (sampling / micro-variation) — breaks smooth rings.
  const speck =
    (hash2(position.lat * 1e5, position.lng * 1e5 + hashString(seed) * 99) -
      0.5) *
    14;
  const speck2 =
    (hash2(position.lat * 4e4 + 3.1, position.lng * 4e4 + hashString(`${seed}:2`)) -
      0.5) *
    7;
  value += speck + speck2;

  return Math.min(98, Math.max(8, value));
}

export function createFertilitySample(
  position: LatLng,
  distanceAlongMeters: number,
  seed: string,
): FertilitySample {
  return {
    position: { ...position },
    value: fertilityAt(position, seed),
    distanceAlongMeters,
  };
}

function average(values: number[]): number {
  if (values.length === 0) return 55;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Aggregate samples onto parcel grid; otherwise evaluate patchy soil field. */
export function buildFertilityMap(params: {
  operationId: string;
  regionId: string;
  regionName: string;
  parcels: Parcel[];
  samples: FertilitySample[];
  seed: string;
}): FertilityMap {
  const { operationId, regionId, regionName, parcels, samples, seed } = params;
  const field = buildSoilField(parcels, seed);

  const cells: FertilityCell[] = parcels.map((parcel) => {
    const nearby = samples.filter(
      (sample) => haversineMeters(sample.position, parcel.center) <= 40,
    );
    let value =
      nearby.length > 0
        ? average(nearby.map((s) => s.value))
        : fertilityAt(parcel.center, seed, field);

    // Light per-parcel jitter so grid doesn't look airbrushed.
    const jitter =
      (hashString(`${seed}:cell:${parcel.id}`) - 0.5) * 5;
    value = Math.min(98, Math.max(8, value + jitter));

    return {
      parcelId: parcel.id,
      ring: parcel.ring.map((p) => ({ ...p })),
      center: { ...parcel.center },
      value: Math.round(value * 10) / 10,
    };
  });

  const values = cells.map((c) => c.value);
  // Fixed-ish legend so colors reflect absolute fertility, not stretched gradient.
  const dataMin = values.length > 0 ? Math.min(...values) : 20;
  const dataMax = values.length > 0 ? Math.max(...values) : 90;
  const min = Math.min(20, Math.floor(dataMin));
  const max = Math.max(90, Math.ceil(dataMax));

  return {
    id: crypto.randomUUID(),
    operationId,
    regionId,
    regionName,
    createdAt: new Date().toISOString(),
    visible: true,
    cells,
    legend: { min, max },
  };
}

/** Map fertility 0–100 to red→yellow→green (absolute-ish via legend). */
export function fertilityColor(value: number, min: number, max: number): string {
  const span = Math.max(max - min, 1);
  const t = Math.min(1, Math.max(0, (value - min) / span));
  if (t < 0.5) {
    const u = t * 2;
    const r = Math.round(220 + (234 - 220) * u);
    const g = Math.round(38 + (179 - 38) * u);
    const b = Math.round(38 + (8 - 38) * u);
    return `rgb(${r},${g},${b})`;
  }
  const u = (t - 0.5) * 2;
  const r = Math.round(234 + (22 - 234) * u);
  const g = Math.round(179 + (163 - 179) * u);
  const b = Math.round(8 + (74 - 8) * u);
  return `rgb(${r},${g},${b})`;
}
