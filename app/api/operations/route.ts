import { NextResponse } from "next/server";
import {
  parseOperationsDocument,
  readOperations,
  writeOperations,
} from "@/lib/data/operationsStore";

export const runtime = "nodejs";

export async function GET() {
  try {
    const document = await readOperations();
    return NextResponse.json(document);
  } catch (error) {
    console.error("Failed to read operations:", error);
    return NextResponse.json(
      { error: "Failed to read operations" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const document = parseOperationsDocument(body);

    if (
      typeof body !== "object" ||
      body === null ||
      !Array.isArray((body as { operations?: unknown }).operations)
    ) {
      return NextResponse.json(
        { error: "Invalid body: expected { operations: Operation[] }" },
        { status: 400 },
      );
    }

    const saved = await writeOperations(document);
    return NextResponse.json(saved);
  } catch (error) {
    console.error("Failed to write operations:", error);
    return NextResponse.json(
      { error: "Failed to write operations" },
      { status: 500 },
    );
  }
}
