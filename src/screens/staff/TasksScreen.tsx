import React from "react";
import { Text } from "react-native";
import { Screen, Card } from "@/components/ui";

export default function TasksScreen() {
  return (
    <Screen title="Công việc" subtitle="Danh sách nhiệm vụ">
      <Card>
        <Text>Nhiệm vụ của nhân viên sẽ hiển thị tại đây.</Text>
      </Card>
    </Screen>
  );
}
