'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Settings as SettingsIcon, 
  Check, 
} from 'lucide-react';
import ConfirmModal from '@/components/ui/ConfirmModal';
import {
  AIModel,
  SETTING_KEYS,
  GlobalCommandSection,
  GeminiApiKeySection,
  AIModelsSection,
  SystemPromptSection,
  GemmaPromptSection,
  ImportExportSection,
  KeyboardShortcutsSection,
  SystemPromptModal,
  EditModelModal,
  GemmaPromptModal,
  DEFAULT_GEMMA_TEMPLATE,
} from './components';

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
  
  // Gemma Prompt Template state
  const [gemmaPromptTemplate, setGemmaPromptTemplate] = useState('');
  const [originalGemmaPromptTemplate, setOriginalGemmaPromptTemplate] = useState('');
  const [showGemmaPromptModal, setShowGemmaPromptModal] = useState(false);
  const [tempGemmaPromptTemplate, setTempGemmaPromptTemplate] = useState('');
  
  // Import/Export states
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation state
  const [deleteModelConfirmation, setDeleteModelConfirmation] = useState<{
    isOpen: boolean;
    model: AIModel | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    model: null,
    isDeleting: false,
  });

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

        // Fetch Gemini API key
        const apiKeyResponse = await fetch(`/api/settings?key=${SETTING_KEYS.GEMINI_API_KEY}`);
        if (apiKeyResponse.ok) {
          const data = await apiKeyResponse.json();
          const value = data.value || '';
          setGeminiApiKey(value);
          setOriginalGeminiApiKey(value);
        }

        // Fetch System Prompt
        const systemPromptResponse = await fetch(`/api/settings?key=${SETTING_KEYS.SYSTEM_PROMPT}`);
        if (systemPromptResponse.ok) {
          const data = await systemPromptResponse.json();
          const value = data.value || '';
          setSystemPrompt(value);
          setOriginalSystemPrompt(value);
        }

        // Fetch Gemma Prompt Template
        const gemmaPromptResponse = await fetch(`/api/settings?key=${SETTING_KEYS.GEMMA_PROMPT_TEMPLATE}`);
        if (gemmaPromptResponse.ok) {
          const data = await gemmaPromptResponse.json();
          const value = data.value || DEFAULT_GEMMA_TEMPLATE;
          setGemmaPromptTemplate(value);
          setOriginalGemmaPromptTemplate(value);
        } else {
          // Use default if not set
          setGemmaPromptTemplate(DEFAULT_GEMMA_TEMPLATE);
          setOriginalGemmaPromptTemplate(DEFAULT_GEMMA_TEMPLATE);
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

  const hasChanges = globalCommand !== originalCommand || geminiApiKey !== originalGeminiApiKey || systemPrompt !== originalSystemPrompt || gemmaPromptTemplate !== originalGemmaPromptTemplate;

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

      // Save Gemini API key
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: SETTING_KEYS.GEMINI_API_KEY,
          value: geminiApiKey,
        }),
      });

      // Save System Prompt
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: SETTING_KEYS.SYSTEM_PROMPT,
          value: systemPrompt,
        }),
      });

      // Save Gemma Prompt Template
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: SETTING_KEYS.GEMMA_PROMPT_TEMPLATE,
          value: gemmaPromptTemplate,
        }),
      });

      setOriginalCommand(globalCommand);
      setOriginalGeminiApiKey(geminiApiKey);
      setOriginalSystemPrompt(systemPrompt);
      setOriginalGemmaPromptTemplate(gemmaPromptTemplate);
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

  // Show delete confirmation modal
  const showDeleteModelConfirmation = useCallback((modelId: string) => {
    const model = aiModels.find((m) => m.id === modelId);
    if (model) {
      setDeleteModelConfirmation({
        isOpen: true,
        model,
        isDeleting: false,
      });
    }
  }, [aiModels]);

  // Handle actual model deletion after confirmation
  const handleConfirmDeleteModel = useCallback(async () => {
    if (!deleteModelConfirmation.model) return;

    setDeleteModelConfirmation((prev) => ({ ...prev, isDeleting: true }));
    
    try {
      const response = await fetch('/api/ai-models', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteModelConfirmation.model.id }),
      });

      if (response.ok) {
        setAiModels(prev => prev.filter(model => model.id !== deleteModelConfirmation.model?.id));
        setDeleteModelConfirmation({
          isOpen: false,
          model: null,
          isDeleting: false,
        });
      }
    } catch (error) {
      console.error('Failed to delete model:', error);
      setDeleteModelConfirmation((prev) => ({ ...prev, isDeleting: false }));
    }
  }, [deleteModelConfirmation.model]);

  // Legacy function for compatibility
  const handleDeleteModel = useCallback((modelId: string) => {
    showDeleteModelConfirmation(modelId);
  }, [showDeleteModelConfirmation]);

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

  // Open Gemma prompt modal
  const openGemmaPromptModal = () => {
    setTempGemmaPromptTemplate(gemmaPromptTemplate);
    setShowGemmaPromptModal(true);
  };

  // Save Gemma prompt template from modal
  const saveGemmaPromptFromModal = () => {
    setGemmaPromptTemplate(tempGemmaPromptTemplate);
    setShowGemmaPromptModal(false);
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

        {/* AI Section */}
        <div>
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">AI Configuration</h3>
          
          <div className="space-y-6">
            <GeminiApiKeySection
              geminiApiKey={geminiApiKey}
              setGeminiApiKey={setGeminiApiKey}
              showApiKey={showApiKey}
              setShowApiKey={setShowApiKey}
            />

            <AIModelsSection
              aiModels={aiModels}
              isLoadingModels={isLoadingModels}
              showAddModelForm={showAddModelForm}
              setShowAddModelForm={setShowAddModelForm}
              newModelName={newModelName}
              setNewModelName={setNewModelName}
              newModelId={newModelId}
              setNewModelId={setNewModelId}
              newModelDescription={newModelDescription}
              setNewModelDescription={setNewModelDescription}
              isAddingModel={isAddingModel}
              handleAddModel={handleAddModel}
              handleToggleModel={handleToggleModel}
              handleDeleteModel={handleDeleteModel}
              openEditModelModal={openEditModelModal}
            />

            <SystemPromptSection
              systemPrompt={systemPrompt}
              originalSystemPrompt={originalSystemPrompt}
              openSystemPromptModal={openSystemPromptModal}
            />

            <GemmaPromptSection
              gemmaPromptTemplate={gemmaPromptTemplate}
              originalGemmaPromptTemplate={originalGemmaPromptTemplate}
              openGemmaPromptModal={openGemmaPromptModal}
            />
          </div>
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

      {/* System Prompt Modal */}
      <SystemPromptModal
        isOpen={showSystemPromptModal}
        tempSystemPrompt={tempSystemPrompt}
        setTempSystemPrompt={setTempSystemPrompt}
        onClose={() => setShowSystemPromptModal(false)}
        onSave={saveSystemPromptFromModal}
      />

      {/* Gemma Prompt Modal */}
      <GemmaPromptModal
        isOpen={showGemmaPromptModal}
        tempGemmaPromptTemplate={tempGemmaPromptTemplate}
        setTempGemmaPromptTemplate={setTempGemmaPromptTemplate}
        onClose={() => setShowGemmaPromptModal(false)}
        onSave={saveGemmaPromptFromModal}
      />

      {/* Edit Model Modal */}
      <EditModelModal
        editingModel={editingModel}
        editModelName={editModelName}
        setEditModelName={setEditModelName}
        editModelId={editModelId}
        setEditModelId={setEditModelId}
        editModelDescription={editModelDescription}
        setEditModelDescription={setEditModelDescription}
        isSavingModel={isSavingModel}
        onClose={() => setEditingModel(null)}
        onSave={handleSaveEditedModel}
      />

      {/* Delete Model Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModelConfirmation.isOpen}
        onClose={() =>
          setDeleteModelConfirmation({
            isOpen: false,
            model: null,
            isDeleting: false,
          })
        }
        onConfirm={handleConfirmDeleteModel}
        title="Delete AI Model"
        message={`Are you sure you want to delete "${deleteModelConfirmation.model?.name || 'this model'}"? This action cannot be undone.`}
        confirmText="Delete Model"
        cancelText="Cancel"
        variant="danger"
        isLoading={deleteModelConfirmation.isDeleting}
      />
    </div>
  );
}
