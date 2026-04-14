'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Settings as SettingsIcon, 
  Check, 
} from 'lucide-react';
import {
  SETTING_KEYS,
  GlobalCommandSection,
  ImportExportSection,
  KeyboardShortcutsSection,
} from './components';

export default function SettingsPage() {
  const [globalCommand, setGlobalCommand] = useState('');
  const [originalCommand, setOriginalCommand] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Import/Export states
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch current settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // Fetch global command
        const commandResponse = await fetch(`/api/settings?key=${SETTING_KEYS.GLOBAL_COMMAND}`);
        if (commandResponse.ok) {
          const data = await commandResponse.json();
          const value = data.value || '';
          setGlobalCommand(value);
          setOriginalCommand(value);
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      }
    };
    fetchSettings();
  }, []);

  const hasChanges = globalCommand !== originalCommand;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save global command
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: SETTING_KEYS.GLOBAL_COMMAND,
          value: globalCommand,
        }),
      });

      setOriginalCommand(globalCommand);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Export functionality
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export');
      if (response.ok) {
        const data = await response.json();
        
        // Create and download file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-prompts-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to export:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Import functionality
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const importData = JSON.parse(text);

      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importData),
      });

      const result = await response.json();

      if (response.ok) {
        setImportResult({
          success: true,
          message: result.message || `Imported ${result.projectsImported} projects and ${result.promptsImported} prompts.`,
        });
      } else {
        setImportResult({
          success: false,
          message: result.error || 'Import failed',
        });
      }
    } catch (error) {
      console.error('Failed to import:', error);
      setImportResult({
        success: false,
        message: 'Invalid JSON file or import error',
      });
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="min-h-screen bg-primary-bg">
      {/* Header */}
      <div className="border-b border-border">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="p-2 rounded-lg hover:bg-secondary-bg text-text-secondary hover:text-text-primary transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-3">
                <SettingsIcon className="w-6 h-6 text-accent" />
                <h1 className="text-xl font-bold text-text-primary">Settings</h1>
              </div>
            </div>
            
            {/* Save Button */}
            <button
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className={`btn text-sm flex items-center gap-2 ${
                hasChanges && !isSaving
                  ? 'btn-primary'
                  : 'bg-secondary-bg border border-border text-text-secondary cursor-not-allowed opacity-70'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  Saved!
                </>
              ) : (
                <>
                  <span className={`w-2 h-2 rounded-full ${hasChanges ? 'bg-red-500' : 'bg-green-500'}`} />
                  {isSaving ? 'Saving...' : hasChanges ? 'Save' : 'All Saved'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* General Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">General</h3>
          <GlobalCommandSection
            globalCommand={globalCommand}
            setGlobalCommand={setGlobalCommand}
          />
        </div>

        {/* Data Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Data Management</h3>
          <ImportExportSection
            isExporting={isExporting}
            isImporting={isImporting}
            importResult={importResult}
            fileInputRef={fileInputRef}
            handleExport={handleExport}
            handleImportClick={handleImportClick}
            handleFileChange={handleFileChange}
          />
        </div>

        {/* Keyboard Shortcuts Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Help</h3>
          <KeyboardShortcutsSection />
        </div>
      </div>
    </div>
  );
}
