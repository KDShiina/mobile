import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, Card, EmptyState, Pill, Screen } from "@/components/ui";
import { useAuthRole } from "@/hooks/useAuthRole";
import { subscribeFeedback } from "@/lib/resident";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/config/firebase";
import type { Feedback } from "@/types/resident";
import { useAppTheme } from "@/theme";

function statusLabel(s: Feedback["status"]) {
  return s === "open" ? "Đang xử lý" : "Hoàn thành";
}

function statusTone(s: Feedback["status"]) {
  return s === "open" ? ("info" as const) : ("success" as const);
}

function toDateSafe(v: unknown): Date {
  if (typeof v === "number") return new Date(v);
  const anyV: any = v as any;
  if (anyV && typeof anyV.toDate === "function") {
    try {
      return anyV.toDate();
    } catch {}
  }
  return new Date();
}

export default function FeedbackListScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Feedback["status"] | "ALL">("ALL");

  useEffect(() => {
    let unsub: any;
    const run = async () => {
      const uid = profile?.uid || firebaseUser?.uid;
      if (!uid) return;
      try {
        const q = query(collection(db, "feedback"), where("createdByUid", "==", uid), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        const arr: Feedback[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setItems(arr);
      } catch {
        setItems([]);
      }
      try {
        unsub = subscribeFeedback(uid, (list) => setItems(list));
      } catch {}
    };
    run();
    return () => unsub && unsub();
  }, [profile?.uid, firebaseUser?.uid]);

  const filtered = useMemo(() => {
    if (filter === "ALL") return items || [];
    return (items || []).filter((f) => f.status === filter);
  }, [items, filter]);

  const stats = useMemo(() => {
    const open = (items || []).filter((i) => i.status === "open").length;
    const closed = (items || []).filter((i) => i.status === "closed").length;
    return { open, closed, total: items?.length || 0 };
  }, [items]);

  const onRefresh = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    setRefreshing(true);
    try {
      const q2 = query(collection(db, "feedback"), where("createdByUid", "==", uid), orderBy("createdAt", "desc"));
      const snap = await getDocs(q2);
      const arr: Feedback[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setItems(arr);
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
      title="Góp ý"
      subtitle="Theo dõi phản hồi từ Ban quản lý"
      scroll={false}
      actions={
        <AppButton
          title="Tạo góp ý"
          size="sm"
          onPress={() => navigation.navigate("FeedbackCreate")}
        />
      }
    >
      <Card spacing="sm" style={{ borderRadius: 10, padding: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Stat label="Đang xử lý" value={stats.open} color={theme.colors.info} />
          <Stat label="Hoàn thành" value={stats.closed} color={theme.colors.success} />
          <Stat label="Tổng" value={stats.total} color={theme.colors.text} />
        </View>
      </Card>

      <Card spacing="sm" style={{ borderRadius: 10, padding: 10 }}>
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {(["ALL", "open", "closed"] as const).map((s) => {
            const active = filter === s;
            const label = s === "ALL" ? "Tất cả" : statusLabel(s as Feedback["status"]);
            const tone = s === "ALL" ? "neutral" : statusTone(s as Feedback["status"]);
            return (
              <TouchableOpacity key={s} onPress={() => setFilter(s as any)} activeOpacity={0.85}>
                <Pill label={label} tone={active ? tone : "neutral"} />
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20, gap: 10 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
        renderItem={({ item }) => {
          const tone = statusTone(item.status);
          return (
            <TouchableOpacity onPress={() => navigation.navigate("FeedbackDetail", { id: item.id })} activeOpacity={0.9}>
              <Card spacing="sm" style={{ borderRadius: 10, padding: 10 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: theme.colors.text }} numberOfLines={2}>
                      {item.message}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, marginTop: 4, fontSize: 12 }}>
                      {toDateSafe(item.createdAt).toLocaleDateString("vi-VN")}
                    </Text>
                  </View>
                  <Pill label={statusLabel(item.status)} tone={tone} />
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <Ionicons name="chatbubbles-outline" size={12} color={theme.colors.textMuted} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>{item.responses?.length || 0} phản hồi</Text>
                  {item.anonymous ? (
                    <>
                      <Ionicons name="lock-closed-outline" size={12} color={theme.colors.textMuted} />
                      <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>Ẩn danh</Text>
                    </>
                  ) : null}
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={() => (
          <Card>
            <EmptyState
              title="Chưa có góp ý"
              message="Đóng góp ý kiến để cải thiện trải nghiệm sống."
              action={<AppButton title="Tạo góp ý" onPress={() => navigation.navigate("FeedbackCreate")} />}
              icon={<Ionicons name="chatbubbles-outline" size={48} color={theme.colors.textMuted} />}
            />
          </Card>
        )}
      />
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ flex: 1, padding: 10, borderRadius: 10, backgroundColor: "#F6F8FB" }}>
      <Text style={{ color, fontSize: 18, fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: "#6B7280", marginTop: 2, fontSize: 12 }}>{label}</Text>
    </View>
  );
}
