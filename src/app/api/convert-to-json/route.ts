import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant that converts natural language prompts into structured JSON format for AI agents.

Given a natural language prompt, convert it to a structured JSON object that an AI agent can better understand and execute.

The JSON should have the following structure:
{
  "task": {
    "type": "string - the type of task (e.g., 'coding', 'writing', 'analysis', 'research', etc.)",
    "objective": "string - the main goal or objective",
    "description": "string - detailed description of what needs to be done"
  },
  "context": {
    "domain": "string - the domain or field this relates to",
    "background": "string - any relevant background information",
    "constraints": ["array of strings - any constraints or limitations"]
  },
  "requirements": {
    "inputs": ["array of strings - required inputs or information"],
    "outputs": ["array of strings - expected outputs or deliverables"],
    "format": "string - expected format of the output",
    "quality_criteria": ["array of strings - quality expectations"]
  },
  "instructions": {
    "steps": ["array of strings - step-by-step instructions"],
    "priorities": ["array of strings - priority items"],
    "avoid": ["array of strings - things to avoid"]
  },
  "examples": {
    "positive": ["array of strings - examples of good outputs"],
    "negative": ["array of strings - examples of what to avoid"]
  },
  "metadata": {
    "complexity": "string - estimated complexity (low, medium, high)",
    "estimated_time": "string - estimated time to complete",
    "tags": ["array of strings - relevant tags"]
  }
}

Rules:
1. Extract all relevant information from the natural language prompt
2. Fill in as many fields as possible based on the context
3. If a field cannot be determined from the prompt, use reasonable defaults or leave as empty array/null
4. Maintain the original intent and meaning of the prompt
5. Return ONLY the JSON object, no additional text or explanation
6. Ensure the JSON is valid and properly formatted`;

export async function POST(request: NextRequest) {
  try {
    const { prompt, apiKey, modelId } = await request.json();

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    if (!apiKey || typeof apiKey !== "string") {
      return NextResponse.json(
        { error: "Gemini API key is required" },
        { status: 400 }
      );
    }

    // Get model to use (default to gemini-2.5-flash)
    const model = modelId || "gemini-2.5-flash";
    const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    // Get system prompt from database, or use default
    let systemPrompt = DEFAULT_SYSTEM_PROMPT;
    try {
      const systemPromptSetting = await prisma.setting.findUnique({
        where: { key: "json_conversion_system_prompt" },
      });
      if (systemPromptSetting?.value) {
        systemPrompt = systemPromptSetting.value;
      }
    } catch (e) {
      console.error("Failed to fetch system prompt, using default:", e);
    }

    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemPrompt}\n\nConvert this prompt to JSON:\n\n${prompt}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 8192,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API error:", errorData);
      return NextResponse.json(
        { error: errorData.error?.message || "Failed to generate JSON prompt" },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    // Extract the generated text from the response
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      return NextResponse.json(
        { error: "No response generated" },
        { status: 500 }
      );
    }

    // Try to parse and validate the JSON
    let jsonPrompt;
    try {
      // Remove markdown code blocks if present
      let cleanText = generatedText.trim();
      if (cleanText.startsWith("```json")) {
        cleanText = cleanText.slice(7);
      } else if (cleanText.startsWith("```")) {
        cleanText = cleanText.slice(3);
      }
      if (cleanText.endsWith("```")) {
        cleanText = cleanText.slice(0, -3);
      }
      cleanText = cleanText.trim();
      
      jsonPrompt = JSON.parse(cleanText);
    } catch {
      // If parsing fails, return the raw text for the user to fix
      return NextResponse.json({
        jsonPrompt: generatedText,
        isValid: false,
        message: "Generated text is not valid JSON. You can edit it manually.",
      });
    }

    // Return the formatted JSON
    return NextResponse.json({
      jsonPrompt: JSON.stringify(jsonPrompt, null, 2),
      isValid: true,
    });
  } catch (error) {
    console.error("Failed to convert prompt to JSON:", error);
    return NextResponse.json(
      { error: "Failed to convert prompt to JSON" },
      { status: 500 }
    );
  }
}
