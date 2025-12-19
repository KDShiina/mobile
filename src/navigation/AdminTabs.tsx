import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";
import AdminHomeScreen from "@/screens/admin/HomeScreen";
import DashboardScreen from "@/screens/admin/DashboardScreen";
import UsersScreen from "@/screens/admin/UsersScreen";
import SettingsScreen from "@/screens/admin/SettingsScreen";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import NotificationsListScreen from "@/screens/admin/NotificationsListScreen";
import NotificationCreateScreen from "@/screens/admin/NotificationCreateScreen";
import { theme } from "@/theme";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function NotificationsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="NotificationsList" component={NotificationsListScreen} />
      <Stack.Screen name="NotificationCreate" component={NotificationCreateScreen} />
    </Stack.Navigator>
  );
}

export default function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primaryAlt,
        tabBarInactiveTintColor: '#6B7280',
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = "grid-outline";
          if (route.name === "Dashboard") icon = focused ? "grid" : "grid-outline";
          else if (route.name === "AdminHome") icon = focused ? "home" : "home-outline";
          else if (route.name === "Users") icon = focused ? "people" : "people-outline";
          else if (route.name === "AdminSettings") icon = focused ? "settings" : "settings-outline";
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: "Bảng điều khiển" }} />
      <Tab.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: "Trang Admin" }} />
      <Tab.Screen name="Users" component={UsersScreen} options={{ title: "Người dùng" }} />
      <Tab.Screen name="Notifications" component={NotificationsStack} options={{ title: "Thông báo" }} />
      <Tab.Screen name="AdminSettings" component={SettingsScreen} options={{ title: "Cài đặt" }} />
    </Tab.Navigator>
  );
}
