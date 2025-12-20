import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET - Export all projects and prompts as JSON
export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      include: {
        prompts: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const settings = await prisma.setting.findMany();

    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      data: {
        projects,
        settings,
      },
    };

    return NextResponse.json(exportData);
  } catch (error) {
    console.error("Failed to export data:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}

// POST - Import projects and prompts from JSON
export async function POST(request: Request) {
  try {
    const importData = await request.json();

    // Validate import data structure
    if (!importData.data || !importData.data.projects) {
      return NextResponse.json(
        { error: "Invalid import data format" },
        { status: 400 }
      );
    }

    const { projects, settings } = importData.data;
    let importedProjects = 0;
    let importedPrompts = 0;
    let importedSettings = 0;

    // Import projects and their prompts
    for (const project of projects) {
      // Check if project already exists (by name)
      const existingProject = await prisma.project.findFirst({
        where: { name: project.name },
      });

      let projectId: string;

      if (existingProject) {
        // Update existing project
        await prisma.project.update({
          where: { id: existingProject.id },
          data: {
            description: project.description,
            icon: project.icon,
          },
        });
        projectId = existingProject.id;
      } else {
        // Create new project
        const newProject = await prisma.project.create({
          data: {
            name: project.name,
            description: project.description,
            icon: project.icon || "Folder",
          },
        });
        projectId = newProject.id;
        importedProjects++;
      }

      // Import prompts for this project
      if (project.prompts && Array.isArray(project.prompts)) {
        for (const prompt of project.prompts) {
          // Check if prompt already exists (by title in this project)
          const existingPrompt = await prisma.prompt.findFirst({
            where: {
              title: prompt.title,
              projectId: projectId,
            },
          });

          if (existingPrompt) {
            // Update existing prompt
            await prisma.prompt.update({
              where: { id: existingPrompt.id },
              data: {
                contentRegularPrompt: prompt.contentRegularPrompt,
                contentJsonPrompt: prompt.contentJsonPrompt,
                isFavorite: prompt.isFavorite || false,
                highlightColor: prompt.highlightColor,
              },
            });
          } else {
            // Create new prompt
            await prisma.prompt.create({
              data: {
                title: prompt.title,
                contentRegularPrompt: prompt.contentRegularPrompt || "",
                contentJsonPrompt: prompt.contentJsonPrompt,
                isFavorite: prompt.isFavorite || false,
                highlightColor: prompt.highlightColor,
                projectId: projectId,
              },
            });
            importedPrompts++;
          }
        }
      }
    }

    // Import settings
    if (settings && Array.isArray(settings)) {
      for (const setting of settings) {
        if (setting.key && setting.value !== undefined) {
          await prisma.setting.upsert({
            where: { key: setting.key },
            update: { value: setting.value },
            create: { key: setting.key, value: setting.value },
          });
          importedSettings++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Import completed successfully`,
      stats: {
        projects: importedProjects,
        prompts: importedPrompts,
        settings: importedSettings,
      },
    });
  } catch (error) {
    console.error("Failed to import data:", error);
    return NextResponse.json(
      { error: "Failed to import data" },
      { status: 500 }
    );
  }
}
