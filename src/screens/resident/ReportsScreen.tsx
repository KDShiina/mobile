import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from "react-native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { subscribeIncidents, subscribeFeedback } from "@/lib/resident";
import type { Incident, Feedback } from "@/types/resident";
import { useAppTheme, theme } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";

type TabType = "INCIDENT" | "FEEDBACK";

function toDateSafe(v: unknown): Date {
  if (typeof v === 'number') return new Date(v);
  const anyV: any = v as any;
  if (anyV && typeof anyV.toDate === 'function') {
    try { return anyV.toDate(); } catch {}
  }
  return new Date();
}

function incidentStatusLabel(s: Incident["status"]) {
  switch (s) {
    case "pending": return "Chờ";
    case "in_progress": return "Xử lý";
    case "resolved": return "Xong";
    default: return s;
  }
}

function incidentStatusIcon(s: Incident["status"]) {
  switch (s) {
    case "pending": return "time-outline";
    case "in_progress": return "sync-outline";
    case "resolved": return "checkmark-circle-outline";
    default: return "alert-circle-outline";
  }
}

function incidentStatusColor(s: Incident["status"]) {
  switch (s) {
    case "pending": return theme.colors.warning;
    case "in_progress": return theme.colors.info;
    case "resolved": return theme.colors.success;
    default: return "#8E8E93";
  }
}

function feedbackStatusLabel(s: Feedback["status"]) {
  return s === "open" ? "Mở" : "Đóng";
}
function feedbackStatusIcon(s: Feedback["status"]) {
  return s === "open" ? "chatbubble-ellipses-outline" : "checkmark-done-outline";
}
function feedbackStatusColor(s: Feedback["status"]) {
  return s === "open" ? theme.colors.info : theme.colors.success;
}

