'use client';

export function KeyboardShortcutsSection() {
  return (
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
  );
}
