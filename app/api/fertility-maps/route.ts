import { NextResponse } from "next/server";
import {
  parseFertilityMapsDocument,
  readFertilityMaps,
  writeFertilityMaps,
} from "@/lib/data/fertilityMapsStore";

export const runtime = "nodejs";

export async function GET() {
  try {
    const document = await readFertilityMaps();
    return NextResponse.json(document);
  } catch (error) {
    console.error("Failed to read fertility maps:", error);
    return NextResponse.json(
      { error: "Failed to read fertility maps" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const document = parseFertilityMapsDocument(body);

    if (
      typeof body !== "object" ||
      body === null ||
      !Array.isArray((body as { fertilityMaps?: unknown }).fertilityMaps)
    ) {
      return NextResponse.json(
        { error: "Invalid body: expected { fertilityMaps: FertilityMap[] }" },
        { status: 400 },
      );
    }

    const saved = await writeFertilityMaps(document);
    return NextResponse.json(saved);
  } catch (error) {
    console.error("Failed to write fertility maps:", error);
    return NextResponse.json(
      { error: "Failed to write fertility maps" },
      { status: 500 },
    );
  }
}
