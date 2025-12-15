"use client";

interface ColorPickerProps {
  value: string | null;
  onChange: (color: string | null) => void;
}

const HIGHLIGHT_COLORS = [
  { name: "None", value: null },
  { name: "Purple", value: "#784bb3" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#10b981" },
  { name: "Yellow", value: "#f59e0b" },
  { name: "Red", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
];

export default function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex items-center gap-2">
      {HIGHLIGHT_COLORS.map((color) => (
        <button
          key={color.name}
          type="button"
          onClick={() => onChange(color.value)}
          className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
            value === color.value ? "ring-2 ring-offset-2 ring-offset-secondary-bg ring-accent" : ""
          }`}
          style={{
            backgroundColor: color.value || "transparent",
            borderColor: color.value ? color.value : "#4a4356",
          }}
          title={color.name}
        />
      ))}
    </div>
  );
}
