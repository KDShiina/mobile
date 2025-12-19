import React, { createContext, useContext, useMemo, useState } from "react";
import { palette, gradients } from "./colors";
import { spacing, radius } from "./spacing";
import { typography } from "./typography";
import { shadows } from "./shadows";

export type ThemeMode = "light" | "dark";

const lightColors = {
  background: palette.sand,
  surface: palette.white,
  border: palette.mist,
  text: palette.graphite,
  textMuted: "#6B7280",
  primary: palette.gold,
  primaryAlt: "#1D4ED8",
  accent: palette.teal,
  success: "#16A34A",
  warning: palette.amber,
  danger: palette.rose,
  info: palette.sky,
};

const darkColors = {
  background: "#0B1220",
  surface: "#0F172A",
  border: "#1F2937",
  text: "#E5E7EB",
  textMuted: "#9CA3AF",
  primary: palette.gold,
  primaryAlt: "#60A5FA",
  accent: palette.teal,
  success: "#34D399",
  warning: "#FBBF24",
  danger: "#F87171",
  info: "#60A5FA",
};

const base = { palette, gradients, spacing, radius, typography, shadows } as const;

// Mutable singleton to preserve backward compatibility with `import { theme }`
export const theme = {
  ...base,
  mode: "light" as ThemeMode,
  colors: lightColors,
};

export type Theme = typeof theme;

export function setThemeMode(mode: ThemeMode) {
  theme.mode = mode;
  theme.colors = mode === "dark" ? darkColors : lightColors;
}

type ThemeCtx = { mode: ThemeMode; setMode: (m: ThemeMode) => void };
const ThemeContext = createContext<ThemeCtx>({ mode: "light", setMode: () => {} });

export function ThemeProvider({ children, initialMode }: { children: React.ReactNode; initialMode?: ThemeMode }) {
  const [mode, setModeState] = useState<ThemeMode>(initialMode || theme.mode);
  const setMode = (m: ThemeMode) => {
    setThemeMode(m);
    setModeState(m);
  };
  // ensure singleton theme object colors match context
  setThemeMode(mode);
  const value = useMemo(() => ({ mode, setMode }), [mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  return { theme, mode: ctx.mode, setMode: ctx.setMode } as const;
}
