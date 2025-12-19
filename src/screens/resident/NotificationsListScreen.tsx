import React, { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, Card, EmptyState, Pill, Screen } from "@/components/ui";
import { subscribePublishedAll } from "@/lib/notifications";
import type { AppNotification } from "@/types/notification";
import { useAppTheme } from "@/theme";
import { getSeenIds, addSeenId } from "@/lib/localStore";
import * as Linking from "expo-linking";

export default function ResidentNotificationsListScreen() {
  const { theme } = useAppTheme();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(new Set());

  useEffect(() => {
    let unsub: any;
    (async () => {
      setSeen(await getSeenIds());
      unsub = subscribePublishedAll((list) => setItems(list));
    })();
    return () => unsub && unsub();
  }, []);

  const upcoming = useMemo(() => (items || []).filter((n) => (n.scheduledAt ?? 0) > Date.now()).length, [items]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // live subscription keeps fresh
    } finally {
      setRefreshing(false);
    }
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
      title="Thông báo"
      subtitle={upcoming > 0 ? `${upcoming} thông báo sắp tới` : "Tin mới từ Ban quản lý"}
      scroll={false}
    >
      <FlatList
        data={items}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
        renderItem={({ item }) => {
          const unread = !seen.has(item.id);
          const scheduledStr = item.scheduledAt ? new Date(item.scheduledAt).toLocaleString("vi-VN") : "Ngay lập tức";
          return (
            <TouchableOpacity
              onPress={async () => {
                if (unread) {
                  await addSeenId(item.id);
                  setSeen(new Set([...(seen || new Set()), item.id]));
                }
              }}
              activeOpacity={0.85}
            >
              <Card
                title={item.title}
                subtitle={scheduledStr}
                right={unread ? <Pill label="Mới" tone="info" /> : null}
              >
                <Text style={{ color: theme.colors.textMuted, lineHeight: 20 }}>{item.message}</Text>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
                  <Text style={{ color: theme.colors.textMuted }}>Đối tượng: {item.audience}</Text>
                  {item.link ? (
                    <AppButton title="Mở" size="sm" variant="outline" onPress={() => Linking.openURL(item.link!)} />
                  ) : null}
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={() => (
          <Card>
            <EmptyState
              title="Chưa có thông báo"
              message="Bạn sẽ thấy thông báo từ Ban quản lý tại đây."
              icon={<Ionicons name="notifications-off-outline" size={48} color={theme.colors.textMuted} />}
            />
          </Card>
        )}
      />
    </Screen>
  );
}
