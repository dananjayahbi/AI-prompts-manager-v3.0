"use client";

import { useState, useRef, useEffect } from "react";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import { Smile } from "lucide-react";

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  buttonClassName?: string;
}

export default function EmojiPicker({ onEmojiSelect, buttonClassName }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        pickerRef.current && !pickerRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={buttonClassName || "p-1.5 rounded hover:bg-border/50 text-text-muted hover:text-text-primary transition-colors"}
        title="Add emoji"
      >
        <Smile className="w-4 h-4" />
      </button>
      {isOpen && (
        <div ref={pickerRef} className="absolute z-50 top-full mt-1 right-0">
          <Picker
            data={data}
            onEmojiSelect={(emoji: { native: string }) => {
              onEmojiSelect(emoji.native);
              setIsOpen(false);
            }}
            theme="dark"
            previewPosition="none"
            skinTonePosition="search"
            maxFrequentRows={1}
            perLine={8}
          />
        </div>
      )}
    </div>
  );
}
