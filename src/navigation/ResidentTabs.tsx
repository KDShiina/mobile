import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAppTheme } from "@/theme";
import ResidentHomeScreen from "@/screens/resident/HomeScreen";
import ResidentProfileScreen from "@/screens/resident/ProfileScreen";
import ProfileEditScreen from "@/screens/resident/ProfileEditScreen";
import HouseholdScreen from "@/screens/resident/HouseholdScreen";
import HouseholdDetailScreen from "@/screens/resident/HouseholdDetailScreen";
import MemberDetailScreen from "@/screens/resident/MemberDetailScreen";
import IncidentListScreen from "@/screens/resident/IncidentListScreen";
import IncidentCreateScreen from "@/screens/resident/IncidentCreateScreen";
import IncidentDetailScreen from "@/screens/resident/IncidentDetailScreen";
import FeedbackListScreen from "@/screens/resident/FeedbackListScreen";
import FeedbackCreateScreen from "@/screens/resident/FeedbackCreateScreen";
import FeedbackDetailScreen from "@/screens/resident/FeedbackDetailScreen";
import ReportsScreen from "@/screens/resident/ReportsScreen";
import InvoicesListScreen from "@/screens/resident/InvoicesListScreen";
import InvoiceDetailScreen from "@/screens/resident/InvoiceDetailScreen";
import InvoiceEInvoiceScreen from "@/screens/resident/InvoiceEInvoiceScreen";
import ResidentNotificationsListScreen from "@/screens/resident/NotificationsListScreen";
import VisitorsListScreen from "@/screens/resident/VisitorsListScreen";
import VisitorRegisterScreen from "@/screens/resident/VisitorRegisterScreen";
import VisitorQRScreen from "@/screens/resident/VisitorQRScreen";
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ReportsStack() {
  const { theme } = useAppTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="ReportsHome" component={ReportsScreen} />
      <Stack.Screen name="IncidentCreate" component={IncidentCreateScreen} />
      <Stack.Screen name="IncidentDetail" component={IncidentDetailScreen} />
      <Stack.Screen name="FeedbackCreate" component={FeedbackCreateScreen} />
      <Stack.Screen name="FeedbackDetail" component={FeedbackDetailScreen} />
      <Stack.Screen name="VisitorQR" component={VisitorQRScreen} />
    </Stack.Navigator>
  );
}

function InvoicesStack() {
  const { theme } = useAppTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="InvoicesList" component={InvoicesListScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="InvoiceEInvoice" component={InvoiceEInvoiceScreen} />
    </Stack.Navigator>
  );
}

export default function ResidentTabs() {
  const { theme } = useAppTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primaryAlt,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = "home-outline";
          if (route.name === "ResidentHome") icon = focused ? "home" : "home-outline";
          else if (route.name === "Household") icon = focused ? "people" : "people-outline";
          else if (route.name === "Reports") icon = focused ? "alert-circle" : "alert-circle-outline";
          else if (route.name === "Notifications") icon = focused ? "notifications" : "notifications-outline";
          else if (route.name === "Invoices") icon = focused ? "card" : "card-outline";
          else if (route.name === "ResidentProfile") icon = focused ? "person" : "person-outline";
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="ResidentHome" component={ResidentHomeScreen} options={{ title: "Trang chủ" }} />
      <Tab.Screen name="Household" component={HouseholdStack} options={{ title: "Hộ gia đình" }} />
      <Tab.Screen name="Reports" component={ReportsStack} options={{ title: "Báo cáo" }} />
      <Tab.Screen name="Notifications" component={ResidentNotificationsListScreen} options={{ title: "Thông báo" }} />
      <Tab.Screen name="Invoices" component={InvoicesStack} options={{ title: "Hóa đơn" }} />
      <Tab.Screen name="ResidentProfile" component={ProfileStack} options={{ title: "Tài khoản" }} />
    </Tab.Navigator>
  );
}

function HouseholdStack() {
  const { theme } = useAppTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="HouseholdList" component={HouseholdScreen} />
      <Stack.Screen name="HouseholdDetail" component={HouseholdDetailScreen} />
      <Stack.Screen name="MemberDetail" component={MemberDetailScreen} />
      <Stack.Screen name="VisitorsList" component={VisitorsListScreen} />
      <Stack.Screen name="VisitorRegister" component={VisitorRegisterScreen} />
    </Stack.Navigator>
  );
}
function ProfileStack() {
  const { theme } = useAppTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="ProfileHome" component={ResidentProfileScreen} />
      <Stack.Screen name="ProfileEdit" component={ProfileEditScreen} />
    </Stack.Navigator>
  );
}










