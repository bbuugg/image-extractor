export type ImageInfo = {
  url: string;
  width: number;
  height: number;
  format: string;
  size: number | null;
  colorName: string | null;
  colorHex: string | null;
};

export const COLOR_BUCKETS = [
  { name: "Red", r: 255, g: 0, b: 0, hex: "#ef4444" },
  { name: "Green", r: 0, g: 255, b: 0, hex: "#22c55e" },
  { name: "Blue", r: 0, g: 0, b: 255, hex: "#3b82f6" },
  { name: "Yellow", r: 255, g: 255, b: 0, hex: "#eab308" },
  { name: "Orange", r: 255, g: 165, b: 0, hex: "#f97316" },
  { name: "Purple", r: 128, g: 0, b: 128, hex: "#a855f7" },
  { name: "Pink", r: 255, g: 192, b: 203, hex: "#ec4899" },
  { name: "Brown", r: 165, g: 42, b: 42, hex: "#8b4513" },
  { name: "Black", r: 0, g: 0, b: 0, hex: "#000000" },
  { name: "White", r: 255, g: 255, b: 255, hex: "#ffffff" },
  { name: "Gray", r: 128, g: 128, b: 128, hex: "#6b7280" },
];
