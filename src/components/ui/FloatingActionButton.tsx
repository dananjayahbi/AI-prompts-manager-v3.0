"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Zap } from "lucide-react";

interface FloatingActionButtonProps {
  onClick: () => void;
  isOpen: boolean;
  onPositionChange?: (pos: { x: number; y: number }) => void;
}

export default function FloatingActionButton({ onClick, isOpen, onPositionChange }: FloatingActionButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isDragging = useRef(false);
  const totalMoved = useRef(0);
  const lastPos = useRef({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0 });
  const [position, setPosition] = useState({ x: -1, y: -1 });
  const [isSnapping, setIsSnapping] = useState(false);

  // Initialize position on mount
  useEffect(() => {
    if (position.x === -1 && position.y === -1) {
      const pos = { x: window.innerWidth - 60, y: window.innerHeight / 2 - 24 };
      setPosition(pos);
      onPositionChange?.(pos);
    }
  }, [position, onPositionChange]);

  // Report position changes
  useEffect(() => {
    if (position.x !== -1) onPositionChange?.(position);
  }, [position, onPositionChange]);

  const snapToEdge = useCallback((x: number, y: number) => {
    const btnSize = 48;
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Calculate distances to each edge
    const distLeft = x;
    const distRight = vw - x - btnSize;
    const distTop = y;
    const distBottom = vh - y - btnSize;
    const minDist = Math.min(distLeft, distRight, distTop, distBottom);

    let snapX = x;
    let snapY = y;

    if (minDist === distLeft) {
      snapX = margin;
    } else if (minDist === distRight) {
      snapX = vw - btnSize - margin;
    } else if (minDist === distTop) {
      snapY = margin;
    } else {
      snapY = vh - btnSize - margin;
    }

    // Clamp within viewport
    snapX = Math.max(margin, Math.min(snapX, vw - btnSize - margin));
    snapY = Math.max(margin, Math.min(snapY, vh - btnSize - margin));

    return { x: snapX, y: snapY };
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    isDragging.current = true;
    totalMoved.current = 0;
    lastPos.current = { x: e.clientX, y: e.clientY };
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    setIsSnapping(false);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }, [position]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    totalMoved.current += Math.abs(e.clientX - lastPos.current.x) + Math.abs(e.clientY - lastPos.current.y);
    lastPos.current = { x: e.clientX, y: e.clientY };
    const x = e.clientX - dragStart.current.x;
    const y = e.clientY - dragStart.current.y;
    setPosition({ x, y });
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);

    // Snap to nearest edge
    const snapped = snapToEdge(position.x, position.y);
    setIsSnapping(true);
    setPosition(snapped);

    // If barely moved (< 5px total), treat as click
    if (totalMoved.current < 5) {
      onClick();
    }
  }, [position, snapToEdge, onClick]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        const snapped = snapToEdge(prev.x, prev.y);
        return snapped;
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [snapToEdge]);

  if (position.x === -1 || isOpen) return null;

  return (
    <button
      ref={buttonRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`fixed z-9998 w-12 h-12 rounded-full flex items-center justify-center shadow-lg select-none touch-none
        ${isOpen
          ? "bg-accent text-white scale-110"
          : "bg-secondary-bg border border-border text-accent hover:bg-accent/20"
        }
        ${isSnapping ? "transition-all duration-300 ease-out" : ""}
      `}
      style={{
        left: position.x,
        top: position.y,
      }}
      title="Quick Actions"
    >
      <Zap className={`w-5 h-5 ${isOpen ? "animate-pulse" : ""}`} />
    </button>
  );
}
