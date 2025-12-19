import React from "react";
import { Text } from "react-native";
import { Screen, Card } from "@/components/ui";

export default function TicketsScreen() {
  return (
    <Screen title="Phiếu công việc" subtitle="Theo dõi xử lý">
      <Card>
        <Text>Phiếu công việc sẽ được cập nhật sau.</Text>
      </Card>
    </Screen>
  );
}
