import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createPromptVersion } from "@/lib/utils/versionManager";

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
        seriesItems: {
          orderBy: { order: "asc" },
        },
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 10, // Last 10 versions
        },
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
      projectId,
      isFavorite,
      highlightColor,
      isLocked,
      seriesVariables,
      allowedInFlow,
    } = body;

    // Get current prompt state before update (for version tracking)
    const currentPrompt = await prisma.prompt.findUnique({
      where: { id },
    });

    if (!currentPrompt) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404 }
      );
    }

    // Guard: reject content/title updates if prompt is locked (unless also unlocking)
    if (currentPrompt.isLocked && isLocked !== false) {
      if (title !== undefined || contentRegularPrompt !== undefined) {
        return NextResponse.json(
          { error: "Prompt is locked" },
          { status: 403 }
        );
      }
    }

    const updateData: {
      title?: string;
      contentRegularPrompt?: string;
      projectId?: string;
      isFavorite?: boolean;
      highlightColor?: string | null;
      isLocked?: boolean;
      seriesVariables?: unknown;
      allowedInFlow?: boolean;
    } = {};

    if (title !== undefined) updateData.title = title;
    if (contentRegularPrompt !== undefined)
      updateData.contentRegularPrompt = contentRegularPrompt;
    if (projectId !== undefined) updateData.projectId = projectId;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;
    if (highlightColor !== undefined) updateData.highlightColor = highlightColor;
    if (isLocked !== undefined) updateData.isLocked = isLocked;
    if (seriesVariables !== undefined) updateData.seriesVariables = seriesVariables;
    if (allowedInFlow !== undefined) updateData.allowedInFlow = allowedInFlow;

    // Check if content or title changed (for version tracking)
    const contentChanged = 
      (title !== undefined && title !== currentPrompt.title) ||
      (contentRegularPrompt !== undefined && contentRegularPrompt !== currentPrompt.contentRegularPrompt);

    const prompt = await prisma.prompt.update({
      where: { id },
      data: updateData,
      include: {
        project: true,
        seriesItems: {
          orderBy: { order: "asc" },
        },
      },
    });

    // Create a new version if content changed (with cleanup of old versions)
    if (contentChanged) {
      await createPromptVersion({
        promptId: id,
        title: prompt.title,
        contentRegularPrompt: prompt.contentRegularPrompt,
        changeType: "update",
      });
    }

    return NextResponse.json(prompt);
  } catch (error) {
    console.error("Failed to update prompt:", error);
    return NextResponse.json(
      { error: "Failed to update prompt" },
      { status: 500 }
    );
  }
}

// DELETE a prompt (soft delete)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get("permanent") === "true";

    if (permanent) {
      // Permanent delete - completely remove from database
      await prisma.prompt.delete({
        where: { id },
      });
      return NextResponse.json({ message: "Prompt permanently deleted" });
    }

    // Soft delete - mark as deleted
    const currentPrompt = await prisma.prompt.findUnique({
      where: { id },
    });

    if (!currentPrompt) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404 }
      );
    }

    // Create a version before soft-delete (with cleanup of old versions)
    await createPromptVersion({
      promptId: id,
      title: currentPrompt.title,
      contentRegularPrompt: currentPrompt.contentRegularPrompt,
      changeType: "delete",
    });

    await prisma.prompt.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return NextResponse.json({ message: "Prompt moved to trash" });
  } catch (error) {
    console.error("Failed to delete prompt:", error);
    return NextResponse.json(
      { error: "Failed to delete prompt" },
      { status: 500 }
    );
  }
}
