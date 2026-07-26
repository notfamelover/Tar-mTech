import { NextResponse } from "next/server";
import {
  parseRegionsDocument,
  readRegions,
  writeRegions,
} from "@/lib/data/regionsStore";

export const runtime = "nodejs";

export async function GET() {
  try {
    const document = await readRegions();
    return NextResponse.json(document);
  } catch (error) {
    console.error("Failed to read regions:", error);
    return NextResponse.json(
      { error: "Failed to read regions" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const document = parseRegionsDocument(body);

    if (
      typeof body !== "object" ||
      body === null ||
      !Array.isArray((body as { regions?: unknown }).regions)
    ) {
      return NextResponse.json(
        { error: "Invalid body: expected { regions: FarmRegion[] }" },
        { status: 400 },
      );
    }

    const saved = await writeRegions(document);
    return NextResponse.json(saved);
  } catch (error) {
    console.error("Failed to write regions:", error);
    return NextResponse.json(
      { error: "Failed to write regions" },
      { status: 500 },
    );
  }
}
