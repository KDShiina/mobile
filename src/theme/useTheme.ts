import { theme } from "./index";

export function useTheme() {
  return theme;
}

export type UseTheme = typeof useTheme;
