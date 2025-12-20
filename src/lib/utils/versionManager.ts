import prisma from '@/lib/prisma';

const MAX_VERSIONS_PER_PROMPT = 10;

interface CreateVersionParams {
  promptId: string;
  title: string;
  contentRegularPrompt: string;
  contentJsonPrompt: string | null;
  changeType: 'create' | 'update' | 'delete' | 'restore';
}

/**
 * Creates a new version for a prompt and maintains only the latest 10 versions.
 * Older versions are automatically deleted.
 */
export async function createPromptVersion({
  promptId,
  title,
  contentRegularPrompt,
  contentJsonPrompt,
  changeType,
}: CreateVersionParams) {
  // Get the latest version number
  const latestVersion = await prisma.promptVersion.findFirst({
    where: { promptId },
    orderBy: { versionNumber: 'desc' },
  });

  const newVersionNumber = (latestVersion?.versionNumber || 0) + 1;

  // Create the new version
  const newVersion = await prisma.promptVersion.create({
    data: {
      title,
      contentRegularPrompt,
      contentJsonPrompt,
      versionNumber: newVersionNumber,
      changeType,
      promptId,
    },
  });

  // Get total count of versions for this prompt
  const versionCount = await prisma.promptVersion.count({
    where: { promptId },
  });

  // If we have more than MAX_VERSIONS_PER_PROMPT, delete the oldest ones
  if (versionCount > MAX_VERSIONS_PER_PROMPT) {
    const versionsToDelete = versionCount - MAX_VERSIONS_PER_PROMPT;
    
    // Get the oldest versions to delete
    const oldestVersions = await prisma.promptVersion.findMany({
      where: { promptId },
      orderBy: { versionNumber: 'asc' },
      take: versionsToDelete,
      select: { id: true },
    });

    // Delete the oldest versions
    await prisma.promptVersion.deleteMany({
      where: {
        id: { in: oldestVersions.map(v => v.id) },
      },
    });
  }

  return newVersion;
}
