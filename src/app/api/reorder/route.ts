import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// POST /api/reorder - Reorder projects or prompts
export async function POST(request: NextRequest) {
  try {
    const { type, items } = await request.json();

    if (!type || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    // items should be an array of { id, order }
    if (type === "projects") {
      await Promise.all(
        items.map(({ id, order }: { id: string; order: number }) =>
          prisma.project.update({
            where: { id },
            data: { order },
          })
        )
      );
    } else if (type === "prompts") {
      await Promise.all(
        items.map(({ id, order }: { id: string; order: number }) =>
          prisma.prompt.update({
            where: { id },
            data: { order },
          })
        )
      );
    } else {
      return NextResponse.json(
        { error: "Invalid type. Must be 'projects' or 'prompts'" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to reorder:", error);
    return NextResponse.json(
      { error: "Failed to reorder items" },
      { status: 500 }
    );
  }
}
