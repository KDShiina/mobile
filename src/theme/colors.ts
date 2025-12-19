export const palette = {
  // Neutral
  white: "#FFFFFF",
  sand: "#F6F8FB",
  mist: "#E5E7EB",
  graphite: "#0F172A",
  // Brand
  navy: "#0F172A",
  gold: "#2563EB", // kept key for compatibility, now bright azure
  teal: "#22C55E",
  sky: "#0EA5E9",
  amber: "#F59E0B",
  rose: "#EF4444",
};

export const gradients = {
  hero: ["#1E3A8A", palette.gold] as [string, string],
  primary: ["#1D4ED8", palette.gold] as [string, string],
  accent: [palette.teal, palette.sky] as [string, string],
  info: ["#0EA5E9", "#38BDF8"] as [string, string],
  success: ["#16A34A", "#22C55E"] as [string, string],
};

export type Palette = typeof palette;
