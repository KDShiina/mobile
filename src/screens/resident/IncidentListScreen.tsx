import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, Card, EmptyState, Pill, Screen } from "@/components/ui";
import { useAuthRole } from "@/hooks/useAuthRole";
import { subscribeIncidents } from "@/lib/resident";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/config/firebase";
import type { Incident } from "@/types/resident";
import { useAppTheme } from "@/theme";

function statusLabel(s: Incident["status"]) {
  switch (s) {
    case "pending":
      return "Chờ xử lý";
    case "in_progress":
      return "Đang xử lý";
    case "resolved":
      return "Đã xử lý";
    default:
      return s;
  }
}

function statusTone(s: Incident["status"]) {
  switch (s) {
    case "pending":
      return "warning" as const;
    case "in_progress":
      return "info" as const;
    case "resolved":
      return "success" as const;
    default:
      return "neutral" as const;
  }
}

function statusIcon(s: Incident["status"]) {
  switch (s) {
    case "pending":
      return "time-outline";
    case "in_progress":
      return "sync-outline";
    case "resolved":
      return "checkmark-circle-outline";
    default:
      return "alert-circle-outline";
  }
}

export default function IncidentListScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [items, setItems] = useState<Incident[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Incident["status"] | "ALL">("ALL");

  useEffect(() => {
    let unsub: any;
    const run = async () => {
      const uid = profile?.uid || firebaseUser?.uid;
      if (!uid) return;
      try {
        const q = query(
          collection(db, "incidents"),
          where("createdByUid", "==", uid),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        const arr: Incident[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        setItems(arr);
      } catch {
        setItems([]);
      }
      try {
        unsub = subscribeIncidents(uid, (list) => setItems(list));
      } catch {}
    };
    run();
    return () => unsub && unsub();
  }, [profile?.uid, firebaseUser?.uid]);

  const filtered = useMemo(() => {
    if (filter === "ALL") return items || [];
    return (items || []).filter((i) => i.status === filter);
  }, [items, filter]);

  const statusCounts = useMemo(() => {
    const counts = { pending: 0, in_progress: 0, resolved: 0 };
    (items || []).forEach((i) => {
      if (i.status in counts) counts[i.status]++;
    });
    return counts;
  }, [items]);

  const onRefresh = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    setRefreshing(true);
    try {
      const q2 = query(
        collection(db, "incidents"),
        where("createdByUid", "==", uid),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q2);
      const arr: Incident[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setItems(arr);
    } finally {
      setRefreshing(false);
    }
  };

  const styles = createStyles(theme);

  if (!items) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      </View>
    );
  }

  return (
    <Screen
      title="Báo cáo sự cố"
      subtitle="Theo dõi trạng thái và cập nhật nhanh"
      scroll={false}
      actions={
        <AppButton
          title="Tạo mới"
          size="sm"
          onPress={() => navigation.navigate("IncidentCreate")}
        />
      }
    >
      {/* Stats Overview */}
      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.warning + "15" }]}>
            <Ionicons name="time-outline" size={24} color={theme.colors.warning} />
            <Text style={styles.statNumber}>{statusCounts.pending}</Text>
            <Text style={styles.statLabel}>Chờ xử lý</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.info + "15" }]}>
            <Ionicons name="sync-outline" size={24} color={theme.colors.info} />
            <Text style={styles.statNumber}>{statusCounts.in_progress}</Text>
            <Text style={styles.statLabel}>Đang xử lý</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.success + "15" }]}>
            <Ionicons name="checkmark-circle-outline" size={24} color={theme.colors.success} />
            <Text style={styles.statNumber}>{statusCounts.resolved}</Text>
            <Text style={styles.statLabel}>Đã xử lý</Text>
          </View>
        </View>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <Text style={styles.filterTitle}>Bộ lọc</Text>
        <View style={styles.filterRow}>
          {(["ALL", "pending", "in_progress", "resolved"] as const).map((s) => {
            const count =
              s === "ALL" ? items.length : statusCounts[s as keyof typeof statusCounts] || 0;
            const active = filter === s;
            const tone = s === "ALL" ? "primary" : statusTone(s as Incident["status"]);
            const icon = s === "ALL" ? "apps-outline" : statusIcon(s as Incident["status"]);
            const themeColor =
              tone === "neutral"
                ? theme.colors.primary
                : theme.colors[tone as keyof typeof theme.colors];

            return (
              <TouchableOpacity
                key={s}
                onPress={() => setFilter(s as any)}
                activeOpacity={0.7}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                  active && {
                    backgroundColor: themeColor + "20",
                    borderColor: themeColor,
                  },
                ]}
              >
                <Ionicons
                  name={icon as any}
                  size={16}
                  color={active ? themeColor : theme.colors.textMuted}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                    active && {
                      color: themeColor,
                    },
                  ]}
                >
                  {s === "ALL" ? "Tất cả" : statusLabel(s as any)}
                </Text>
                <View
                  style={[
                    styles.filterChipBadge,
                    active && {
                      backgroundColor: themeColor,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipBadgeText,
                      active && styles.filterChipBadgeTextActive,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Incident List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) => {
          const tone = statusTone(item.status);
          const icon = statusIcon(item.status);
          const colorKey = tone === "neutral" ? "primary" : tone;

          return (
            <TouchableOpacity
              onPress={() => navigation.navigate("IncidentDetail", { id: item.id })}
              activeOpacity={0.7}
            >
              <View style={styles.incidentCard}>
                {/* Status Indicator */}
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: theme.colors[colorKey as keyof typeof theme.colors] },
                  ]}
                />

                <View style={styles.cardContent}>
                  {/* Header */}
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.iconContainer,
                        {
                          backgroundColor:
                            theme.colors[colorKey as keyof typeof theme.colors] + "15",
                        },
                      ]}
                    >
                      <Ionicons
                        name={icon as any}
                        size={20}
                        color={theme.colors[colorKey as keyof typeof theme.colors]}
                      />
                      <Ionicons
                        name={icon as any}
                        size={20}
                        color={theme.colors[tone === "neutral" ? "primary" : tone]}
                      />
                    </View>
                    <View style={styles.cardHeaderText}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.title || "Sự cố"}
                      </Text>
                      <Pill label={statusLabel(item.status)} tone={tone} />
                    </View>
                  </View>
                  {/* Description */}
                  <Text style={styles.cardDescription} numberOfLines={2}>
                    {item.description || "Không có mô tả"}
                  </Text>
                  {/* Footer */}
                  <View style={styles.cardFooter}>
                    <View style={styles.footerItem}>
                      <Ionicons
                        name="calendar-outline"
                        size={14}
                        color={theme.colors.textMuted}
                      />
                      <Text style={styles.footerText}>
                        {new Date(
                          (item as any).updatedAt || item.createdAt || Date.now()
                        ).toLocaleDateString("vi-VN")}
                      </Text>
                    </View>
                    <View style={styles.footerDivider} />
                    <View style={styles.footerItem}>
                      <Ionicons
                        name="image-outline"
                        size={14}
                        color={theme.colors.textMuted}
                      />
                      <Text style={styles.footerText}>
                        {item.images?.length || 0} ảnh
                      </Text>
                    </View>
                    <View style={styles.footerDivider} />
                    <View style={styles.footerItem}>
                      <Ionicons
                        name="chevron-forward"
                        size={14}
                        color={theme.colors.textMuted}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Card>
              <EmptyState
                title="Chưa có báo cáo"
                message="Tạo mới một báo cáo để Ban quản lý hỗ trợ bạn."
                action={
                  <AppButton
                    title="Tạo báo cáo"
                    onPress={() => navigation.navigate("IncidentCreate")}
                  />
                }
                icon={
                  <Ionicons
                    name="document-text-outline"
                    size={64}
                    color={theme.colors.textMuted}
                  />
                }
              />
            </Card>
          </View>
        )}
      />
    </Screen>
  );
}

