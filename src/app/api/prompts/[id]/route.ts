import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET a single prompt
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const prompt = await prisma.prompt.findUnique({
      where: { id },
      include: {
        project: true,
      },
    });

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(prompt);
  } catch (error) {
    console.error("Failed to fetch prompt:", error);
    return NextResponse.json(
      { error: "Failed to fetch prompt" },
      { status: 500 }
    );
  }
}

// PUT update a prompt
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      title,
      contentRegularPrompt,
      contentJsonPrompt,
      projectId,
      isFavorite,
      highlightColor,
    } = body;

    const updateData: {
      title?: string;
      contentRegularPrompt?: string;
      contentJsonPrompt?: string | null;
      projectId?: string;
      isFavorite?: boolean;
      highlightColor?: string | null;
    } = {};

    if (title !== undefined) updateData.title = title;
    if (contentRegularPrompt !== undefined)
      updateData.contentRegularPrompt = contentRegularPrompt;
    if (contentJsonPrompt !== undefined)
      updateData.contentJsonPrompt = contentJsonPrompt;
    if (projectId !== undefined) updateData.projectId = projectId;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;
    if (highlightColor !== undefined) updateData.highlightColor = highlightColor;

    const prompt = await prisma.prompt.update({
      where: { id },
      data: updateData,
      include: {
        project: true,
      },
    });

    return NextResponse.json(prompt);
  } catch (error) {
    console.error("Failed to update prompt:", error);
    return NextResponse.json(
      { error: "Failed to update prompt" },
      { status: 500 }
    );
  }
}

// DELETE a prompt
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    await prisma.prompt.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Prompt deleted successfully" });
  } catch (error) {
    console.error("Failed to delete prompt:", error);
    return NextResponse.json(
      { error: "Failed to delete prompt" },
      { status: 500 }
    );
  }
}
