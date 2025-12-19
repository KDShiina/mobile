import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, StyleSheet } from "react-native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { getHousehold } from "@/lib/resident";
import {
  getInvoicesByHousehold,
  subscribeInvoicesByHousehold,
  getInvoicesByResident,
  subscribeInvoicesByResident,
  getInvoicesByApartment,
  subscribeInvoicesByApartment,
} from "@/lib/invoice";
import type { Invoice } from "@/types/invoice";
import { useAppTheme, theme } from "@/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

function vnd(n?: number) {
  if (typeof n !== "number") return "";
  try {
    return new Intl.NumberFormat("vi-VN").format(n) + " ₫";
  } catch {
    return `${n?.toLocaleString?.() ?? n} ₫`;
  }
}

function statusLabel(s: Invoice["status"]) {
  switch (s) {
    case "DRAFT": return "Nháp";
    case "UNPAID": return "Chưa TT";
    case "PARTIAL": return "Đang TT";
    case "PAID": return "Đã TT";
    case "OVERDUE": return "Quá hạn";
    default: return s;
  }
}

function statusColor(s: Invoice["status"]) {
  switch (s) {
    case "PAID": return theme.colors.success;
    case "PARTIAL": return theme.colors.info;
    case "OVERDUE": return theme.colors.danger;
    case "UNPAID": return theme.colors.warning;
    default: return "#8E8E93";
  }
}

