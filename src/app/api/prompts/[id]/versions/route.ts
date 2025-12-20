import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createPromptVersion } from "@/lib/utils/versionManager";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET versions for a prompt
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    const versions = await prisma.promptVersion.findMany({
      where: { promptId: id },
      orderBy: { versionNumber: 'desc' },
    });

    return NextResponse.json(versions);
  } catch (error) {
    console.error("Failed to fetch versions:", error);
    return NextResponse.json(
      { error: "Failed to fetch versions" },
      { status: 500 }
    );
  }
}

// POST - Restore a specific version
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { versionId } = body;

    if (!versionId) {
      return NextResponse.json(
        { error: "Version ID is required" },
        { status: 400 }
      );
    }

    // Get the version to restore
    const version = await prisma.promptVersion.findUnique({
      where: { id: versionId },
    });

    if (!version || version.promptId !== id) {
      return NextResponse.json(
        { error: "Version not found" },
        { status: 404 }
      );
    }

    // Get current prompt
    const currentPrompt = await prisma.prompt.findUnique({
      where: { id },
    });

    if (!currentPrompt) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404 }
      );
    }

    // Create a new version (the restoration) with cleanup of old versions
    await createPromptVersion({
      promptId: id,
      title: version.title,
      contentRegularPrompt: version.contentRegularPrompt,
      contentJsonPrompt: version.contentJsonPrompt,
      changeType: "restore",
    });

    // Update the prompt with the restored content
    const updatedPrompt = await prisma.prompt.update({
      where: { id },
      data: {
        title: version.title,
        contentRegularPrompt: version.contentRegularPrompt,
        contentJsonPrompt: version.contentJsonPrompt,
        isDeleted: false, // Also un-delete if it was deleted
        deletedAt: null,
      },
      include: {
        project: true,
      },
    });

    return NextResponse.json({
      message: `Restored to version ${version.versionNumber}`,
      prompt: updatedPrompt,
    });
  } catch (error) {
    console.error("Failed to restore version:", error);
    return NextResponse.json(
      { error: "Failed to restore version" },
      { status: 500 }
    );
  }
}
