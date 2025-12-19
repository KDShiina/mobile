import React from "react";
import { Text } from "react-native";
import { Screen, Card, AppButton } from "@/components/ui";
import LogoutButton from "@/components/LogoutButton";
import { signOutUser } from "../../lib/auth";

export default function HomeScreen() {
  return (
    <Screen title="Bảng điều khiển" subtitle="Khu vực quản trị">
      <Card title="Tóm tắt nhanh">
        <Text>Quản lý cư dân, thông báo và hóa đơn trong cùng một nơi.</Text>
        <AppButton title="Đăng xuất" variant="secondary" onPress={signOutUser} style={{ marginTop: 12 }} />
      </Card>
      <LogoutButton />
    </Screen>
  );
}
