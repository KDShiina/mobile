export const typography = {
  fonts: {
    regular: "System",
    medium: "System",
    bold: "System",
  },
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
  },
  weight: {
    regular: "400" as const,
    medium: "600" as const,
    bold: "700" as const,
    extrabold: "800" as const,
  },
};

export type Typography = typeof typography;
