'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  FileText,
  FolderOpen,
  Settings,
  Plus,
  Star,
  Copy,
  Save,
  Command,
  ArrowRight,
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  icon: string | null;
  prompts: Prompt[];
}

interface Prompt {
  id: string;
  title: string;
  projectId: string;
  isFavorite: boolean;
}

interface CommandItem {
  id: string;
  type: 'action' | 'project' | 'prompt';
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action: () => void;
}

interface CommandPaletteProps {
  projects: Project[];
  onSelectProject: (projectId: string) => void;
  onSelectPrompt: (projectId: string, promptId: string) => void;
  onNewPrompt: () => void;
  onSave: () => void;
  onCopy: () => void;
}

export default function CommandPalette({
  projects,
  onSelectProject,
  onSelectPrompt,
  onNewPrompt,
  onSave,
  onCopy,
}: CommandPaletteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Get icon component from lucide-react
  const getIconComponent = (iconName: string | null): React.ReactNode => {
    if (!iconName) return <FolderOpen className="w-4 h-4" />;
    const IconComponent = (LucideIcons as Record<string, unknown>)[iconName] as LucideIcon | undefined;
    if (IconComponent) {
      return <IconComponent className="w-4 h-4" />;
    }
    return <FolderOpen className="w-4 h-4" />;
  };

  // Build command list
  const buildCommands = useCallback((): CommandItem[] => {
    const commands: CommandItem[] = [];

    // Quick Actions
    commands.push({
      id: 'action-new-prompt',
      type: 'action',
      icon: <Plus className="w-4 h-4" />,
      title: 'New Prompt',
      subtitle: 'Create a new prompt in current project',
      action: () => {
        onNewPrompt();
        setIsOpen(false);
      },
    });

    commands.push({
      id: 'action-save',
      type: 'action',
      icon: <Save className="w-4 h-4" />,
      title: 'Save All',
      subtitle: 'Save all changes',
      action: () => {
        onSave();
        setIsOpen(false);
      },
    });

    commands.push({
      id: 'action-copy',
      type: 'action',
      icon: <Copy className="w-4 h-4" />,
      title: 'Copy Prompt',
      subtitle: 'Copy current prompt to clipboard',
      action: () => {
        onCopy();
        setIsOpen(false);
      },
    });

    commands.push({
      id: 'action-settings',
      type: 'action',
      icon: <Settings className="w-4 h-4" />,
      title: 'Settings',
      subtitle: 'Open application settings',
      action: () => {
        router.push('/settings');
        setIsOpen(false);
      },
    });

    // Projects
    projects.forEach((project) => {
      commands.push({
        id: `project-${project.id}`,
        type: 'project',
        icon: getIconComponent(project.icon),
        title: project.name,
        subtitle: `${project.prompts.length} prompts`,
        action: () => {
          onSelectProject(project.id);
          setIsOpen(false);
        },
      });

      // Prompts within project
      project.prompts.forEach((prompt) => {
        commands.push({
          id: `prompt-${prompt.id}`,
          type: 'prompt',
          icon: prompt.isFavorite ? (
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
          ) : (
            <FileText className="w-4 h-4" />
          ),
          title: prompt.title,
          subtitle: project.name,
          action: () => {
            onSelectPrompt(project.id, prompt.id);
            setIsOpen(false);
          },
        });
      });
    });

    return commands;
  }, [projects, onNewPrompt, onSave, onCopy, onSelectProject, onSelectPrompt, router]);

  // Filter commands based on search
  const filteredCommands = buildCommands().filter((cmd) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(searchLower) ||
      cmd.subtitle?.toLowerCase().includes(searchLower)
    );
  });

  // Reset selected index when filtered results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredCommands.length, search]);

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const selectedItem = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
      selectedItem?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Open command palette with Ctrl+K
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        setSearch('');
        setSelectedIndex(0);
      }

      // Go to settings with Ctrl+,
      if (e.ctrlKey && e.key === ',') {
        e.preventDefault();
        router.push('/settings');
      }

      // Save with Ctrl+S
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        onSave();
      }

      // New prompt with Ctrl+N
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        onNewPrompt();
      }

      // Copy with Ctrl+Shift+C
      if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        onCopy();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, onSave, onNewPrompt, onCopy]);

  // Handle navigation within palette
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          break;
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredCommands.length - 1 ? prev + 1 : prev
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            filteredCommands[selectedIndex].action();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
      />

      {/* Palette */}
      <div className="relative w-full max-w-xl bg-secondary-bg border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-5 h-5 text-text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search commands, projects, prompts..."
            className="flex-1 bg-transparent text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <kbd className="px-2 py-0.5 bg-primary-bg rounded text-xs text-text-muted font-mono">
            ESC
          </kbd>
        </div>

        {/* Commands List */}
        <div
          ref={listRef}
          className="max-h-80 overflow-y-auto py-2"
        >
          {filteredCommands.length === 0 ? (
            <div className="px-4 py-8 text-center text-text-muted">
              No results found for "{search}"
            </div>
          ) : (
            <>
              {/* Group by type */}
              {['action', 'project', 'prompt'].map((type) => {
                const items = filteredCommands.filter((cmd) => cmd.type === type);
                if (items.length === 0) return null;

                return (
                  <div key={type}>
                    <div className="px-4 py-1 text-xs font-medium text-text-muted uppercase tracking-wider">
                      {type === 'action' ? 'Actions' : type === 'project' ? 'Projects' : 'Prompts'}
                    </div>
                    {items.map((cmd) => {
                      const globalIndex = filteredCommands.indexOf(cmd);
                      const isSelected = globalIndex === selectedIndex;

                      return (
                        <button
                          key={cmd.id}
                          data-index={globalIndex}
                          onClick={cmd.action}
                          className={`w-full flex items-center gap-3 px-4 py-2 text-left transition-colors ${
                            isSelected
                              ? 'bg-accent/20 text-text-primary'
                              : 'hover:bg-primary-bg text-text-secondary'
                          }`}
                        >
                          <span className={isSelected ? 'text-accent' : 'text-text-muted'}>
                            {cmd.icon}
                          </span>
                          <span className="flex-1">
                            <span className="block text-sm">{cmd.title}</span>
                            {cmd.subtitle && (
                              <span className="block text-xs text-text-muted">
                                {cmd.subtitle}
                              </span>
                            )}
                          </span>
                          {isSelected && (
                            <ArrowRight className="w-4 h-4 text-accent" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-primary-bg/50 text-xs text-text-muted">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Command className="w-3 h-3" /> + K to toggle
            </span>
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
          </div>
        </div>
      </div>
    </div>
  );
}
