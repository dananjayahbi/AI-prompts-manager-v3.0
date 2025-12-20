'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Settings as SettingsIcon, Terminal, Save, Check } from 'lucide-react';

// Setting keys
const GLOBAL_COMMAND_KEY = "global_command";

export default function SettingsPage() {
  const [globalCommand, setGlobalCommand] = useState('');
  const [originalCommand, setOriginalCommand] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Fetch current global command
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch(`/api/settings?key=${GLOBAL_COMMAND_KEY}`);
        if (response.ok) {
          const data = await response.json();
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
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: GLOBAL_COMMAND_KEY,
          value: globalCommand,
        }),
      });

      if (response.ok) {
        setOriginalCommand(globalCommand);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setIsSaving(false);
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

        {/* Future Settings Placeholder */}
        <div className="bg-secondary-bg rounded-xl p-6 border border-border opacity-50">
          <h2 className="text-lg font-semibold text-text-primary mb-2">More Settings</h2>
          <p className="text-sm text-text-secondary">
            Additional settings will be available here in future updates.
          </p>
        </div>
      </div>
    </div>
  );
}
