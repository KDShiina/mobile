import { Platform } from "react-native";
import { palette } from "./colors";

export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: palette.navy,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 14,
    },
    android: { elevation: 4 },
    default: {},
  }),
};

export type Shadows = typeof shadows;
