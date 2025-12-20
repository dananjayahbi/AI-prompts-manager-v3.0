'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Settings as SettingsIcon, 
  Terminal, 
  Check, 
  Download, 
  Upload,
  FileJson,
  AlertCircle,
  Key,
  Eye,
  EyeOff
} from 'lucide-react';

// Setting keys
const GLOBAL_COMMAND_KEY = "global_command";
const GEMINI_API_KEY = "gemini_api_key";

export default function SettingsPage() {
  const [globalCommand, setGlobalCommand] = useState('');
  const [originalCommand, setOriginalCommand] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [originalGeminiApiKey, setOriginalGeminiApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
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
        const commandResponse = await fetch(`/api/settings?key=${GLOBAL_COMMAND_KEY}`);
        if (commandResponse.ok) {
          const data = await commandResponse.json();
          const value = data.value || '';
          setGlobalCommand(value);
          setOriginalCommand(value);
        }

        // Fetch Gemini API key
        const apiKeyResponse = await fetch(`/api/settings?key=${GEMINI_API_KEY}`);
        if (apiKeyResponse.ok) {
          const data = await apiKeyResponse.json();
          const value = data.value || '';
          setGeminiApiKey(value);
          setOriginalGeminiApiKey(value);
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      }
    };
    fetchSettings();
  }, []);

  const hasChanges = globalCommand !== originalCommand || geminiApiKey !== originalGeminiApiKey;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save global command
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: GLOBAL_COMMAND_KEY,
          value: globalCommand,
        }),
      });

      // Save Gemini API key
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: GEMINI_API_KEY,
          value: geminiApiKey,
        }),
      });

      setOriginalCommand(globalCommand);
      setOriginalGeminiApiKey(geminiApiKey);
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
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Global Command Section */}
        <div className="bg-secondary-bg rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <Terminal className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Global Command</h2>
          </div>
          
          <p className="text-sm text-text-secondary mb-4">
            Set a command that will always be displayed at the top of the editor. This is useful for commands you use frequently.
          </p>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-text-primary">
              Command
            </label>
            <input
              type="text"
              value={globalCommand}
              onChange={(e) => setGlobalCommand(e.target.value)}
              placeholder="Enter your global command (e.g., npm run dev)"
              className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent font-mono"
            />
            <p className="text-xs text-text-muted">
              Leave empty to hide the command bar from the main dashboard.
            </p>
          </div>
        </div>

        {/* Gemini API Key Section */}
        <div className="bg-secondary-bg rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <Key className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Gemini API Key</h2>
          </div>
          
          <p className="text-sm text-text-secondary mb-4">
            Enter your Google Gemini API key to enable the JSON Prompt conversion feature. 
            You can get an API key from the <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google AI Studio</a>.
          </p>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-text-primary">
              API Key
            </label>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="Enter your Gemini API key"
                className="w-full px-4 py-3 pr-12 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent font-mono"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary transition-colors"
              >
                {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-text-muted">
              Your API key is stored locally and only used for the JSON prompt conversion feature.
            </p>
          </div>
        </div>

        {/* Import/Export Section */}
        <div className="bg-secondary-bg rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <FileJson className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Import / Export</h2>
          </div>
          
          <p className="text-sm text-text-secondary mb-6">
            Backup all your projects, prompts, and settings to a JSON file, or restore from a previous backup.
          </p>

          <div className="flex flex-wrap gap-4">
            {/* Export Button */}
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="btn btn-primary flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Exporting...' : 'Export All Data'}
            </button>

            {/* Import Button */}
            <button
              onClick={handleImportClick}
              disabled={isImporting}
              className="btn btn-secondary flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {isImporting ? 'Importing...' : 'Import from File'}
            </button>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Import Result Message */}
          {importResult && (
            <div className={`mt-4 p-4 rounded-lg flex items-start gap-3 ${
              importResult.success 
                ? 'bg-green-500/10 border border-green-500/30' 
                : 'bg-red-500/10 border border-red-500/30'
            }`}>
              {importResult.success ? (
                <Check className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <p className={`text-sm ${importResult.success ? 'text-green-300' : 'text-red-300'}`}>
                {importResult.message}
              </p>
            </div>
          )}

          <p className="text-xs text-text-muted mt-4">
            Note: Importing will merge data with existing entries. Projects with the same name will be updated.
          </p>
        </div>

        {/* Keyboard Shortcuts Info */}
        <div className="bg-secondary-bg rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-accent text-lg">⌨️</span>
            <h2 className="text-lg font-semibold text-text-primary">Keyboard Shortcuts</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Open Command Palette</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Ctrl + K</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Save Current Prompt</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Ctrl + S</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Copy Prompt</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Ctrl + Shift + C</kbd>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">New Prompt</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Ctrl + N</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Go to Settings</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Ctrl + ,</kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary">Close Modal / Palette</span>
                <kbd className="px-2 py-1 bg-primary-bg rounded text-xs text-text-primary font-mono">Escape</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