export default function ReportsScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [tab, setTab] = useState<TabType>("INCIDENT");
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const uid = profile?.uid || firebaseUser?.uid;

  useEffect(() => {
    if (!uid) return;
    const unsubInc = subscribeIncidents(uid, setIncidents);
    const unsubFb = subscribeFeedback(uid, setFeedback);
    return () => { unsubInc && unsubInc(); unsubFb && unsubFb(); };
  }, [uid]);

  const [incidentFilter, setIncidentFilter] = useState<Incident["status"] | "ALL">("ALL");
  const [feedbackFilter, setFeedbackFilter] = useState<Feedback["status"] | "ALL">("ALL");

  const incidentFiltered = useMemo(() => {
    if (incidentFilter === "ALL") return incidents || [];
    return (incidents || []).filter((i) => i.status === incidentFilter);
  }, [incidents, incidentFilter]);

  const feedbackFiltered = useMemo(() => {
    if (feedbackFilter === "ALL") return feedback || [];
    return (feedback || []).filter((f) => f.status === feedbackFilter);
  }, [feedback, feedbackFilter]);

  const incidentCounts = useMemo(() => {
    const counts = { pending: 0, in_progress: 0, resolved: 0 };
    (incidents || []).forEach((i) => {
      if (i.status in counts) counts[i.status]++;
    });
    return counts;
  }, [incidents]);

  const feedbackCounts = useMemo(() => {
    const counts = { open: 0, closed: 0 };
    (feedback || []).forEach((f) => {
      if (f.status in counts) counts[f.status]++;
    });
    return counts;
  }, [feedback]);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 400);
  };

  const onCreate = () => {
    if (tab === "INCIDENT") navigation.navigate("IncidentCreate");
    else navigation.navigate("FeedbackCreate");
  };

  const listData = tab === "INCIDENT" ? incidentFiltered : feedbackFiltered;

  if (!incidents && !feedback) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tab Selector */}
      <View style={styles.header}>
        <View style={styles.tabRow}>
          {(["INCIDENT", "FEEDBACK"] as const).map((t) => {
            const active = tab === t;
            return (
              <TouchableOpacity 
                key={t} 
                style={[styles.tabBtn, active && styles.tabBtnActive]} 
                onPress={() => setTab(t)}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t === "INCIDENT" ? "Sự cố" : "Góp ý"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={onCreate} activeOpacity={0.8}>
          <Ionicons name="add" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      {tab === "INCIDENT" ? (
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.warning + "10" }]}>
            <Ionicons name="time-outline" size={14} color={theme.colors.warning} />
            <Text style={styles.statNum}>{incidentCounts.pending}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.info + "10" }]}>
            <Ionicons name="sync-outline" size={14} color={theme.colors.info} />
            <Text style={styles.statNum}>{incidentCounts.in_progress}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.success + "10" }]}>
            <Ionicons name="checkmark-circle-outline" size={14} color={theme.colors.success} />
            <Text style={styles.statNum}>{incidentCounts.resolved}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.primary + "10" }]}>
            <Ionicons name="apps-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.statNum}>{incidents?.length || 0}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.info + "10" }]}>
            <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.colors.info} />
            <Text style={styles.statNum}>{feedbackCounts.open}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.success + "10" }]}>
            <Ionicons name="checkmark-done-outline" size={14} color={theme.colors.success} />
            <Text style={styles.statNum}>{feedbackCounts.closed}</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.colors.primary + "10" }]}>
            <Ionicons name="apps-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.statNum}>{feedback?.length || 0}</Text>
          </View>
        </View>
      )}

      {/* Filters */}
      {tab === "INCIDENT" ? (
        <View style={styles.filterRow}>
          {(["ALL", "pending", "in_progress", "resolved"] as const).map((s) => {
            const active = incidentFilter === s;
            return (
              <TouchableOpacity 
                key={s} 
                onPress={() => setIncidentFilter(s as any)} 
                style={[styles.filterTab, active && [styles.filterTabActive, { backgroundColor: theme.colors.primary }]]}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {s === "ALL" ? "Tất cả" : incidentStatusLabel(s as any)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View style={styles.filterRow}>
          {(["ALL", "open", "closed"] as const).map((s) => {
            const active = feedbackFilter === s;
            return (
              <TouchableOpacity 
                key={s} 
                onPress={() => setFeedbackFilter(s as any)} 
                style={[styles.filterTab, active && [styles.filterTabActive, { backgroundColor: theme.colors.primary }]]}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {s === "ALL" ? "Tất cả" : feedbackStatusLabel(s as any)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* List */}
      <FlatList
        data={listData}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
        renderItem={({ item }: any) => {
          if (tab === "INCIDENT") {
            const color = incidentStatusColor(item.status);
            const icon = incidentStatusIcon(item.status);
            return (
              <TouchableOpacity onPress={() => navigation.navigate("IncidentDetail", { id: item.id })} activeOpacity={0.7}>
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.iconBox, { backgroundColor: color + "12" }]}>
                      <Ionicons name={icon as any} size={16} color={color} />
                    </View>
                    <View style={styles.cardMain}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{item.title || "Sự cố"}</Text>
                      <Text style={styles.cardDesc} numberOfLines={1}>{item.description || "Không có mô tả"}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: color + "12" }]}>
                      <Text style={[styles.badgeText, { color }]}>{incidentStatusLabel(item.status)}</Text>
                    </View>
                  </View>
                  <View style={styles.cardFooter}>
                    <Text style={styles.footerText}>
                      {item.createdAt ? toDateSafe(item.createdAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : ""}
                    </Text>
                    <View style={styles.footerRight}>
                      <Ionicons name="image-outline" size={10} color={theme.colors.textMuted} />
                      <Text style={styles.footerText}>{item.images?.length || 0}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          } else {
            const color = feedbackStatusColor(item.status);
            const icon = feedbackStatusIcon(item.status);
            return (
              <TouchableOpacity onPress={() => navigation.navigate("FeedbackDetail", { id: item.id })} activeOpacity={0.7}>
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.iconBox, { backgroundColor: color + "12" }]}>
                      <Ionicons name={icon as any} size={16} color={color} />
                    </View>
                    <View style={styles.cardMain}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.anonymous ? "(Ẩn danh) " : ""}{item.message}
                      </Text>
                      <Text style={styles.cardDesc} numberOfLines={1}>{item.message}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: color + "12" }]}>
                      <Text style={[styles.badgeText, { color }]}>{feedbackStatusLabel(item.status)}</Text>
                    </View>
                  </View>
                  <View style={styles.cardFooter}>
                    <Text style={styles.footerText}>
                      {item.createdAt ? toDateSafe(item.createdAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) : ""}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }
        }}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Ionicons 
              name={tab === "INCIDENT" ? "document-text-outline" : "chatbubbles-outline"} 
              size={48} 
              color={theme.colors.textMuted} 
            />
            <Text style={styles.emptyTitle}>
              {tab === "INCIDENT" ? "Chưa có sự cố" : "Chưa có góp ý"}
            </Text>
            <Text style={styles.emptyDesc}>
              {tab === "INCIDENT" ? "Tạo báo cáo để được hỗ trợ" : "Chia sẻ góp ý của bạn"}
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={onCreate} activeOpacity={0.8}>
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.emptyBtnText}>
                {tab === "INCIDENT" ? "Tạo báo cáo" : "Gửi góp ý"}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7', paddingTop: 50 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7' },
  
  // Header with tabs
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingTop: 6, 
    paddingBottom: 6, 
    gap: 8, 
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA'
  },
  tabRow: { flex: 1, flexDirection: 'row', gap: 6 },
  tabBtn: { 
    flex: 1, 
    paddingVertical: 6, 
    borderRadius: 6, 
    backgroundColor: '#F2F2F7',
    alignItems: 'center'
  },
  tabBtnActive: { backgroundColor: theme.colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: '#8E8E93' },
  tabTextActive: { color: '#fff' },
  addBtn: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    backgroundColor: theme.colors.primary, 
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3
  },

  // Compact stats
  statsRow: { 
    flexDirection: 'row', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    gap: 6, 
    backgroundColor: '#fff' 
  },
  statBox: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    paddingVertical: 6, 
    borderRadius: 6, 
    gap: 4 
  },
  statNum: { fontSize: 15, fontWeight: '700', color: '#1C1C1E' },

  // Filters
  filterRow: { 
    flexDirection: 'row', 
    paddingHorizontal: 12, 
    paddingBottom: 6, 
    paddingTop: 2,
    gap: 5, 
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA'
  },
  filterTab: { 
    flex: 1, 
    paddingVertical: 5, 
    borderRadius: 5, 
    backgroundColor: '#F2F2F7',
    alignItems: 'center'
  },
  filterTabActive: { 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2
  },
  filterText: { fontSize: 11, fontWeight: '600', color: '#8E8E93' },
  filterTextActive: { color: '#fff' },

  // Cards
  listContent: { padding: 12, paddingBottom: 20, gap: 6 },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 8, 
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA50'
  },
  cardHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    marginBottom: 5 
  },
  iconBox: { 
    width: 30, 
    height: 30, 
    borderRadius: 6, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  cardMain: { flex: 1, gap: 1 },
  cardTitle: { fontSize: 13, fontWeight: '600', color: '#1C1C1E' },
  cardDesc: { fontSize: 11, color: '#8E8E93' },
  badge: { 
    paddingVertical: 2, 
    paddingHorizontal: 6, 
    borderRadius: 4 
  },
  badgeText: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  cardFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingTop: 5, 
    borderTopWidth: 1, 
    borderTopColor: '#F2F2F7' 
  },
  footerText: { fontSize: 10, color: '#C7C7CC', fontWeight: '500' },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },

  // Empty state
  empty: { 
    paddingVertical: 60, 
    alignItems: 'center', 
    paddingHorizontal: 32 
  },
  emptyTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#1C1C1E', 
    marginTop: 16,
    marginBottom: 6
  },
  emptyDesc: { 
    fontSize: 13, 
    color: '#8E8E93', 
    textAlign: 'center', 
    marginBottom: 20 
  },
  emptyBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: theme.colors.primary, 
    paddingVertical: 10, 
    paddingHorizontal: 20, 
    borderRadius: 20, 
    gap: 6 
  },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});