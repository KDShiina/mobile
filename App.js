import React, { useEffect } from "react";
import { NavigationContainer, DefaultTheme as NavDefaultTheme, DarkTheme as NavDarkTheme } from "@react-navigation/native";
import RootNavigator from "@/navigation/RootNavigator";
import { ThemeProvider, useAppTheme } from "@/theme";

export default function App() {
  useEffect(() => {
    // Configure foreground notification behavior if expo-notifications is available
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const Notifications = require('expo-notifications');
      Notifications.setNotificationHandler?.({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
    } catch {}
  }, []);

  function AppNav() {
    const { mode } = useAppTheme();
    const navTheme = mode === 'dark' ? NavDarkTheme : NavDefaultTheme;
    return (
      <NavigationContainer theme={navTheme}>
        <RootNavigator />
      </NavigationContainer>
    );
  }
  return (
    <ThemeProvider>
      <AppNav />
    </ThemeProvider>
  );
}