export default function InvoicesListScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuthRole();
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [items, setItems] = useState<Invoice[] | null>(null);
  const [apartment, setApartment] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "UNPAID" | "PAID" | "OVERDUE">("ALL");

  useEffect(() => {
    const load = async (isRefresh = false) => {
      const uid = profile?.uid || firebaseUser?.uid;
      if (!uid) return;
      try {
        if (isRefresh) setRefreshing(true);
        const hid = (profile as any)?.householdId as string | undefined;
        let merged: Record<string, Invoice> = {};
        if (hid) {
          setHouseholdId(hid);
          const list = await getInvoicesByHousehold(hid);
          list.forEach((i) => (merged[i.id] = i));
        } else {
          const h = await getHousehold(uid);
          if (h?.docId) {
            setHouseholdId(h.docId);
            const list = await getInvoicesByHousehold(h.docId);
            list.forEach((i) => (merged[i.id] = i));
            if ((h as any).apartment) setApartment((h as any).apartment as string);
          }
        }
        const apt = (profile as any)?.apartment as string | undefined;
        const aptToUse = apt || apartment;
        if (aptToUse) {
          const listApt = await getInvoicesByApartment(aptToUse);
          listApt.forEach((i) => (merged[i.id] = i));
        }
        const byResident = await getInvoicesByResident(uid);
        byResident.forEach((i) => (merged[i.id] = i));
        const arr = Object.values(merged).sort((a, b) => new Date(b.createdAt as any).getTime() - new Date(a.createdAt as any).getTime());
        setItems(arr);
      } catch {
        setItems([]);
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    };
    load(false);
  }, [profile?.uid, firebaseUser?.uid]);

  useEffect(() => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    let unsubs: any[] = [];
    const merge = (a: Invoice[], b: Invoice[]) => {
      const map: Record<string, Invoice> = {};
      a.forEach((x) => (map[x.id] = x));
      b.forEach((x) => (map[x.id] = x));
      return Object.values(map).sort((x, y) => new Date(y.createdAt as any).getTime() - new Date(x.createdAt as any).getTime());
    };
    let lastA: Invoice[] = [];
    let lastB: Invoice[] = [];
    let lastC: Invoice[] = [];
    if (householdId) {
      const u1 = subscribeInvoicesByHousehold(householdId, (list) => {
        lastA = list;
        setItems(merge(merge(lastA, lastB), lastC));
      });
      unsubs.push(u1);
    }
    const u2 = subscribeInvoicesByResident(uid, (list) => {
      lastB = list;
      setItems(merge(merge(lastA, lastB), lastC));
    });
    unsubs.push(u2);

    if (apartment) {
      const u3 = subscribeInvoicesByApartment(apartment, (list) => {
        lastC = list;
        setItems(merge(merge(lastA, lastB), lastC));
      });
      unsubs.push(u3);
    }
    return () => unsubs.forEach((f) => f && f());
  }, [householdId, apartment, profile?.uid, firebaseUser?.uid]);

  const handleRefresh = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    setRefreshing(true);
    try {
      const merged: Record<string, Invoice> = {};
      const hid = householdId || (profile as any)?.householdId;
      if (hid) {
        setHouseholdId(hid);
        (await getInvoicesByHousehold(hid)).forEach((i) => (merged[i.id] = i));
      } else {
        const h = await getHousehold(uid);
        if (h?.docId) {
          setHouseholdId(h.docId);
          (await getInvoicesByHousehold(h.docId)).forEach((i) => (merged[i.id] = i));
          if ((h as any).apartment) setApartment((h as any).apartment as string);
        }
      }
      const apt = (profile as any)?.apartment as string | undefined;
      const aptToUse = apt || apartment;
      if (aptToUse) {
        (await getInvoicesByApartment(aptToUse)).forEach((i) => (merged[i.id] = i));
      }
      (await getInvoicesByResident(uid)).forEach((i) => (merged[i.id] = i));
      const arr = Object.values(merged).sort((a, b) => new Date(b.createdAt as any).getTime() - new Date(a.createdAt as any).getTime());
      setItems(arr);
    } catch {
      setItems([]);
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    return (items || []).filter((i) => {
      if (i.status === "DRAFT") return false;
      const matchStatus = statusFilter === "ALL" ? true : i.status === statusFilter;
      return matchStatus;
    });
  }, [items, statusFilter]);

  const stats = useMemo(() => {
    const all = items || [];
    return {
      unpaid: all.filter(i => i.status === "UNPAID").length,
      paid: all.filter(i => i.status === "PAID").length,
      overdue: all.filter(i => i.status === "OVERDUE").length,
      total: all.filter(i => i.status !== "DRAFT").length,
    };
  }, [items]);

  if (!items) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={s.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <View style={s.headerIcon}>
            <Ionicons name="receipt" size={20} color="#fff" />
          </View>
          <View>
            <Text style={s.headerTitle}>Hóa đơn</Text>
            <Text style={s.headerSubtitle}>{stats.total} hóa đơn</Text>
          </View>
        </View>
      </View>

      {/* Stats */}
      <View style={s.statsRow}>
        <View style={[s.statBox, { backgroundColor: theme.colors.warning + "10" }]}>
          <Ionicons name="time-outline" size={14} color={theme.colors.warning} />
          <Text style={s.statNum}>{stats.unpaid}</Text>
        </View>
        <View style={[s.statBox, { backgroundColor: theme.colors.success + "10" }]}>
          <Ionicons name="checkmark-circle-outline" size={14} color={theme.colors.success} />
          <Text style={s.statNum}>{stats.paid}</Text>
        </View>
        <View style={[s.statBox, { backgroundColor: theme.colors.danger + "10" }]}>
          <Ionicons name="alert-circle-outline" size={14} color={theme.colors.danger} />
          <Text style={s.statNum}>{stats.overdue}</Text>
        </View>
        <View style={[s.statBox, { backgroundColor: theme.colors.primary + "10" }]}>
          <Ionicons name="apps-outline" size={14} color={theme.colors.primary} />
          <Text style={s.statNum}>{stats.total}</Text>
        </View>
      </View>

      {/* Filters */}
      <View style={s.filterRow}>
        {(["ALL", "UNPAID", "PAID", "OVERDUE"] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <TouchableOpacity
              key={status}
              onPress={() => setStatusFilter(status as any)}
              style={[s.filterTab, active && [s.filterTabActive, { backgroundColor: theme.colors.primary }]]}
              activeOpacity={0.7}
            >
              <Text style={[s.filterText, active && s.filterTextActive]}>
                {status === "ALL" ? "Tất cả" : statusLabel(status as any)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(it) => it.id}
        contentContainerStyle={s.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) => {
          const color = statusColor(item.status);
          const paid = (item.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
          const remaining = Math.max((Number(item.total) || 0) - paid, 0);

          return (
            <TouchableOpacity
              onPress={() => navigation.navigate("InvoiceDetail", { id: item.id })}
              activeOpacity={0.7}
            >
              <View style={s.card}>
                <View style={s.cardHeader}>
                  <View style={[s.cardIconBox, { backgroundColor: color + "15" }]}>
                    <Ionicons name="receipt-outline" size={16} color={color} />
                  </View>
                  <View style={s.cardMain}>
                    <Text style={s.cardTitle}>{item.month || "Hóa đơn"}</Text>
                    {item.apartment && (
                      <Text style={s.cardApt}>Căn {item.apartment}</Text>
                    )}
                  </View>
                  <View style={[s.badge, { backgroundColor: color + "15" }]}>
                    <Text style={[s.badgeText, { color }]}>
                      {statusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                <View style={s.cardBody}>
                  <View style={s.amountRow}>
                    <Text style={s.amountLabel}>Tổng cộng</Text>
                    <Text style={s.amountValue}>{vnd(item.total)}</Text>
                  </View>
                  <View style={s.amountRow}>
                    <Text style={s.amountLabel}>Đã thanh toán</Text>
                    <Text style={s.amountValueSmall}>{vnd(paid)}</Text>
                  </View>
                  {remaining > 0 && (
                    <View style={s.amountRow}>
                      <Text style={s.amountLabel}>Còn lại</Text>
                      <Text style={[s.amountValue, { color: theme.colors.warning }]}>
                        {vnd(remaining)}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={s.cardFooter}>
                  <Text style={s.footerText}>Xem chi tiết</Text>
                  <Ionicons name="chevron-forward" size={14} color={theme.colors.textMuted} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={() => (
          <View style={s.empty}>
            <Ionicons name="receipt-outline" size={48} color={theme.colors.textMuted} />
            <Text style={s.emptyTitle}>
              {statusFilter === "ALL" ? "Chưa có hóa đơn" : "Không tìm thấy"}
            </Text>
            <Text style={s.emptyText}>Hóa đơn sẽ hiển thị ở đây</Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7' },
  loadingText: { marginTop: 10, fontSize: 13, color: '#8E8E93', fontWeight: '500' },

  // Header
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  headerSubtitle: { fontSize: 12, color: '#8E8E93', fontWeight: '500', marginTop: 2 },

  // Stats
  statsRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 6, gap: 6, backgroundColor: '#fff' },
  statBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: 6, gap: 4 },
  statNum: { fontSize: 14, fontWeight: '700', color: '#1C1C1E' },

  // Filters
  filterRow: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 6, paddingTop: 2, gap: 5, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  filterTab: { flex: 1, paddingVertical: 5, borderRadius: 5, backgroundColor: '#F2F2F7', alignItems: 'center' },
  filterTabActive: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  filterText: { fontSize: 10, fontWeight: '600', color: '#8E8E93' },
  filterTextActive: { color: '#fff' },

  // Cards
  listContent: { padding: 12, paddingBottom: 20, gap: 8 },
  card: { backgroundColor: '#fff', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E5E5EA' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  cardIconBox: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  cardMain: { flex: 1 },
  cardTitle: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginBottom: 2 },
  cardApt: { fontSize: 11, color: '#8E8E93' },
  badge: { paddingVertical: 3, paddingHorizontal: 7, borderRadius: 5 },
  badgeText: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  
  cardBody: { gap: 4, marginBottom: 8 },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountLabel: { fontSize: 11, color: '#8E8E93' },
  amountValue: { fontSize: 13, fontWeight: '700', color: '#1C1C1E' },
  amountValueSmall: { fontSize: 12, fontWeight: '500', color: '#1C1C1E' },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F2F2F7' },
  footerText: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },

  // Empty
  empty: { paddingVertical: 60, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginTop: 16, marginBottom: 6 },
  emptyText: { fontSize: 13, color: '#8E8E93', textAlign: 'center' },
});