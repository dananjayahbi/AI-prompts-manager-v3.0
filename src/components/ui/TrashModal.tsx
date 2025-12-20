'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  RotateCcw,
  AlertTriangle,
  FolderOpen,
  Clock,
} from 'lucide-react';

interface DeletedPrompt {
  id: string;
  title: string;
  contentRegularPrompt: string;
  deletedAt: string;
  project: {
    id: string;
    name: string;
    icon: string | null;
  };
}

interface TrashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: () => void;
}

export default function TrashModal({
  isOpen,
  onClose,
  onRestore,
}: TrashModalProps) {
  const [deletedPrompts, setDeletedPrompts] = useState<DeletedPrompt[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState<string | null>(null);
  const [isEmptying, setIsEmptying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchDeletedPrompts();
    }
  }, [isOpen]);

  const fetchDeletedPrompts = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/trash');
      if (response.ok) {
        const data = await response.json();
        setDeletedPrompts(data);
      }
    } catch (error) {
      console.error('Failed to fetch deleted prompts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async (promptId: string) => {
    setIsRestoring(promptId);
    try {
      const response = await fetch('/api/trash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptId }),
      });

      if (response.ok) {
        await fetchDeletedPrompts();
        onRestore();
      }
    } catch (error) {
      console.error('Failed to restore prompt:', error);
    } finally {
      setIsRestoring(null);
    }
  };

  const handleEmptyTrash = async () => {
    if (!confirm('Are you sure you want to permanently delete all items in trash? This action cannot be undone.')) {
      return;
    }

    setIsEmptying(true);
    try {
      const response = await fetch('/api/trash', {
        method: 'DELETE',
      });

      if (response.ok) {
        setDeletedPrompts([]);
      }
    } catch (error) {
      console.error('Failed to empty trash:', error);
    } finally {
      setIsEmptying(false);
    }
  };

  const handlePermanentDelete = async (promptId: string) => {
    if (!confirm('Are you sure you want to permanently delete this prompt? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/prompts/${promptId}?permanent=true`, {
        method: 'DELETE',
      });

      if (response.ok) {
        await fetchDeletedPrompts();
      }
    } catch (error) {
      console.error('Failed to permanently delete prompt:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[80vh] bg-secondary-bg border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-red-400" />
            <h2 className="text-lg font-semibold text-text-primary">
              Trash
            </h2>
            <span className="text-sm text-text-muted">
              ({deletedPrompts.length} items)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {deletedPrompts.length > 0 && (
              <button
                onClick={handleEmptyTrash}
                disabled={isEmptying}
                className="btn btn-danger text-sm flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4" />
                {isEmptying ? 'Emptying...' : 'Empty Trash'}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-primary-bg text-text-secondary hover:text-text-primary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="text-center text-text-muted py-8">
              Loading...
            </div>
          ) : deletedPrompts.length === 0 ? (
            <div className="text-center text-text-muted py-12">
              <Trash2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Trash is empty</p>
              <p className="text-sm mt-1">Deleted prompts will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {deletedPrompts.map((prompt) => (
                <div
                  key={prompt.id}
                  className="bg-primary-bg rounded-lg p-4 border border-border hover:border-border-hover transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-text-primary truncate">
                        {prompt.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 text-xs text-text-muted">
                        <FolderOpen className="w-3 h-3" />
                        <span>{prompt.project.name}</span>
                        <span>•</span>
                        <Clock className="w-3 h-3" />
                        <span>Deleted {formatDate(prompt.deletedAt)}</span>
                      </div>
                      <p className="text-sm text-text-secondary mt-2 line-clamp-2">
                        {prompt.contentRegularPrompt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleRestore(prompt.id)}
                        disabled={isRestoring === prompt.id}
                        className="btn btn-secondary text-sm flex items-center gap-1"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {isRestoring === prompt.id ? 'Restoring...' : 'Restore'}
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(prompt.id)}
                        className="btn btn-danger text-sm"
                        title="Delete permanently"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
