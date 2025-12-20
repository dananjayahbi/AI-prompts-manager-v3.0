'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Editor from '@monaco-editor/react';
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
  EyeOff,
  Bot,
  ToggleLeft,
  ToggleRight,
  MessageSquare,
  X,
  Edit3,
  Plus,
  Trash2
} from 'lucide-react';

// Setting keys
const GLOBAL_COMMAND_KEY = "global_command";
const GEMINI_API_KEY = "gemini_api_key";
const SYSTEM_PROMPT_KEY = "SYSTEM_PROMPT";

interface AIModel {
  id: string;
  name: string;
  provider: string;
  modelId: string;
  description: string | null;
  isActive: boolean;
}

export default function SettingsPage() {
  const [globalCommand, setGlobalCommand] = useState('');
  const [originalCommand, setOriginalCommand] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [originalGeminiApiKey, setOriginalGeminiApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // AI Models state
  const [aiModels, setAiModels] = useState<AIModel[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [showAddModelForm, setShowAddModelForm] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [newModelId, setNewModelId] = useState('');
  const [newModelDescription, setNewModelDescription] = useState('');
  const [isAddingModel, setIsAddingModel] = useState(false);
  
  // Edit model state
  const [editingModel, setEditingModel] = useState<AIModel | null>(null);
  const [editModelName, setEditModelName] = useState('');
  const [editModelId, setEditModelId] = useState('');
  const [editModelDescription, setEditModelDescription] = useState('');
  const [isSavingModel, setIsSavingModel] = useState(false);
  
  // System Prompt state
  const [systemPrompt, setSystemPrompt] = useState('');
  const [originalSystemPrompt, setOriginalSystemPrompt] = useState('');
  const [showSystemPromptModal, setShowSystemPromptModal] = useState(false);
  const [tempSystemPrompt, setTempSystemPrompt] = useState('');
  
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

        // Fetch System Prompt
        const systemPromptResponse = await fetch(`/api/settings?key=${SYSTEM_PROMPT_KEY}`);
        if (systemPromptResponse.ok) {
          const data = await systemPromptResponse.json();
          const value = data.value || '';
          setSystemPrompt(value);
          setOriginalSystemPrompt(value);
        }
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      }
    };
    fetchSettings();
  }, []);

  // Fetch AI models
  useEffect(() => {
    const fetchModels = async () => {
      setIsLoadingModels(true);
      try {
        const response = await fetch('/api/ai-models');
        if (response.ok) {
          const models = await response.json();
          setAiModels(models);
        }
      } catch (error) {
        console.error('Failed to fetch AI models:', error);
      } finally {
        setIsLoadingModels(false);
      }
    };
    fetchModels();
  }, []);

  const hasChanges = globalCommand !== originalCommand || geminiApiKey !== originalGeminiApiKey || systemPrompt !== originalSystemPrompt;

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

      // Save System Prompt
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: SYSTEM_PROMPT_KEY,
          value: systemPrompt,
        }),
      });

      setOriginalCommand(globalCommand);
      setOriginalGeminiApiKey(geminiApiKey);
      setOriginalSystemPrompt(systemPrompt);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle AI model active state
  const handleToggleModel = useCallback(async (modelId: string, currentActive: boolean) => {
    try {
      const response = await fetch('/api/ai-models', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modelId,
          isActive: !currentActive,
        }),
      });

      if (response.ok) {
        setAiModels(prev => prev.map(model => 
          model.id === modelId ? { ...model, isActive: !currentActive } : model
        ));
      }
    } catch (error) {
      console.error('Failed to toggle model:', error);
    }
  }, []);

  // Add a new AI model
  const handleAddModel = async () => {
    if (!newModelName.trim() || !newModelId.trim()) return;
    
    setIsAddingModel(true);
    try {
      const response = await fetch('/api/ai-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newModelName.trim(),
          modelId: newModelId.trim(),
          provider: 'gemini',
          description: newModelDescription.trim() || null,
          isActive: true,
        }),
      });

      if (response.ok) {
        const newModel = await response.json();
        setAiModels(prev => [...prev, newModel]);
        setNewModelName('');
        setNewModelId('');
        setNewModelDescription('');
        setShowAddModelForm(false);
      }
    } catch (error) {
      console.error('Failed to add model:', error);
    } finally {
      setIsAddingModel(false);
    }
  };

  // Delete an AI model
  const handleDeleteModel = useCallback(async (modelId: string) => {
    if (!confirm('Are you sure you want to delete this model?')) return;
    
    try {
      const response = await fetch('/api/ai-models', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: modelId }),
      });

      if (response.ok) {
        setAiModels(prev => prev.filter(model => model.id !== modelId));
      }
    } catch (error) {
      console.error('Failed to delete model:', error);
    }
  }, []);

  // Open edit model modal
  const openEditModelModal = (model: AIModel) => {
    setEditingModel(model);
    setEditModelName(model.name);
    setEditModelId(model.modelId);
    setEditModelDescription(model.description || '');
  };

  // Save edited model
  const handleSaveEditedModel = async () => {
    if (!editingModel || !editModelName.trim() || !editModelId.trim()) return;
    
    setIsSavingModel(true);
    try {
      const response = await fetch('/api/ai-models', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingModel.id,
          name: editModelName.trim(),
          modelId: editModelId.trim(),
          description: editModelDescription.trim() || null,
        }),
      });

      if (response.ok) {
        const updatedModel = await response.json();
        setAiModels(prev => prev.map(m => 
          m.id === editingModel.id ? updatedModel : m
        ));
        setEditingModel(null);
      }
    } catch (error) {
      console.error('Failed to update model:', error);
    } finally {
      setIsSavingModel(false);
    }
  };

  // Open system prompt modal
  const openSystemPromptModal = () => {
    setTempSystemPrompt(systemPrompt);
    setShowSystemPromptModal(true);
  };

  // Save system prompt from modal
  const saveSystemPromptFromModal = () => {
    setSystemPrompt(tempSystemPrompt);
    setShowSystemPromptModal(false);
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
        </div>

        {/* AI Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">AI Configuration</h3>
          
          <div className="space-y-6">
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

            {/* AI Models Section */}
            <div className="bg-secondary-bg rounded-xl p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-accent" />
                  <h2 className="text-lg font-semibold text-text-primary">AI Models</h2>
                </div>
                <button
                  onClick={() => setShowAddModelForm(!showAddModelForm)}
                  className="btn btn-secondary text-sm flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Model
                </button>
              </div>
              
              <p className="text-sm text-text-secondary mb-4">
                Manage which AI models are available for JSON prompt conversion. Toggle models on/off based on your needs.
              </p>

              {/* Add Model Form */}
              {showAddModelForm && (
                <div className="mb-6 p-4 bg-primary-bg rounded-lg border border-border">
                  <h3 className="text-sm font-medium text-text-primary mb-3">Add New Model</h3>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Display Name *</label>
                        <input
                          type="text"
                          value={newModelName}
                          onChange={(e) => setNewModelName(e.target.value)}
                          placeholder="e.g., Gemini 2.5 Flash"
                          className="w-full px-3 py-2 bg-secondary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Model ID *</label>
                        <input
                          type="text"
                          value={newModelId}
                          onChange={(e) => setNewModelId(e.target.value)}
                          placeholder="e.g., gemini-2.5-flash"
                          className="w-full px-3 py-2 bg-secondary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent text-sm font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Description (optional)</label>
                      <input
                        type="text"
                        value={newModelDescription}
                        onChange={(e) => setNewModelDescription(e.target.value)}
                        placeholder="e.g., Fast and efficient model"
                        className="w-full px-3 py-2 bg-secondary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent text-sm"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={handleAddModel}
                        disabled={!newModelName.trim() || !newModelId.trim() || isAddingModel}
                        className="btn btn-primary text-sm flex items-center gap-2"
                      >
                        {isAddingModel ? (
                          <>
                            <span className="animate-spin">⏳</span>
                            Adding...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            Add Model
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setShowAddModelForm(false);
                          setNewModelName('');
                          setNewModelId('');
                          setNewModelDescription('');
                        }}
                        className="btn btn-secondary text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {isLoadingModels ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent border-t-transparent"></div>
                </div>
              ) : (
                <div className="space-y-3">
                  {aiModels.map((model) => (
                    <div 
                      key={model.id}
                      className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                        model.isActive 
                          ? 'bg-accent/10 border-accent/30' 
                          : 'bg-primary-bg border-border'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-text-primary">{model.name}</span>
                          <span className="text-xs px-2 py-0.5 bg-secondary-bg rounded text-text-muted">
                            {model.provider}
                          </span>
                          <span className="text-xs text-text-muted font-mono truncate">
                            {model.modelId}
                          </span>
                        </div>
                        <p className="text-sm text-text-muted mt-1 truncate">
                          {model.description || 'No description'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditModelModal(model)}
                          className="p-2 text-text-muted hover:text-accent transition-colors"
                          title="Edit model"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteModel(model.id)}
                          className="p-2 text-text-muted hover:text-red-400 transition-colors"
                          title="Delete model"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleModel(model.id, model.isActive)}
                          className="p-2 transition-colors"
                        >
                          {model.isActive ? (
                            <ToggleRight className="w-8 h-8 text-accent" />
                          ) : (
                            <ToggleLeft className="w-8 h-8 text-text-muted" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* System Prompt Section */}
            <div className="bg-secondary-bg rounded-xl p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-5 h-5 text-accent" />
                  <h2 className="text-lg font-semibold text-text-primary">System Prompt</h2>
                </div>
                <button
                  onClick={openSystemPromptModal}
                  className="btn btn-secondary text-sm flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit System Prompt
                </button>
              </div>
              
              <p className="text-sm text-text-secondary mb-4">
                The system prompt instructs the AI how to convert your prompts to JSON format. Customize it to match your preferred output structure.
              </p>

              <div className="bg-primary-bg rounded-lg p-4 border border-border max-h-40 overflow-auto">
                <pre className="text-sm text-text-secondary whitespace-pre-wrap font-mono">
                  {systemPrompt || 'No system prompt configured. Click "Edit System Prompt" to set one.'}
                </pre>
              </div>

              {systemPrompt !== originalSystemPrompt && (
                <p className="text-xs text-yellow-400 mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Unsaved changes - click Save to apply
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Data Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Data Management</h3>
          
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
        </div>

        {/* Keyboard Shortcuts Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Help</h3>
          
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

      {/* System Prompt Modal */}
      {showSystemPromptModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="fixed inset-4 bg-secondary-bg rounded-xl border border-border flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-semibold text-text-primary">Edit System Prompt</h2>
              </div>
              <button
                onClick={() => setShowSystemPromptModal(false)}
                className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - Monaco Editor */}
            <div className="flex-1 min-h-0">
              <Editor
                height="100%"
                defaultLanguage="markdown"
                value={tempSystemPrompt}
                onChange={(value) => setTempSystemPrompt(value || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  wordWrap: 'on',
                  scrollBeyondLastLine: false,
                  padding: { top: 16, bottom: 16 },
                }}
              />
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between p-4 border-t border-border shrink-0 bg-primary-bg">
              <p className="text-sm text-text-muted">
                This prompt will be used when converting prompts to JSON format.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowSystemPromptModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={saveSystemPromptFromModal}
                  className="btn btn-primary flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Apply Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Model Modal */}
      {editingModel && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-secondary-bg rounded-xl border border-border w-full max-w-lg mx-4 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <Bot className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-semibold text-text-primary">Edit AI Model</h2>
              </div>
              <button
                onClick={() => setEditingModel(null)}
                className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Display Name *
                </label>
                <input
                  type="text"
                  value={editModelName}
                  onChange={(e) => setEditModelName(e.target.value)}
                  placeholder="e.g., Gemini 2.5 Flash"
                  className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Model ID *
                </label>
                <input
                  type="text"
                  value={editModelId}
                  onChange={(e) => setEditModelId(e.target.value)}
                  placeholder="e.g., gemini-2.5-flash"
                  className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent font-mono"
                />
                <p className="text-xs text-text-muted mt-1">
                  This must match the exact model ID from the Gemini API
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Description
                </label>
                <input
                  type="text"
                  value={editModelDescription}
                  onChange={(e) => setEditModelDescription(e.target.value)}
                  placeholder="e.g., Fast and efficient model"
                  className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-4 border-t border-border bg-primary-bg">
              <button
                onClick={() => setEditingModel(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditedModel}
                disabled={!editModelName.trim() || !editModelId.trim() || isSavingModel}
                className="btn btn-primary flex items-center gap-2"
              >
                {isSavingModel ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
