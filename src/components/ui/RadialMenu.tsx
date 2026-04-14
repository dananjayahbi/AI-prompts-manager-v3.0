"use client";

import { useEffect, useRef } from "react";
import {
  Save,
  Copy,
  Plus,
  History,
  Lock,
  Trash2,
  Settings,
  X,
} from "lucide-react";

export interface RadialMenuItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color?: string; // segment bg color override
}

interface RadialMenuProps {
  isOpen: boolean;
  onClose: () => void;
  items: RadialMenuItem[];
  anchorX: number;
  anchorY: number;
}

export default function RadialMenu({
  isOpen,
  onClose,
  items,
  anchorX,
  anchorY,
}: RadialMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Delay to avoid catching the opening click
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 100);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handler);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // All items including close
  const allItems: RadialMenuItem[] = [
    ...items,
    {
      id: "close",
      icon: <X className="w-5 h-5" />,
      label: "Close",
      onClick: onClose,
      color: "#ef4444",
    },
  ];

  const totalItems = allItems.length;
  const radius = 120;
  // Start from top (-90deg) and go clockwise
  const angleStep = 360 / totalItems;

  // Calculate menu position, keep within viewport
  const menuSize = radius * 2 + 80;
  const halfSize = menuSize / 2;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1000;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const menuX = Math.max(halfSize, Math.min(anchorX, vw - halfSize));
  const menuY = Math.max(halfSize, Math.min(anchorY, vh - halfSize));

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-9999 bg-black/40 backdrop-blur-sm" />

      {/* Menu container */}
      <div
        ref={menuRef}
        className="fixed z-10000"
        style={{
          left: menuX,
          top: menuY,
          transform: "translate(-50%, -50%)",
        }}
      >
        {/* Center circle (branding) */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-primary-bg border-2 border-accent flex items-center justify-center z-10 shadow-lg">
          <span className="text-accent text-xs font-bold">PM</span>
        </div>

        {/* Pie segments as positioned buttons */}
        {allItems.map((item, index) => {
          const angleDeg = -90 + index * angleStep;
          const angleRad = (angleDeg * Math.PI) / 180;
          const x = Math.cos(angleRad) * radius;
          const y = Math.sin(angleRad) * radius;

          return (
            <button
              key={item.id}
              onClick={() => {
                item.onClick();
                if (item.id !== "close") onClose();
              }}
              className="absolute flex flex-col items-center justify-center w-14 h-14 rounded-full transition-all duration-200 hover:scale-110 animate-scale-in group"
              style={{
                left: `calc(50% + ${x}px - 28px)`,
                top: `calc(50% + ${y}px - 28px)`,
                backgroundColor: item.color || "var(--color-secondary-bg)",
                animationDelay: `${index * 30}ms`,
                border: item.color
                  ? "2px solid rgba(255,255,255,0.2)"
                  : "2px solid var(--color-border)",
              }}
              title={item.label}
            >
              <span className={item.color ? "text-white" : "text-accent"}>
                {item.icon}
              </span>
              {/* Tooltip label */}
              <span className="absolute -bottom-6 text-[10px] text-text-muted font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* Connecting lines from center to each item */}
        <svg
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          width={menuSize}
          height={menuSize}
          style={{ overflow: "visible" }}
        >
          {allItems.map((item, index) => {
            const angleDeg = -90 + index * angleStep;
            const angleRad = (angleDeg * Math.PI) / 180;
            const cx = menuSize / 2;
            const cy = menuSize / 2;
            const x2 = cx + Math.cos(angleRad) * (radius - 28);
            const y2 = cy + Math.sin(angleRad) * (radius - 28);
            return (
              <line
                key={item.id}
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke="var(--color-border)"
                strokeWidth={1}
                opacity={0.3}
              />
            );
          })}
        </svg>
      </div>
    </>
  );
}
