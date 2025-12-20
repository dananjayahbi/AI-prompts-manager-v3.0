import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET all soft-deleted prompts
export async function GET() {
  try {
    const deletedPrompts = await prisma.prompt.findMany({
      where: { isDeleted: true },
      orderBy: { deletedAt: 'desc' },
      include: {
        project: true,
      },
    });

    return NextResponse.json(deletedPrompts);
  } catch (error) {
    console.error("Failed to fetch deleted prompts:", error);
    return NextResponse.json(
      { error: "Failed to fetch deleted prompts" },
      { status: 500 }
    );
  }
}

// POST - Restore a deleted prompt
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { promptId } = body;

    if (!promptId) {
      return NextResponse.json(
        { error: "Prompt ID is required" },
        { status: 400 }
      );
    }

    const prompt = await prisma.prompt.findUnique({
      where: { id: promptId },
    });

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt not found" },
        { status: 404 }
      );
    }

    if (!prompt.isDeleted) {
      return NextResponse.json(
        { error: "Prompt is not deleted" },
        { status: 400 }
      );
    }

    // Get latest version number
    const latestVersion = await prisma.promptVersion.findFirst({
      where: { promptId },
      orderBy: { versionNumber: 'desc' },
    });

    // Create a restore version
    await prisma.promptVersion.create({
      data: {
        title: prompt.title,
        contentRegularPrompt: prompt.contentRegularPrompt,
        contentJsonPrompt: prompt.contentJsonPrompt,
        versionNumber: (latestVersion?.versionNumber || 0) + 1,
        changeType: "restore",
        promptId,
      },
    });

    // Restore the prompt
    const restoredPrompt = await prisma.prompt.update({
      where: { id: promptId },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
      include: {
        project: true,
      },
    });

    return NextResponse.json({
      message: "Prompt restored successfully",
      prompt: restoredPrompt,
    });
  } catch (error) {
    console.error("Failed to restore prompt:", error);
    return NextResponse.json(
      { error: "Failed to restore prompt" },
      { status: 500 }
    );
  }
}

// DELETE - Permanently delete all prompts in trash
export async function DELETE() {
  try {
    const result = await prisma.prompt.deleteMany({
      where: { isDeleted: true },
    });

    return NextResponse.json({
      message: `Permanently deleted ${result.count} prompts`,
      count: result.count,
    });
  } catch (error) {
    console.error("Failed to empty trash:", error);
    return NextResponse.json(
      { error: "Failed to empty trash" },
      { status: 500 }
    );
  }
}
