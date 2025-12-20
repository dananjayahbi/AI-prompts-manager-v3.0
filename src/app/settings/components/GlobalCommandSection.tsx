'use client';

import { Terminal } from 'lucide-react';

interface GlobalCommandSectionProps {
  globalCommand: string;
  setGlobalCommand: (value: string) => void;
}

export function GlobalCommandSection({
  globalCommand,
  setGlobalCommand,
}: GlobalCommandSectionProps) {
  return (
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
  );
}
