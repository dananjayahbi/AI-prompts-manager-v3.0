import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createPromptVersion } from "@/lib/utils/versionManager";

// GET all prompts (with optional project filter and search)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const search = searchParams.get("search");
    const favoritesOnly = searchParams.get("favorites") === "true";
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    const where: {
      projectId?: string;
      isFavorite?: boolean;
      isDeleted?: boolean;
      OR?: Array<{ title: { contains: string } } | { contentRegularPrompt: { contains: string } }>;
    } = {};

    // By default, exclude soft-deleted prompts
    if (!includeDeleted) {
      where.isDeleted = false;
    }

    if (projectId) {
      where.projectId = projectId;
    }

    if (favoritesOnly) {
      where.isFavorite = true;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { contentRegularPrompt: { contains: search } },
      ];
    }

    const prompts = await prisma.prompt.findMany({
      where,
      orderBy: [{ isFavorite: "desc" }, { order: "asc" }, { createdAt: "desc" }],
      include: {
        project: true,
      },
    });

    return NextResponse.json(prompts);
  } catch (error) {
    console.error("Failed to fetch prompts:", error);
    return NextResponse.json(
      { error: "Failed to fetch prompts" },
      { status: 500 }
    );
  }
}

// POST create a new prompt
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      contentRegularPrompt,
      contentJsonPrompt,
      projectId,
      highlightColor,
    } = body;

    if (!title || typeof title !== "string") {
      return NextResponse.json(
        { error: "Prompt title is required" },
        { status: 400 }
      );
    }

    if (!contentRegularPrompt || typeof contentRegularPrompt !== "string") {
      return NextResponse.json(
        { error: "Prompt content is required" },
        { status: 400 }
      );
    }

    if (!projectId || typeof projectId !== "string") {
      return NextResponse.json(
        { error: "Project ID is required" },
        { status: 400 }
      );
    }

    const prompt = await prisma.prompt.create({
      data: {
        title,
        contentRegularPrompt,
        contentJsonPrompt: contentJsonPrompt || null,
        projectId,
        highlightColor: highlightColor || null,
      },
      include: {
        project: true,
      },
    });

    // Create initial version (with cleanup of old versions)
    await createPromptVersion({
      promptId: prompt.id,
      title,
      contentRegularPrompt,
      contentJsonPrompt: contentJsonPrompt || null,
      changeType: "create",
    });

    return NextResponse.json(prompt, { status: 201 });
  } catch (error) {
    console.error("Failed to create prompt:", error);
    return NextResponse.json(
      { error: "Failed to create prompt" },
      { status: 500 }
    );
  }
}
