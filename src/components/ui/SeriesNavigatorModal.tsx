"use client";

import { useEffect, useRef, useState } from "react";
import { PromptSeriesItem } from "@/generated/prisma";
import { X, CheckCircle2, Search } from "lucide-react";

interface SeriesNavigatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: PromptSeriesItem[];
  currentIndex: number;
  onNavigate: (index: number) => void;
}

export default function SeriesNavigatorModal({
  isOpen,
  onClose,
  items,
  currentIndex,
  onNavigate,
}: SeriesNavigatorModalProps) {
  const [animateIn, setAnimateIn] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      requestAnimationFrame(() => setAnimateIn(true));
      setTimeout(() => searchRef.current?.focus(), 100);
      // Scroll to current item
      setTimeout(() => {
        const el = document.getElementById(`nav-item-${currentIndex}`);
        el?.scrollIntoView({ block: "center" });
      }, 200);
    } else {
      setAnimateIn(false);
    }
  }, [isOpen, currentIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  const filtered = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item, idx }) => {
      if (!search) return true;
      const q = search.toLowerCase();
      const itemTitle = item.title || `#${idx + 1}`;
      return (
        itemTitle.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        `#${idx + 1}`.includes(q)
      );
    });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
          animateIn ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={`relative z-10 w-full max-w-md max-h-[70vh] mx-4 bg-secondary-bg border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          animateIn
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        }`}
      >
        {/* Search header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-text-muted shrink-0" />
          <input
            ref={searchRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-sm text-text-primary placeholder:text-text-muted"
            placeholder="Search prompts by title or content..."
          />
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-border transition-colors text-text-muted hover:text-text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Item count */}
        <div className="px-4 py-1.5 text-[10px] text-text-muted uppercase tracking-wider border-b border-border/50">
          {filtered.length} of {items.length} items
        </div>

        {/* Items list */}
        <div ref={listRef} className="flex-1 overflow-y-auto min-h-0">
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-sm text-text-muted">
              No matching items
            </div>
          ) : (
            filtered.map(({ item, idx }) => {
              const isCurrent = idx === currentIndex;
              const isUsed = item.usedAt !== null;
              const wordCount = item.content.trim() ? item.content.trim().split(/\s+/).length : 0;
              const itemTitle = item.title || `#${idx + 1}`;

              return (
                <button
                  key={item.id}
                  id={`nav-item-${idx}`}
                  onClick={() => {
                    onNavigate(idx);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all duration-150 hover:bg-border/50 ${
                    isCurrent ? "bg-accent/10 border-l-2 border-accent" : "border-l-2 border-transparent"
                  }`}
                  style={{
                    opacity: animateIn ? 1 : 0,
                    transform: animateIn ? "translateX(0)" : "translateX(-8px)",
                    transition: `opacity 0.2s ease-out ${Math.min(idx * 20, 400)}ms, transform 0.2s ease-out ${Math.min(idx * 20, 400)}ms, background-color 0.15s`,
                  }}
                >
                  {/* Status dot */}
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isUsed ? "bg-accent" : "bg-border"
                    }`}
                  />

                  {/* Title + meta */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm truncate ${isCurrent ? "text-accent font-medium" : "text-text-primary"}`}>
                        {itemTitle}
                      </span>
                      {isUsed && (
                        <CheckCircle2 className="w-3 h-3 text-green-400 shrink-0" />
                      )}
                    </div>
                  </div>

                  {/* Right side info */}
                  <div className="flex items-center gap-2 shrink-0 text-[10px] text-text-muted">
                    <span>{wordCount}w</span>
                    {isUsed && item.usedAt && (
                      <span>{new Date(item.usedAt).toLocaleDateString()}</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