const createStyles = (theme: any) =>
  StyleSheet.create({
    loadingContainer: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    loadingContent: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    loadingText: {
      marginTop: 16,
      fontSize: 15,
      color: theme.colors.textMuted,
      fontWeight: "500",
    },

    // 👇 cho block stats xích xuống khỏi header 1 đoạn
    statsContainer: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      marginTop: 8,
    },

    statsRow: {
      flexDirection: "row",
      gap: 12,
    },
    statCard: {
      flex: 1,
      padding: 16,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    statNumber: {
      fontSize: 24,
      fontWeight: "700",
      color: theme.colors.text,
      marginTop: 8,
    },
    statLabel: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: 4,
      fontWeight: "500",
    },
    filterContainer: {
      paddingHorizontal: 16,
      paddingBottom: 12,
    },
    filterTitle: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.textMuted,
      marginBottom: 10,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    filterRow: {
      flexDirection: "row",
      gap: 8,
      flexWrap: "wrap",
    },
    filterChip: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 20,
      backgroundColor: theme.colors.surface,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      gap: 6,
    },
    filterChipActive: {
      borderWidth: 1.5,
    },
    filterChipText: {
      fontSize: 13,
      fontWeight: "500",
      color: theme.colors.textMuted,
    },
    filterChipTextActive: {
      fontWeight: "600",
    },
    filterChipBadge: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: theme.colors.border,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 6,
    },
    filterChipBadgeText: {
      fontSize: 11,
      fontWeight: "700",
      color: theme.colors.textMuted,
    },
    filterChipBadgeTextActive: {
      color: "#FFFFFF",
    },
    listContent: {
      paddingHorizontal: 16,
      paddingBottom: 24,
      gap: 12,
    },
    incidentCard: {
      flexDirection: "row",
      backgroundColor: theme.colors.surface,
      borderRadius: 16,
      overflow: "hidden",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    statusIndicator: {
      width: 4,
    },
    cardContent: {
      flex: 1,
      padding: 16,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 12,
    },
    cardHeaderLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      flex: 1,
    },
    iconContainer: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    cardHeaderText: {
      flex: 1,
      gap: 6,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: theme.colors.text,
    },
    cardDescription: {
      fontSize: 14,
      color: theme.colors.textMuted,
      lineHeight: 20,
      marginBottom: 12,
    },
    cardFooter: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    footerItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    footerText: {
      fontSize: 12,
      color: theme.colors.textMuted,
      fontWeight: "500",
    },
    footerDivider: {
      width: 1,
      height: 12,
      backgroundColor: theme.colors.border,
      marginHorizontal: 12,
    },
    emptyContainer: {
      paddingTop: 24,
    },
  });
