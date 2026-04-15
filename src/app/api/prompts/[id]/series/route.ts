import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET series items for a prompt
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const items = await prisma.promptSeriesItem.findMany({
      where: { promptId: id },
      orderBy: { order: "asc" },
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error("Failed to fetch series items:", error);
    return NextResponse.json(
      { error: "Failed to fetch series items" },
      { status: 500 }
    );
  }
}

// POST add new series items to a prompt
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { items } = body as { items: string[] };

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Items array is required" },
        { status: 400 }
      );
    }

    // Get current max order
    const maxOrder = await prisma.promptSeriesItem.findFirst({
      where: { promptId: id },
      orderBy: { order: "desc" },
      select: { order: true },
    });
    const startOrder = (maxOrder?.order ?? -1) + 1;

    const created = await prisma.promptSeriesItem.createMany({
      data: items.map((content, index) => ({
        content,
        order: startOrder + index,
        promptId: id,
      })),
    });

    // Return updated list
    const allItems = await prisma.promptSeriesItem.findMany({
      where: { promptId: id },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(allItems, { status: 201 });
  } catch (error) {
    console.error("Failed to add series items:", error);
    return NextResponse.json(
      { error: "Failed to add series items" },
      { status: 500 }
    );
  }
}

// PUT update a series item (mark used, update content)
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: promptId } = await params;
    const body = await request.json();
    const { itemId, usedAt, content, title } = body;

    if (!itemId) {
      return NextResponse.json(
        { error: "Item ID is required" },
        { status: 400 }
      );
    }

    const updateData: { usedAt?: Date | null; content?: string; title?: string | null } = {};
    if (usedAt !== undefined) {
      updateData.usedAt = usedAt ? new Date(usedAt) : null;
    }
    if (content !== undefined) {
      updateData.content = content;
    }
    if (title !== undefined) {
      updateData.title = title || null;
    }

    await prisma.promptSeriesItem.update({
      where: { id: itemId },
      data: updateData,
    });

    // Return updated list
    const allItems = await prisma.promptSeriesItem.findMany({
      where: { promptId },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(allItems);
  } catch (error) {
    console.error("Failed to update series item:", error);
    return NextResponse.json(
      { error: "Failed to update series item" },
      { status: 500 }
    );
  }
}

// DELETE a series item
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: promptId } = await params;
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get("itemId");

    if (!itemId) {
      return NextResponse.json(
        { error: "Item ID is required" },
        { status: 400 }
      );
    }

    await prisma.promptSeriesItem.delete({
      where: { id: itemId },
    });

    // Return updated list
    const allItems = await prisma.promptSeriesItem.findMany({
      where: { promptId },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(allItems);
  } catch (error) {
    console.error("Failed to delete series item:", error);
    return NextResponse.json(
      { error: "Failed to delete series item" },
      { status: 500 }
    );
  }
}
