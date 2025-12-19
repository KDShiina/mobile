import React from "react";
import { Text } from "react-native";
import LogoutButton from "@/components/LogoutButton";
import { Screen, Card } from "@/components/ui";

export default function SettingsScreen() {
  return (
    <Screen title="Cài đặt" subtitle="Quản trị hệ thống">
      <Card>
        <Text>Điều chỉnh cấu hình hệ thống và phiên đăng nhập.</Text>
        <LogoutButton />
      </Card>
    </Screen>
  );
}
