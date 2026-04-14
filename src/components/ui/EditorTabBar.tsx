"use client";

import { X } from "lucide-react";

export interface EditorTab {
  promptId: string;
  title: string;
  content: string;
  originalContent: string;
  originalTitle: string;
  hasUnsavedChanges: boolean;
}

interface EditorTabBarProps {
  tabs: EditorTab[];
  activeTabId: string | null;
  onSelectTab: (promptId: string) => void;
  onCloseTab: (promptId: string) => void;
}

export default function EditorTabBar({ tabs, activeTabId, onSelectTab, onCloseTab }: EditorTabBarProps) {
  if (tabs.length === 0) return null;

  return (
    <div className="flex items-center bg-secondary-bg border-b border-border overflow-x-auto">
      {tabs.map((tab) => (
        <div
          key={tab.promptId}
          className={`group flex items-center gap-2 px-4 py-2 text-sm cursor-pointer border-r border-border shrink-0 ${
            tab.promptId === activeTabId
              ? "bg-primary-bg text-text-primary border-b-2 border-b-accent"
              : "text-text-muted hover:text-text-secondary hover:bg-primary-bg/50"
          }`}
          onClick={() => onSelectTab(tab.promptId)}
        >
          {tab.hasUnsavedChanges && (
            <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
          )}
          <span className="truncate max-w-[150px]">{tab.title}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCloseTab(tab.promptId);
            }}
            className="ml-1 p-0.5 rounded hover:bg-border/50 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
