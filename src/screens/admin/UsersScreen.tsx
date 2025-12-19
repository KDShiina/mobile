import React from "react";
import { Text } from "react-native";
import { Screen, Card } from "@/components/ui";

export default function UsersScreen() {
  return (
    <Screen title="Người dùng" subtitle="Quản lý tài khoản">
      <Card>
        <Text>Danh sách người dùng sẽ hiển thị tại đây.</Text>
      </Card>
    </Screen>
  );
}
