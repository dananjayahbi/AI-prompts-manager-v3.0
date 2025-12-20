import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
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
    const { prompt, apiKey, modelId, disableThinking, temperature } = await request.json();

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

    // Get system prompt from database, or use default
    let systemPrompt = DEFAULT_SYSTEM_PROMPT;
    try {
      const systemPromptSetting = await prisma.setting.findUnique({
        where: { key: "SYSTEM_PROMPT" },
      });
      if (systemPromptSetting?.value) {
        systemPrompt = systemPromptSetting.value;
      }
    } catch (e) {
      console.error("Failed to fetch system prompt, using default:", e);
    }

    // Default Gemma template
    const DEFAULT_GEMMA_TEMPLATE = `{{SYSTEM_PROMPT}}

---

User Request:
{{USER_INPUT}}`;

    // Get Gemma prompt template from database, or use default
    let gemmaTemplate = DEFAULT_GEMMA_TEMPLATE;
    try {
      const gemmaTemplateSetting = await prisma.setting.findUnique({
        where: { key: "GEMMA_PROMPT_TEMPLATE" },
      });
      if (gemmaTemplateSetting?.value) {
        gemmaTemplate = gemmaTemplateSetting.value;
      }
    } catch (e) {
      console.error("Failed to fetch Gemma template, using default:", e);
    }

    // Initialize the Google GenAI client
    const ai = new GoogleGenAI({ apiKey });

    // Build generation config
    type GenerationConfig = {
      temperature?: number;
      maxOutputTokens: number;
      thinkingConfig?: {
        thinkingBudget: number;
      };
    };

    const config: GenerationConfig = {
      temperature: temperature ?? 0.7,
      maxOutputTokens: 8192,
    };

    // Disable thinking for 2.5 models if requested (reduces latency and token usage)
    const is25Model = model.includes("2.5");
    if (is25Model && disableThinking) {
      config.thinkingConfig = {
        thinkingBudget: 0,
      };
    }

    // Check if this is a Gemma model (Gemma models don't support systemInstruction)
    const isGemmaModel = model.toLowerCase().includes("gemma");

    // For Gemma models, combine system prompt with user input using the template
    // For other models, use systemInstruction
    let userContent: string;
    let generationConfig: typeof config & { systemInstruction?: string };

    if (isGemmaModel) {
      // Gemma models: use the template to combine system prompt and user prompt
      const userInput = `Convert this prompt to JSON:\n\n${prompt}`;
      userContent = gemmaTemplate
        .replace("{{SYSTEM_PROMPT}}", systemPrompt)
        .replace("{{USER_INPUT}}", userInput);
      generationConfig = config;
    } else {
      // Other models: use systemInstruction
      userContent = `Convert this prompt to JSON:\n\n${prompt}`;
      generationConfig = {
        systemInstruction: systemPrompt,
        ...config,
      };
    }

    // Generate content using the SDK
    const response = await ai.models.generateContent({
      model: model,
      contents: userContent,
      config: generationConfig,
    });

    // Get the generated text
    const generatedText = response.text;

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
    const errorMessage = error instanceof Error ? error.message : "Failed to convert prompt to JSON";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
