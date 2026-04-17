import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/**
 * GET /api/flow
 * Returns all projects with their flow-allowed prompts (and series items).
 * Used by the advanced-flow desktop tool to fetch prompts from the cloud.
 *
 * Query params:
 *   projectId (optional) - filter to a single project
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");

    const projectWhere = projectId ? { id: projectId } : {};

    const projects = await prisma.project.findMany({
      where: projectWhere,
      orderBy: { order: "asc" },
      include: {
        prompts: {
          where: {
            allowedInFlow: true,
            isDeleted: false,
          },
          orderBy: [{ isFavorite: "desc" }, { order: "asc" }],
          include: {
            seriesItems: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    // Filter out projects with no allowed prompts (unless a specific project was requested)
    const filtered = projectId
      ? projects
      : projects.filter((p) => p.prompts.length > 0);

    return NextResponse.json(filtered, {
      headers: {
        // Allow cross-origin requests so the local desktop tool can call this
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  } catch (error) {
    console.error("Failed to fetch flow prompts:", error);
    return NextResponse.json(
      { error: "Failed to fetch flow prompts" },
      { status: 500 }
    );
  }
}

// Handle CORS pre-flight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
