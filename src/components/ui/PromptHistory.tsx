'use client';

import { useState, useEffect } from 'react';
import {
  X,
  History,
  RotateCcw,
  FileText,
  Clock,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
} from 'lucide-react';

interface PromptVersion {
  id: string;
  title: string;
  contentRegularPrompt: string;
  contentJsonPrompt: string | null;
  versionNumber: number;
  changeType: string;
  createdAt: string;
}

interface PromptHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  promptId: string | null;
  promptTitle: string;
  onRestore: () => void;
}

export default function PromptHistory({
  isOpen,
  onClose,
  promptId,
  promptTitle,
  onRestore,
}: PromptHistoryProps) {
  const [versions, setVersions] = useState<PromptVersion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<PromptVersion | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    if (isOpen && promptId) {
      fetchVersions();
    }
  }, [isOpen, promptId]);

  const fetchVersions = async () => {
    if (!promptId) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`/api/prompts/${promptId}/versions`);
      if (response.ok) {
        const data = await response.json();
        setVersions(data);
      }
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    if (!promptId) return;

    setIsRestoring(true);
    try {
      const response = await fetch(`/api/prompts/${promptId}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId }),
      });

      if (response.ok) {
        onRestore();
        onClose();
      }
    } catch (error) {
      console.error('Failed to restore version:', error);
    } finally {
      setIsRestoring(false);
    }
  };

  const getChangeTypeIcon = (changeType: string) => {
    switch (changeType) {
      case 'create':
        return <Plus className="w-4 h-4 text-green-400" />;
      case 'update':
        return <Edit className="w-4 h-4 text-blue-400" />;
      case 'delete':
        return <Trash2 className="w-4 h-4 text-red-400" />;
      case 'restore':
        return <RefreshCw className="w-4 h-4 text-yellow-400" />;
      default:
        return <FileText className="w-4 h-4 text-text-muted" />;
    }
  };

  const getChangeTypeLabel = (changeType: string) => {
    switch (changeType) {
      case 'create':
        return 'Created';
      case 'update':
        return 'Updated';
      case 'delete':
        return 'Deleted';
      case 'restore':
        return 'Restored';
      default:
        return changeType;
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
      <div className="relative w-full max-w-4xl max-h-[80vh] bg-secondary-bg border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <History className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">
              Version History
            </h2>
            <span className="text-sm text-text-muted">- {promptTitle}</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-primary-bg text-text-secondary hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Versions List */}
          <div className="w-1/3 border-r border-border overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center text-text-muted">
                Loading versions...
              </div>
            ) : versions.length === 0 ? (
              <div className="p-4 text-center text-text-muted">
                No version history available
              </div>
            ) : (
              <div className="p-2">
                {versions.map((version) => (
                  <button
                    key={version.id}
                    onClick={() => setSelectedVersion(version)}
                    className={`w-full text-left p-3 rounded-lg mb-1 transition-colors ${
                      selectedVersion?.id === version.id
                        ? 'bg-accent/20 border border-accent/30'
                        : 'hover:bg-primary-bg'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {getChangeTypeIcon(version.changeType)}
                      <span className="text-sm font-medium text-text-primary">
                        v{version.versionNumber}
                      </span>
                      <span className="text-xs text-text-muted">
                        {getChangeTypeLabel(version.changeType)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-text-muted">
                      <Clock className="w-3 h-3" />
                      {formatDate(version.createdAt)}
                    </div>
                    <div className="text-xs text-text-secondary mt-1 truncate">
                      {version.title}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Version Preview */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {selectedVersion ? (
              <>
                {/* Preview Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-primary-bg/50">
                  <div>
                    <h3 className="font-medium text-text-primary">
                      {selectedVersion.title}
                    </h3>
                    <p className="text-xs text-text-muted">
                      Version {selectedVersion.versionNumber} - {formatDate(selectedVersion.createdAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRestore(selectedVersion.id)}
                    disabled={isRestoring}
                    className="btn btn-primary text-sm flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {isRestoring ? 'Restoring...' : 'Restore This Version'}
                  </button>
                </div>

                {/* Preview Content */}
                <div className="flex-1 p-4 overflow-y-auto">
                  <pre className="whitespace-pre-wrap text-sm text-text-secondary font-mono bg-primary-bg p-4 rounded-lg">
                    {selectedVersion.contentRegularPrompt}
                  </pre>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-text-muted">
                <div className="text-center">
                  <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Select a version to preview</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
