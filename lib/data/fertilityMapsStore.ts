import { promises as fs } from "fs";
import path from "path";
import type { FertilityCell, FertilityMap } from "@/features/fertility/types";
import type { LatLng, LatLngPolygon } from "@/shared/types/geo";

export type FertilityMapsDocument = {
  version: 1;
  fertilityMaps: FertilityMap[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const FERTILITY_PATH = path.join(DATA_DIR, "fertilityMaps.json");
const FERTILITY_TMP_PATH = path.join(DATA_DIR, "fertilityMaps.json.tmp");

const EMPTY_DOCUMENT: FertilityMapsDocument = {
  version: 1,
  fertilityMaps: [],
};

function isLatLng(value: unknown): value is LatLng {
  if (typeof value !== "object" || value === null) return false;
  const point = value as Record<string, unknown>;
  return typeof point.lat === "number" && typeof point.lng === "number";
}

function isLatLngArray(value: unknown): value is LatLng[] {
  return Array.isArray(value) && value.every(isLatLng);
}

function normalizeCell(raw: unknown): FertilityCell | null {
  if (typeof raw !== "object" || raw === null) return null;
  const cell = raw as Record<string, unknown>;
  if (typeof cell.parcelId !== "string") return null;
  if (typeof cell.value !== "number") return null;
  if (!isLatLng(cell.center)) return null;
  if (!isLatLngArray(cell.ring) || cell.ring.length < 3) return null;

  return {
    parcelId: cell.parcelId,
    ring: cell.ring as LatLngPolygon,
    center: cell.center,
    value: cell.value,
  };
}

function normalizeFertilityMap(raw: unknown): FertilityMap | null {
  if (typeof raw !== "object" || raw === null) return null;
  const map = raw as Record<string, unknown>;

  if (typeof map.id !== "string") return null;
  if (typeof map.operationId !== "string") return null;
  if (typeof map.regionId !== "string") return null;
  if (typeof map.regionName !== "string") return null;

  const cells = Array.isArray(map.cells)
    ? map.cells
        .map(normalizeCell)
        .filter((cell): cell is FertilityCell => cell !== null)
    : [];

  const legendRaw =
    typeof map.legend === "object" && map.legend !== null
      ? (map.legend as Record<string, unknown>)
      : null;

  const legend = {
    min: typeof legendRaw?.min === "number" ? legendRaw.min : 0,
    max: typeof legendRaw?.max === "number" ? legendRaw.max : 100,
  };

  return {
    id: map.id,
    operationId: map.operationId,
    regionId: map.regionId,
    regionName: map.regionName,
    createdAt:
      typeof map.createdAt === "string" ? map.createdAt : new Date().toISOString(),
    visible: map.visible !== false,
    cells,
    legend,
  };
}

export function parseFertilityMapsDocument(
  raw: unknown,
): FertilityMapsDocument {
  if (typeof raw !== "object" || raw === null) return EMPTY_DOCUMENT;
  const doc = raw as Record<string, unknown>;
  if (!Array.isArray(doc.fertilityMaps)) return EMPTY_DOCUMENT;

  const fertilityMaps = doc.fertilityMaps
    .map(normalizeFertilityMap)
    .filter((map): map is FertilityMap => map !== null);

  return { version: 1, fertilityMaps };
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readFertilityMaps(): Promise<FertilityMapsDocument> {
  try {
    const text = await fs.readFile(FERTILITY_PATH, "utf8");
    return parseFertilityMapsDocument(JSON.parse(text) as unknown);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      await ensureDataDir();
      await writeFertilityMaps(EMPTY_DOCUMENT);
      return EMPTY_DOCUMENT;
    }
    throw error;
  }
}

export async function writeFertilityMaps(
  document: FertilityMapsDocument,
): Promise<FertilityMapsDocument> {
  const normalized = parseFertilityMapsDocument(document);
  await ensureDataDir();
  const payload = `${JSON.stringify(normalized, null, 2)}\n`;
  await fs.writeFile(FERTILITY_TMP_PATH, payload, "utf8");
  await fs.rename(FERTILITY_TMP_PATH, FERTILITY_PATH);
  return normalized;
}
