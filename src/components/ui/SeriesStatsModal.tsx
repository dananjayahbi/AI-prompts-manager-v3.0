"use client";

import { useEffect, useRef, useState } from "react";
import { PromptSeriesItem } from "@/generated/prisma";
import { X, CheckCircle2, Circle, Clock, FileText, Type, Hash, BarChart3, Percent } from "lucide-react";

interface SeriesStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: PromptSeriesItem[];
  title: string;
  currentIndex: number;
  onNavigate: (index: number) => void;
}

export default function SeriesStatsModal({
  isOpen,
  onClose,
  items,
  title,
  currentIndex,
  onNavigate,
}: SeriesStatsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [animateIn, setAnimateIn] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalCount = items.length;
  const usedCount = items.filter((i) => i.usedAt !== null).length;
  const unusedCount = totalCount - usedCount;
  const completionPercent = totalCount > 0 ? Math.round((usedCount / totalCount) * 100) : 0;

  // Total stats across all items
  const totalWords = items.reduce((acc, item) => {
    const words = item.content.trim() ? item.content.trim().split(/\s+/).length : 0;
    return acc + words;
  }, 0);
  const totalChars = items.reduce((acc, item) => acc + item.content.length, 0);
  const totalLines = items.reduce((acc, item) => {
    const lines = item.content ? item.content.split("\n").length : 0;
    return acc + lines;
  }, 0);
  const avgWordsPerItem = totalCount > 0 ? Math.round(totalWords / totalCount) : 0;

  // Find first and last used timestamps
  const usedTimestamps = items
    .filter((i) => i.usedAt)
    .map((i) => new Date(i.usedAt!).getTime())
    .sort((a, b) => a - b);
  const firstUsed = usedTimestamps.length > 0 ? new Date(usedTimestamps[0]) : null;
  const lastUsed = usedTimestamps.length > 0 ? new Date(usedTimestamps[usedTimestamps.length - 1]) : null;

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => setAnimateIn(true));
      // Scroll to current item in timeline
      setTimeout(() => {
        const activeEl = document.getElementById(`timeline-item-${currentIndex}`);
        activeEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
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
        ref={modalRef}
        className={`relative z-10 w-full max-w-2xl max-h-[85vh] mx-4 bg-secondary-bg border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          animateIn
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-accent" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary">Series Stats</h2>
              <p className="text-xs text-text-muted truncate max-w-xs">{title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-border transition-colors text-text-muted hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Grid */}
        <div className="px-6 py-4 border-b border-border">
          {/* Completion bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-text-muted">Completion</span>
              <span className="text-xs font-mono text-accent">{completionPercent}%</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: animateIn ? `${completionPercent}%` : "0%",
                }}
              />
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-4 gap-3">
            <StatCard
              icon={<FileText className="w-3.5 h-3.5" />}
              label="Total Items"
              value={totalCount}
              delay={0}
              animateIn={animateIn}
            />
            <StatCard
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
              label="Used"
              value={usedCount}
              color="text-green-400"
              delay={50}
              animateIn={animateIn}
            />
            <StatCard
              icon={<Circle className="w-3.5 h-3.5" />}
              label="Unused"
              value={unusedCount}
              delay={100}
              animateIn={animateIn}
            />
            <StatCard
              icon={<Percent className="w-3.5 h-3.5" />}
              label="Completion"
              value={`${completionPercent}%`}
              color="text-accent"
              delay={150}
              animateIn={animateIn}
            />
          </div>

          {/* Secondary stats */}
          <div className="grid grid-cols-4 gap-3 mt-3">
            <StatCard
              icon={<Type className="w-3.5 h-3.5" />}
              label="Total Words"
              value={totalWords.toLocaleString()}
              delay={200}
              animateIn={animateIn}
            />
            <StatCard
              icon={<Hash className="w-3.5 h-3.5" />}
              label="Total Chars"
              value={totalChars.toLocaleString()}
              delay={250}
              animateIn={animateIn}
            />
            <StatCard
              icon={<FileText className="w-3.5 h-3.5" />}
              label="Total Lines"
              value={totalLines.toLocaleString()}
              delay={300}
              animateIn={animateIn}
            />
            <StatCard
              icon={<Type className="w-3.5 h-3.5" />}
              label="Avg Words"
              value={avgWordsPerItem}
              delay={350}
              animateIn={animateIn}
            />
          </div>

          {/* Time info */}
          {firstUsed && (
            <div className="flex items-center gap-4 mt-3 text-xs text-text-muted">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span>First used: {firstUsed.toLocaleDateString()}</span>
              </div>
              {lastUsed && lastUsed.getTime() !== firstUsed.getTime() && (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  <span>Last used: {lastUsed.toLocaleDateString()}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Vertical Timeline */}
        <div ref={timelineRef} className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
          <h3 className="text-xs font-medium text-text-muted mb-4 uppercase tracking-wider">Timeline</h3>
          <div className="relative ml-4">
            {/* Vertical line */}
            <div className="absolute left-1.75 top-0 bottom-0 w-px bg-border" />

            {/* Animated progress line */}
            <div
              className="absolute left-1.75 top-0 w-px bg-accent transition-all duration-1000 ease-out"
              style={{
                height: animateIn
                  ? `${totalCount > 0 ? ((items.findLastIndex((i) => i.usedAt) + 1) / totalCount) * 100 : 0}%`
                  : "0%",
              }}
            />

            {items.map((item, idx) => {
              const isUsed = item.usedAt !== null;
              const isCurrent = idx === currentIndex;
              const isHovered = hoveredIndex === idx;
              const wordCount = item.content.trim() ? item.content.trim().split(/\s+/).length : 0;
              const preview = item.content.slice(0, 60).replace(/\n/g, " ");

              return (
                <div
                  key={item.id}
                  id={`timeline-item-${idx}`}
                  className={`relative flex items-start gap-4 pb-5 last:pb-0 cursor-pointer group`}
                  style={{
                    opacity: animateIn ? 1 : 0,
                    transform: animateIn ? "translateX(0)" : "translateX(-12px)",
                    transition: `opacity 0.4s ease-out ${idx * 40}ms, transform 0.4s ease-out ${idx * 40}ms`,
                  }}
                  onClick={() => {
                    onNavigate(idx);
                    onClose();
                  }}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Dot */}
                  <div
                    className={`relative z-10 shrink-0 rounded-full border-2 transition-all duration-300 ${
                      isCurrent
                        ? isUsed
                          ? "w-4 h-4 bg-accent border-accent shadow-[0_0_8px_rgba(var(--accent-rgb,99,102,241),0.5)]"
                          : "w-4 h-4 bg-text-muted border-text-muted shadow-[0_0_8px_rgba(150,150,150,0.3)]"
                        : isUsed
                        ? "w-3.5 h-3.5 bg-accent/80 border-accent/60"
                        : "w-3.5 h-3.5 bg-secondary-bg border-border"
                    } ${isHovered && !isCurrent ? "scale-125" : ""}`}
                    style={{ marginTop: 2 }}
                  >
                    {/* Pulse animation on current */}
                    {isCurrent && (
                      <span className="absolute inset-0 rounded-full animate-ping opacity-30 bg-accent" />
                    )}
                  </div>

                  {/* Content */}
                  <div
                    className={`flex-1 min-w-0 rounded-lg px-3 py-2 transition-all duration-200 ${
                      isCurrent
                        ? "bg-accent/10 border border-accent/20"
                        : isHovered
                        ? "bg-border/50"
                        : "bg-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-xs font-mono ${isCurrent ? "text-accent" : "text-text-muted"}`}>
                        #{idx + 1}
                      </span>
                      {isUsed && (
                        <span className="flex items-center gap-1 text-[10px] text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Used
                        </span>
                      )}
                      <span className="text-[10px] text-text-muted ml-auto">{wordCount} words</span>
                    </div>
                    <p className="text-xs text-text-muted truncate group-hover:text-text-primary transition-colors">
                      {preview || <span className="italic opacity-50">Empty</span>}
                    </p>
                    {isUsed && item.usedAt && (
                      <p className="text-[10px] text-text-muted/60 mt-0.5">
                        {new Date(item.usedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
  delay,
  animateIn,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color?: string;
  delay: number;
  animateIn: boolean;
}) {
  return (
    <div
      className="bg-primary-bg rounded-lg px-3 py-2 border border-border/50"
      style={{
        opacity: animateIn ? 1 : 0,
        transform: animateIn ? "translateY(0)" : "translateY(8px)",
        transition: `opacity 0.3s ease-out ${delay}ms, transform 0.3s ease-out ${delay}ms`,
      }}
    >
      <div className={`flex items-center gap-1.5 text-text-muted mb-1 ${color || ""}`}>
        {icon}
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-sm font-semibold ${color || "text-text-primary"}`}>{value}</p>
    </div>
  );
}
