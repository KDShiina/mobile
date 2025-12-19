import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, RefreshControl, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, Card, EmptyState, Pill, Screen } from "@/components/ui";
import { useAuthRole } from "@/hooks/useAuthRole";
import { subscribeAllNotifications, updateNotification } from "@/lib/notifications";
import type { AppNotification } from "@/types/notification";
import { useAppTheme } from "@/theme";

export default function NotificationsListScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile } = useAuthRole();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const unsub = subscribeAllNotifications((list) => setItems(list));
    return unsub;
  }, []);

  const publishedCount = useMemo(() => (items || []).filter((x) => x.published).length, [items]);

  const onTogglePublish = async (item: AppNotification) => {
    await updateNotification(item.id, { published: !item.published });
  };

  if (!items) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <Screen
      title="Thông báo (Admin)"
      subtitle={`${publishedCount}/${items.length} đã xuất bản`}
      scroll={false}
      actions={<AppButton title="Tạo" size="sm" onPress={() => navigation.navigate("NotificationCreate")} />}
    >
      <Card>
        {items.length === 0 ? (
          <EmptyState title="Chưa có thông báo" />
        ) : (
          items.map((it) => (
            <Card
              key={it.id}
              title={it.title}
              subtitle={new Date(it.createdAt || Date.now()).toLocaleString("vi-VN")}
              right={<Pill label={it.published ? "Đang gửi" : "Nháp"} tone={it.published ? "success" : "neutral"} />}
              style={{ marginBottom: 10 }}
            >
              <Text style={{ color: theme.colors.textMuted, marginBottom: 10 }}>{it.message}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: theme.colors.textMuted }}>Đối tượng: {it.audience}</Text>
                <TouchableOpacity onPress={() => onTogglePublish(it)}>
                  <Text style={{ color: theme.colors.primary, fontWeight: "700" }}>
                    {it.published ? "Tạm dừng" : "Xuất bản"}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </Card>
    </Screen>
  );
}
