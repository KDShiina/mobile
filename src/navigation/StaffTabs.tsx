import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";
import TasksScreen from "@/screens/staff/TasksScreen";
import TicketsScreen from "@/screens/staff/TicketsScreen";
import StaffProfileScreen from "@/screens/staff/ProfileScreen";

const Tab = createBottomTabNavigator();

export default function StaffTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = "list-outline";
          if (route.name === "Tasks") icon = focused ? "list" : "list-outline";
          else if (route.name === "Tickets") icon = focused ? "document-text" : "document-text-outline";
          else if (route.name === "StaffProfile") icon = focused ? "person" : "person-outline";
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Tasks" component={TasksScreen} options={{ title: "Công việc" }} />
      <Tab.Screen name="Tickets" component={TicketsScreen} options={{ title: "Phiếu" }} />
      <Tab.Screen name="StaffProfile" component={StaffProfileScreen} options={{ title: "Tài khoản" }} />
    </Tab.Navigator>
  );
}
