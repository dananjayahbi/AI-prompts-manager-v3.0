'use client';

import { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { Project } from '@/generated/prisma';
import ProjectForm from '../shared/ProjectForm';
import { SidebarSkeleton } from '../ui/Skeleton';
import ConfirmModal from '../ui/ConfirmModal';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import SortableProjectItem from '../ui/SortableProjectItem';

interface SidebarProps {
  projects: Project[];
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onProjectCreated: () => void;
  onProjectUpdated: () => void;
  onProjectDeleted: () => void;
  onOpenTrash?: () => void;
  onProjectsReordered?: (projects: Project[]) => void;
  isLoading?: boolean;
}

export default function Sidebar({
  projects,
  selectedProjectId,
  onSelectProject,
  onProjectCreated,
  onProjectUpdated,
  onProjectDeleted,
  onOpenTrash,
  onProjectsReordered,
  isLoading = false,
}: SidebarProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  // Delete confirmation state
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    project: Project | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    project: null,
    isDeleting: false,
  });

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = projects.findIndex((p) => p.id === active.id);
      const newIndex = projects.findIndex((p) => p.id === over.id);

      const reorderedProjects = arrayMove(projects, oldIndex, newIndex);
      
      // Update local state immediately for smooth UX
      if (onProjectsReordered) {
        onProjectsReordered(reorderedProjects);
      }

      // Persist to database
      try {
        await fetch('/api/reorder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'projects',
            items: reorderedProjects.map((p, index) => ({ id: p.id, order: index })),
          }),
        });
      } catch (error) {
        console.error('Failed to save project order:', error);
      }
    }
  };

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

  // Show delete confirmation modal
  const showDeleteConfirmation = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmation({
      isOpen: true,
      project,
      isDeleting: false,
    });
  };

  // Handle actual deletion after confirmation
  const handleConfirmDelete = async () => {
    if (!deleteConfirmation.project) return;

    setDeleteConfirmation((prev) => ({ ...prev, isDeleting: true }));

    try {
      const response = await fetch(`/api/projects/${deleteConfirmation.project.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setDeleteConfirmation({
          isOpen: false,
          project: null,
          isDeleting: false,
        });
        onProjectDeleted();
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
      setDeleteConfirmation((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  // Legacy function for compatibility
  const handleDeleteProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (project) {
      showDeleteConfirmation(project, { stopPropagation: () => {} } as React.MouseEvent);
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
            {isLoading ? (
              <SidebarSkeleton />
            ) : projects.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-4">
                No projects yet. Create one to get started!
              </p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={projects.map((p) => p.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {projects.map((project) => (
                    <SortableProjectItem
                      key={project.id}
                      project={project}
                      isSelected={selectedProjectId === project.id}
                      onSelect={() => onSelectProject(project.id)}
                      onEdit={(e) => openEditModal(project, e)}
                      onDelete={(e) => showDeleteConfirmation(project, e)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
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

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() =>
          setDeleteConfirmation({
            isOpen: false,
            project: null,
            isDeleting: false,
          })
        }
        onConfirm={handleConfirmDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteConfirmation.project?.name || 'this project'}"? All prompts in this project will also be deleted. This action cannot be undone.`}
        confirmText="Delete Project"
        cancelText="Cancel"
        variant="danger"
        isLoading={deleteConfirmation.isDeleting}
      />
    </div>
  );
}
