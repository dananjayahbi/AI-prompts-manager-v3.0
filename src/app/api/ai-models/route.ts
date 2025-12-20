import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Default Gemini models
const DEFAULT_MODELS = [
  {
    name: "Gemini 2.5 Flash",
    modelId: "gemini-2.5-flash",
    provider: "gemini",
    description: "Fast and efficient for most tasks",
    isActive: true,
    order: 0,
  },
  {
    name: "Gemini 2.0 Flash",
    modelId: "gemini-2.0-flash",
    provider: "gemini",
    description: "Previous generation flash model",
    isActive: true,
    order: 1,
  },
  {
    name: "Gemini 1.5 Flash",
    modelId: "gemini-1.5-flash",
    provider: "gemini",
    description: "Lightweight and fast",
    isActive: false,
    order: 2,
  },
  {
    name: "Gemini 1.5 Pro",
    modelId: "gemini-1.5-pro",
    provider: "gemini",
    description: "More capable for complex tasks",
    isActive: false,
    order: 3,
  },
];

// GET all AI models
export async function GET() {
  try {
    let models = await prisma.aIModel.findMany({
      orderBy: { order: "asc" },
    });

    // If no models exist, seed with defaults
    if (models.length === 0) {
      await prisma.aIModel.createMany({
        data: DEFAULT_MODELS,
      });
      models = await prisma.aIModel.findMany({
        orderBy: { order: "asc" },
      });
    }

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

    const model = await prisma.aIModel.create({
      data: {
        name,
        modelId,
        provider: provider || "gemini",
        description,
        isActive: isActive !== false,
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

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
