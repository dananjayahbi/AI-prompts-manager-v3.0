import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

interface ImportPrompt {
  title: string;
  contentRegularPrompt: string | null;
  contentJsonPrompt: string | null;
  isFavorite: boolean;
  highlightColor: string | null;
}

interface ImportProject {
  name: string;
  description: string | null;
  icon: string | null;
  prompts: ImportPrompt[];
}

interface ImportSetting {
  key: string;
  value: string;
}

// Support both formats: {data: {projects, settings}} and legacy {projects}
interface ImportData {
  version?: string;
  exportedAt?: string;
  data?: {
    projects: ImportProject[];
    settings?: ImportSetting[];
  };
  projects?: ImportProject[]; // Legacy format
}

export async function POST(request: NextRequest) {
  try {
    const rawData: ImportData = await request.json();

    // Handle both new format {data: {projects}} and legacy format {projects}
    const projects = rawData.data?.projects || rawData.projects;
    const settings = rawData.data?.settings;

    if (!projects || !Array.isArray(projects)) {
      return NextResponse.json(
        { error: 'Invalid import data: projects array is required' },
        { status: 400 }
      );
    }

    let projectsImported = 0;
    let promptsImported = 0;
    let settingsImported = 0;

    // Import each project with its prompts
    for (const projectData of projects) {
      // Create the project
      const project = await prisma.project.create({
        data: {
          name: projectData.name,
          description: projectData.description ?? undefined,
          icon: projectData.icon ?? undefined,
        },
      });
      projectsImported++;

      // Create prompts for this project
      if (projectData.prompts && Array.isArray(projectData.prompts)) {
        for (const promptData of projectData.prompts) {
          await prisma.prompt.create({
            data: {
              title: promptData.title,
              contentRegularPrompt: promptData.contentRegularPrompt ?? "Enter your prompt content here...",
              contentJsonPrompt: promptData.contentJsonPrompt ?? undefined,
              isFavorite: promptData.isFavorite || false,
              highlightColor: promptData.highlightColor ?? undefined,
              projectId: project.id,
            },
          });
          promptsImported++;
        }
      }
    }

    // Import settings if present
    if (settings && Array.isArray(settings)) {
      for (const setting of settings) {
        await prisma.setting.upsert({
          where: { key: setting.key },
          update: { value: setting.value },
          create: { key: setting.key, value: setting.value },
        });
        settingsImported++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${projectsImported} projects, ${promptsImported} prompts, and ${settingsImported} settings`,
      projectsImported,
      promptsImported,
      settingsImported,
    });
  } catch (error) {
    console.error('Import error:', error);
    return NextResponse.json(
      { error: 'Failed to import data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
