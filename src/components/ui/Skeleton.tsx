"use client";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse bg-border/50 rounded ${className}`}
    />
  );
}

// Project skeleton item for Sidebar
export function ProjectSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg">
      <Skeleton className="w-5 h-5 rounded" />
      <Skeleton className="h-4 flex-1" />
    </div>
  );
}

// Sidebar skeleton loader
export function SidebarSkeleton() {
  return (
    <div className="space-y-1">
      <ProjectSkeleton />
      <ProjectSkeleton />
      <ProjectSkeleton />
      <ProjectSkeleton />
      <ProjectSkeleton />
    </div>
  );
}

// Prompt skeleton item for PromptsPanel
export function PromptSkeleton() {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5 mx-1 rounded-lg">
      <Skeleton className="w-1 h-8 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

// PromptsPanel skeleton loader
export function PromptsPanelSkeleton() {
  return (
    <div className="py-1">
      <PromptSkeleton />
      <PromptSkeleton />
      <PromptSkeleton />
      <PromptSkeleton />
      <PromptSkeleton />
      <PromptSkeleton />
    </div>
  );
}
