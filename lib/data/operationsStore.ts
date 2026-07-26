import { promises as fs } from "fs";
import path from "path";
import type { Operation } from "@/features/operation/types";

export type OperationsDocument = {
  version: 1;
  operations: Operation[];
};

const DATA_DIR = path.join(process.cwd(), "data");
const OPERATIONS_PATH = path.join(DATA_DIR, "operations.json");
const OPERATIONS_TMP_PATH = path.join(DATA_DIR, "operations.json.tmp");

const EMPTY_DOCUMENT: OperationsDocument = { version: 1, operations: [] };

function normalizeOperation(raw: unknown): Operation | null {
  if (typeof raw !== "object" || raw === null) return null;
  const op = raw as Record<string, unknown>;

  if (typeof op.id !== "string" || typeof op.regionId !== "string") {
    return null;
  }
  if (typeof op.regionName !== "string") return null;

  const status = op.status;
  if (
    status !== "idle" &&
    status !== "running" &&
    status !== "completed" &&
    status !== "cancelled"
  ) {
    return null;
  }

  return {
    id: op.id,
    regionId: op.regionId,
    regionName: op.regionName,
    status,
    createdAt: typeof op.createdAt === "string" ? op.createdAt : new Date().toISOString(),
    startedAt: typeof op.startedAt === "string" ? op.startedAt : null,
    completedAt: typeof op.completedAt === "string" ? op.completedAt : null,
    // Route vertices are never persisted — only held in client memory while running.
    pathSnapshot: [],
    pathLengthMeters:
      typeof op.pathLengthMeters === "number" ? op.pathLengthMeters : 0,
    machineWidthMeters:
      typeof op.machineWidthMeters === "number" ? op.machineWidthMeters : 3,
    plannedSpeedMps:
      typeof op.plannedSpeedMps === "number" ? op.plannedSpeedMps : 1.5,
    fuelStartLiters:
      typeof op.fuelStartLiters === "number" ? op.fuelStartLiters : 40,
  };
}

export function parseOperationsDocument(raw: unknown): OperationsDocument {
  if (typeof raw !== "object" || raw === null) return EMPTY_DOCUMENT;
  const doc = raw as Record<string, unknown>;
  if (!Array.isArray(doc.operations)) return EMPTY_DOCUMENT;

  const operations = doc.operations
    .map(normalizeOperation)
    .filter((op): op is Operation => op !== null);

  return { version: 1, operations };
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readOperations(): Promise<OperationsDocument> {
  try {
    const text = await fs.readFile(OPERATIONS_PATH, "utf8");
    return parseOperationsDocument(JSON.parse(text) as unknown);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      await ensureDataDir();
      await writeOperations(EMPTY_DOCUMENT);
      return EMPTY_DOCUMENT;
    }
    throw error;
  }
}

export async function writeOperations(
  document: OperationsDocument,
): Promise<OperationsDocument> {
  const normalized = parseOperationsDocument(document);
  await ensureDataDir();
  const payload = `${JSON.stringify(normalized, null, 2)}\n`;
  await fs.writeFile(OPERATIONS_TMP_PATH, payload, "utf8");
  await fs.rename(OPERATIONS_TMP_PATH, OPERATIONS_PATH);
  return normalized;
}
