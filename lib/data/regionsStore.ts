import { promises as fs } from "fs";
import path from "path";
import type { FarmRegion } from "@/features/dashboard/types/region";
import type { LatLng } from "@/shared/types/geo";

export type RegionsDocument = {
  version: 1;
  regions: FarmRegion[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const REGIONS_PATH = path.join(DATA_DIR, "regions.json");
const REGIONS_TMP_PATH = path.join(DATA_DIR, "regions.json.tmp");

const EMPTY_DOCUMENT: RegionsDocument = { version: 1, regions: [] };

function isLatLng(value: unknown): value is LatLng {
  if (typeof value !== "object" || value === null) return false;
  const point = value as Record<string, unknown>;
  return typeof point.lat === "number" && typeof point.lng === "number";
}

function isLatLngArray(value: unknown): value is LatLng[] {
  return Array.isArray(value) && value.every(isLatLng);
}

function normalizeRegion(raw: unknown): FarmRegion | null {
  if (typeof raw !== "object" || raw === null) return null;
  const region = raw as Record<string, unknown>;

  if (typeof region.id !== "string" || typeof region.name !== "string") {
    return null;
  }

  const polygon =
    region.polygon === null
      ? null
      : isLatLngArray(region.polygon)
        ? region.polygon
        : null;
  const draftPoints = isLatLngArray(region.draftPoints)
    ? region.draftPoints
    : [];
  const startPoint =
    region.startPoint === null
      ? null
      : isLatLng(region.startPoint)
        ? region.startPoint
        : null;
  const endPoint =
    region.endPoint === null
      ? null
      : isLatLng(region.endPoint)
        ? region.endPoint
        : null;

  return {
    id: region.id,
    name: region.name,
    polygon,
    draftPoints,
    startPoint,
    startHeadingDeg:
      typeof region.startHeadingDeg === "number" ? region.startHeadingDeg : 0,
    endPoint,
    endHeadingDeg:
      typeof region.endHeadingDeg === "number" ? region.endHeadingDeg : 0,
    machineWidthMeters:
      typeof region.machineWidthMeters === "number"
        ? region.machineWidthMeters
        : 3,
    parcelLengthMeters:
      typeof region.parcelLengthMeters === "number"
        ? region.parcelLengthMeters
        : 50,
    minPassMeters:
      typeof region.minPassMeters === "number" ? region.minPassMeters : 6,
    coverageEnabled: Boolean(region.coverageEnabled),
    coverageNonce: 0,
    visible: region.visible !== false,
  };
}

export function parseRegionsDocument(raw: unknown): RegionsDocument {
  if (typeof raw !== "object" || raw === null) return EMPTY_DOCUMENT;
  const doc = raw as Record<string, unknown>;
  if (!Array.isArray(doc.regions)) return EMPTY_DOCUMENT;

  const regions = doc.regions
    .map(normalizeRegion)
    .filter((region): region is FarmRegion => region !== null);

  return { version: 1, regions };
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readRegions(): Promise<RegionsDocument> {
  try {
    const text = await fs.readFile(REGIONS_PATH, "utf8");
    return parseRegionsDocument(JSON.parse(text) as unknown);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      await ensureDataDir();
      await writeRegions(EMPTY_DOCUMENT);
      return EMPTY_DOCUMENT;
    }
    throw error;
  }
}

export async function writeRegions(
  document: RegionsDocument,
): Promise<RegionsDocument> {
  const normalized = parseRegionsDocument(document);
  await ensureDataDir();
  const payload = `${JSON.stringify(normalized, null, 2)}\n`;
  await fs.writeFile(REGIONS_TMP_PATH, payload, "utf8");
  await fs.rename(REGIONS_TMP_PATH, REGIONS_PATH);
  return normalized;
}
