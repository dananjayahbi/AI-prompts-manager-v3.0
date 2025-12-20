import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET all AI models (from database only, no auto-seeding)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";

    const models = await prisma.aIModel.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { order: "asc" },
    });

    return NextResponse.json(models);
  } catch (error) {
    console.error("Failed to fetch AI models:", error);
    return NextResponse.json(
      { error: "Failed to fetch AI models" },
      { status: 500 }
    );
  }
}

// POST create a new AI model
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, modelId, provider, description, isActive } = body;

    if (!name || !modelId) {
      return NextResponse.json(
        { error: "Name and model ID are required" },
        { status: 400 }
      );
    }

    // Get the next order value
    const lastModel = await prisma.aIModel.findFirst({
      orderBy: { order: "desc" },
    });
    const nextOrder = (lastModel?.order ?? -1) + 1;

    const model = await prisma.aIModel.create({
      data: {
        name,
        modelId,
        provider: provider || "gemini",
        description,
        isActive: isActive !== false,
        order: nextOrder,
      },
    });

    return NextResponse.json(model, { status: 201 });
  } catch (error) {
    console.error("Failed to create AI model:", error);
    return NextResponse.json(
      { error: "Failed to create AI model" },
      { status: 500 }
    );
  }
}

// PUT update an AI model
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, modelId, provider, description, isActive, order } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Model ID is required" },
        { status: 400 }
      );
    }

    const model = await prisma.aIModel.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(modelId !== undefined && { modelId }),
        ...(provider !== undefined && { provider }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive }),
        ...(order !== undefined && { order }),
      },
    });

    return NextResponse.json(model);
  } catch (error) {
    console.error("Failed to update AI model:", error);
    return NextResponse.json(
      { error: "Failed to update AI model" },
      { status: 500 }
    );
  }
}

// DELETE an AI model
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Model ID is required" },
        { status: 400 }
      );
    }

    await prisma.aIModel.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete AI model:", error);
    return NextResponse.json(
      { error: "Failed to delete AI model" },
      { status: 500 }
    );
  }
}
