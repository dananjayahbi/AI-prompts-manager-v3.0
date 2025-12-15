import { NextRequest, NextResponse } from "next/server";

// POST - Placeholder for AI conversion (will be implemented later)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Prompt text is required" },
        { status: 400 }
      );
    }

    // Placeholder: Convert the regular prompt to a basic JSON structure
    // This will be replaced with actual AI integration later
    const jsonPrompt = JSON.stringify(
      {
        task_description: prompt,
        context: {
          source: "AI Prompts Manager",
          converted_at: new Date().toISOString(),
        },
        instructions: prompt.split(". ").filter((s) => s.trim()),
        metadata: {
          original_length: prompt.length,
          word_count: prompt.split(/\s+/).length,
        },
      },
      null,
      2
    );

    return NextResponse.json({ jsonPrompt });
  } catch (error) {
    console.error("Failed to convert prompt:", error);
    return NextResponse.json(
      { error: "Failed to convert prompt" },
      { status: 500 }
    );
  }
}
