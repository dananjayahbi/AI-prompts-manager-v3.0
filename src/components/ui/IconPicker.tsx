"use client";

import { useState, useMemo } from "react";
import * as LucideIcons from "lucide-react";
import { LucideIcon } from "lucide-react";

// Common/popular icons to show first
const POPULAR_ICONS = [
  "Folder", "FileText", "Code", "Terminal", "Lightbulb", "Zap", "Star",
  "Heart", "Bookmark", "Tag", "Flag", "Target", "Award", "Briefcase",
  "Layout", "Grid", "List", "Settings", "Wrench", "Cog", "Sliders",
  "Database", "Server", "Cloud", "Globe", "Link", "Send", "MessageSquare",
  "Bot", "Brain", "Sparkles", "Wand2", "Palette", "Pencil", "Edit",
  "Book", "GraduationCap", "Rocket", "Plane", "Car", "Home", "Building",
  "Users", "User", "UserCheck", "Shield", "Lock", "Key", "Eye",
  "Search", "Filter", "SortAsc", "SortDesc", "ArrowUp", "ArrowDown",
  "Check", "X", "Plus", "Minus", "AlertCircle", "Info", "HelpCircle",
  "Clock", "Calendar", "Timer", "Activity", "TrendingUp", "BarChart",
  "PieChart", "LineChart", "Music", "Video", "Image", "Camera", "Mic",
  "Phone", "Mail", "Inbox", "Archive", "Trash", "Download", "Upload",
  "Share", "Copy", "Clipboard", "FolderOpen", "FolderPlus", "FilePlus"
];

// Get all icon names from lucide-react (filter for actual icon components)
const getAllIconNames = (): string[] => {
  return Object.keys(LucideIcons).filter((key) => {
    // Exclude non-icon exports
    if (key === "createLucideIcon" || key === "default" || key === "icons") return false;
    // Check if it's a valid component (starts with uppercase letter - PascalCase)
    if (!/^[A-Z]/.test(key)) return false;
    const value = (LucideIcons as Record<string, unknown>)[key];
    // Check if it looks like a React component (has $$typeof or render property)
    return value && typeof value === "object" && ("$$typeof" in value || "render" in value);
  });
};

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
}

export default function IconPicker({ value, onChange }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const allIcons = useMemo(() => getAllIconNames(), []);

  const filteredIcons = useMemo(() => {
    const searchLower = search.toLowerCase();
    if (!search) {
      // Show popular icons first, then all others
      const popularSet = new Set(POPULAR_ICONS);
      const others = allIcons.filter((name) => !popularSet.has(name));
      return [...POPULAR_ICONS.filter(name => allIcons.includes(name)), ...others];
    }
    return allIcons.filter((name) => 
      name.toLowerCase().includes(searchLower)
    );
  }, [search, allIcons]);

  const SelectedIcon = (LucideIcons as unknown as Record<string, LucideIcon>)[value] || LucideIcons.Folder;

  const renderIcon = (iconName: string) => {
    const IconComponent = (LucideIcons as unknown as Record<string, LucideIcon>)[iconName];
    if (!IconComponent) return null;
    return <IconComponent className="w-4 h-4 text-text-primary" />;
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-primary-bg border border-border rounded-md hover:border-accent transition-colors"
      >
        <SelectedIcon className="w-4 h-4 text-accent" />
        <span className="text-sm text-text-primary">{value}</span>
        <LucideIcons.ChevronDown className="w-4 h-4 text-text-muted" />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute top-full left-0 mt-1 w-80 bg-secondary-bg border border-border rounded-lg shadow-xl z-50">
            {/* Search */}
            <div className="p-2 border-b border-border">
              <div className="relative">
                <LucideIcons.Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search icons..."
                  className="w-full pl-8 pr-3 py-1.5 bg-primary-bg border border-border rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                  autoFocus
                />
              </div>
            </div>

            {/* Icons Grid */}
            <div className="max-h-64 overflow-y-auto p-2">
              <div className="grid grid-cols-8 gap-1">
                {filteredIcons.slice(0, 200).map((iconName) => (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => {
                      onChange(iconName);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className={`p-2 rounded hover:bg-accent/20 transition-colors flex items-center justify-center ${
                      value === iconName ? "bg-accent/30 ring-1 ring-accent" : ""
                    }`}
                    title={iconName}
                  >
                    {renderIcon(iconName)}
                  </button>
                ))}
              </div>
              {filteredIcons.length > 200 && (
                <p className="text-xs text-text-muted text-center mt-2">
                  Showing first 200 results. Type to search for more.
                </p>
              )}
              {filteredIcons.length === 0 && (
                <p className="text-sm text-text-muted text-center py-4">
                  No icons found for &quot;{search}&quot;
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
