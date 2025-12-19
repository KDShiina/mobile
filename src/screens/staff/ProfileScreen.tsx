import React from "react";
import { Text } from "react-native";
import { Screen, Card } from "@/components/ui";

export default function StaffProfileScreen() {
  return (
    <Screen title="Tài khoản nhân viên" subtitle="Thông tin cơ bản">
      <Card>
        <Text>Quản lý thông tin và công việc của bạn tại đây.</Text>
      </Card>
    </Screen>
  );
}
