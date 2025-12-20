'use client';

import { Bot, ToggleLeft, ToggleRight, Edit3, Plus, Trash2 } from 'lucide-react';
import { AIModel } from './types';

interface AIModelsSectionProps {
  aiModels: AIModel[];
  isLoadingModels: boolean;
  showAddModelForm: boolean;
  setShowAddModelForm: (show: boolean) => void;
  newModelName: string;
  setNewModelName: (name: string) => void;
  newModelId: string;
  setNewModelId: (id: string) => void;
  newModelDescription: string;
  setNewModelDescription: (desc: string) => void;
  isAddingModel: boolean;
  handleAddModel: () => void;
  handleToggleModel: (modelId: string, currentActive: boolean) => void;
  handleDeleteModel: (modelId: string) => void;
  openEditModelModal: (model: AIModel) => void;
}

export function AIModelsSection({
  aiModels,
  isLoadingModels,
  showAddModelForm,
  setShowAddModelForm,
  newModelName,
  setNewModelName,
  newModelId,
  setNewModelId,
  newModelDescription,
  setNewModelDescription,
  isAddingModel,
  handleAddModel,
  handleToggleModel,
  handleDeleteModel,
  openEditModelModal,
}: AIModelsSectionProps) {
  return (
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
  );
}
