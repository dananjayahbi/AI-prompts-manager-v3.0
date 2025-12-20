'use client';

import { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { LucideIcon } from 'lucide-react';
import { Project } from '@/generated/prisma';
import ProjectForm from '../shared/ProjectForm';

// Helper to get icon component by name
const getIconComponent = (iconName: string | null): LucideIcon => {
  if (!iconName) return LucideIcons.Folder;
  const IconComponent = (LucideIcons as unknown as Record<string, LucideIcon>)[iconName];
  return IconComponent || LucideIcons.Folder;
};

interface SidebarProps {
  projects: Project[];
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onProjectCreated: () => void;
  onProjectUpdated: () => void;
  onProjectDeleted: () => void;
  onOpenTrash?: () => void;
}

export default function Sidebar({
  projects,
  selectedProjectId,
  onSelectProject,
  onProjectCreated,
  onProjectUpdated,
  onProjectDeleted,
  onOpenTrash,
}: SidebarProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const handleCreateProject = async (data: { name: string; description: string; icon: string }) => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        onProjectCreated();
      }
    } catch (error) {
      console.error('Failed to create project:', error);
    }
  };

  const handleEditProject = async (data: { name: string; description: string; icon: string }) => {
    if (!editingProject) return;

    try {
      const response = await fetch(`/api/projects/${editingProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setEditingProject(null);
        onProjectUpdated();
      }
    } catch (error) {
      console.error('Failed to update project:', error);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project? All prompts in this project will also be deleted.')) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onProjectDeleted();
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  };

  const openEditModal = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProject(project);
  };

  return (
    <div className="w-64 h-screen bg-primary-bg border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h1 className="text-xl font-bold text-text-primary flex items-center gap-2">
          <LucideIcons.Sparkles className="w-6 h-6 text-accent" />
          AI Prompts Manager
        </h1>
      </div>

      {/* Projects Section */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-text-secondary uppercase tracking-wider">
              Projects
            </span>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="p-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white transition-colors"
              title="Create New Project"
            >
              <LucideIcons.Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Project List */}
          <div className="space-y-1">
            {projects.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-4">
                No projects yet. Create one to get started!
              </p>
            ) : (
              projects.map((project) => {
                const IconComponent = getIconComponent(project.icon);
                return (
                  <div
                    key={project.id}
                    onClick={() => onSelectProject(project.id)}
                    className={`group flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${
                      selectedProjectId === project.id
                        ? 'bg-accent text-white'
                        : 'hover:bg-secondary-bg text-text-primary'
                    }`}
                  >
                    <IconComponent className="w-5 h-5 shrink-0" />
                    <span className="flex-1 truncate text-sm font-medium">{project.name}</span>
                    
                    {/* Action Buttons */}
                    <div className={`flex items-center gap-1 ${
                      selectedProjectId === project.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    } transition-opacity`}>
                      <button
                        onClick={(e) => openEditModal(project, e)}
                        className={`p-1 rounded ${
                          selectedProjectId === project.id
                            ? 'hover:bg-white/20'
                            : 'hover:bg-border'
                        }`}
                        title="Edit Project"
                      >
                        <LucideIcons.Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProject(project.id);
                        }}
                        className={`p-1 rounded ${
                          selectedProjectId === project.id
                            ? 'hover:bg-white/20 text-white'
                            : 'hover:bg-red-500/20 text-red-400'
                        }`}
                        title="Delete Project"
                      >
                        <LucideIcons.Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Settings Navigation */}
      <div className="p-3 border-t border-border space-y-1">
        {onOpenTrash && (
          <button
            onClick={onOpenTrash}
            className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-secondary-bg text-text-secondary hover:text-text-primary transition-colors"
          >
            <LucideIcons.Trash2 className="w-5 h-5" />
            <span className="text-sm font-medium">Trash</span>
          </button>
        )}
        <a
          href="/settings"
          className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-secondary-bg text-text-secondary hover:text-text-primary transition-colors"
        >
          <LucideIcons.Settings className="w-5 h-5" />
          <span className="text-sm font-medium">Settings</span>
        </a>
      </div>

      {/* Create Project Modal */}
      <ProjectForm
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateProject}
      />

      {/* Edit Project Modal */}
      <ProjectForm
        isOpen={!!editingProject}
        onClose={() => setEditingProject(null)}
        onSubmit={handleEditProject}
        project={editingProject}
      />
    </div>
  );
}
