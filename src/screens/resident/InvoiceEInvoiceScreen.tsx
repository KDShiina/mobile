import React, { useEffect, useState, useMemo } from "react";
import { View, Text, ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAppTheme } from "@/theme";
import { subscribeInvoiceById } from "@/lib/invoice";
import type { Invoice } from "@/types/invoice";

function vnd(n?: number) {
  if (typeof n !== "number") return "";
  try {
    return new Intl.NumberFormat("vi-VN").format(n) + " ₫";
  } catch {
    return `${n.toLocaleString()} ₫`;
  }
}

export default function InvoiceEInvoiceScreen({ route }: any) {
  const { theme } = useAppTheme();
  const navigation = useNavigation<any>();
  const { id } = route.params || {};
  const [inv, setInv] = useState<Invoice | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeInvoiceById(id, (i) => setInv(i));
    return unsub;
  }, [id]);

  const totals = useMemo(() => {
    if (!inv) return { subtotal: 0, discount: 0, lateFee: 0, total: 0, paid: 0, remain: 0 };
    const subtotal = Number(inv.subtotal) || 0;
    const discount = Number(inv.discount) || 0;
    const lateFee = Number(inv.lateFee) || 0;
    const total = Number(inv.total) || subtotal - discount + lateFee;
    const paid = (inv.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const remain = Math.max(total - paid, 0);
    return { subtotal, discount, lateFee, total, paid, remain };
  }, [inv]);

  if (!inv) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primaryAlt} />
      </View>
    );
  }

  const issueDate = new Date(inv.createdAt).toLocaleString("vi-VN");
  
  // Determine status color based on status string
  let statusColor = "#6B7280";
  const statusStr = String(inv.status || "").toLowerCase();
  if (statusStr.includes("paid") || statusStr === "completed") {
    statusColor = "#10B981";
  } else if (statusStr.includes("pending") || statusStr === "unpaid") {
    statusColor = "#F59E0B";
  } else if (statusStr.includes("overdue") || statusStr.includes("late")) {
    statusColor = "#EF4444";
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.backRow, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
          style={[
            styles.backButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
          ]}
        >
          <Text style={[styles.backIcon, { color: theme.colors.text }]}>←</Text>
          <Text style={[styles.backText, { color: theme.colors.text }]}>Quay lại</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.invoiceCard, { backgroundColor: theme.colors.surface }]}>
        {/* Header - Compact */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>HÓA ĐƠN ĐIỆN TỬ</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>E-INVOICE</Text>
        </View>

        {/* Invoice ID & Status - One Line */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: theme.colors.textMuted }]}>MÃ HĐ:</Text>
            <Text style={[styles.metaValue, { color: theme.colors.text }]}>{inv.id}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + "15", borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {String(inv.status || "").toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Two Column Layout for Issuer & Customer */}
        <View style={styles.twoColumnSection}>
          <View style={styles.column}>
            <Text style={[styles.columnTitle, { color: theme.colors.text }]}>🏢 Đơn vị phát hành</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>Apartment Management System</Text>
            <Text style={[styles.infoSecondary, { color: theme.colors.textMuted }]}>MST: —</Text>
          </View>
          <View style={[styles.column, styles.columnRight]}>
            <Text style={[styles.columnTitle, { color: theme.colors.text }]}>👤 Khách hàng</Text>
            <Text style={[styles.infoText, { color: theme.colors.text }]}>CH: {inv.apartment || "—"}</Text>
            <Text style={[styles.infoSecondary, { color: theme.colors.textMuted }]}>HGĐ: {inv.householdId || "—"}</Text>
          </View>
        </View>

        {/* Invoice Details - Compact Grid */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>Kỳ</Text>
            <Text style={[styles.detailValue, { color: theme.colors.text }]}>{inv.month || "—"}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>Ngày lập</Text>
            <Text style={[styles.detailValue, { color: theme.colors.text }]}>{issueDate}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={[styles.detailLabel, { color: theme.colors.textMuted }]}>Hạn TT</Text>
            <Text style={[styles.detailValue, { color: theme.colors.text }]}>{inv.dueDate || "—"}</Text>
          </View>
        </View>

        {/* Items Table - Compact */}
        <View style={styles.itemsSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>CHI TIẾT DỊCH VỤ</Text>
          
          {/* Table Header */}
          <View style={[styles.tableHeader, { backgroundColor: theme.mode==='dark' ? '#111827' : '#F3F4F6' }]}>
            <Text style={[styles.tableHeaderText, { flex: 2 }]}>Nội dung</Text>
            <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "center" }]}>SL</Text>
            <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "right" }]}>Đơn giá</Text>
            <Text style={[styles.tableHeaderText, { flex: 1, textAlign: "right" }]}>Thành tiền</Text>
          </View>

          {/* Table Rows */}
          {(inv.items || []).map((it, idx) => (
            <View key={it.sku || String(idx)} style={styles.tableRow}>
              <Text style={[styles.tableCellText, { flex: 2, color: theme.colors.text }]} numberOfLines={2}>
                {it.description}
              </Text>
              <Text style={[styles.tableCellText, { flex: 1, textAlign: "center", color: theme.colors.text }]}>
                {it.quantity} {it.unit || ""}
              </Text>
              <Text style={[styles.tableCellText, { flex: 1, textAlign: "right", fontSize: 11, color: theme.colors.text }]}>
                {vnd(it.unitPrice)}
              </Text>
              <Text style={[styles.tableCellTextBold, { flex: 1, textAlign: "right", color: theme.colors.text }]}>
                {vnd(it.amount)}
              </Text>
            </View>
          ))}
          {(inv.items || []).length === 0 && (
            <Text style={styles.emptyText}>Không có mục chi tiết.</Text>
          )}
        </View>

        {/* Totals - Compact */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsLeft}>
            <Text style={styles.noteTextSmall}>
              ℹ️ Hóa đơn điện tử hiển thị trong app. Liên hệ BQL để xuất HĐ VAT có mã.
            </Text>
          </View>
          
          <View style={styles.totalsRight}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: theme.colors.textMuted }]}>Tạm tính:</Text>
              <Text style={[styles.totalValue, { color: theme.colors.text }]}>{vnd(totals.subtotal)}</Text>
            </View>
            
            {!!totals.discount && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: theme.colors.success }]}>Giảm giá:</Text>
                <Text style={[styles.totalValue, { color: theme.colors.success }]}>-{vnd(totals.discount)}</Text>
              </View>
            )}
            
            {!!totals.lateFee && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: theme.colors.danger }]}>Phí trễ:</Text>
                <Text style={[styles.totalValue, { color: theme.colors.danger }]}>+{vnd(totals.lateFee)}</Text>
              </View>
            )}
            
            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
            
            <View style={styles.totalRow}>
              <Text style={[styles.grandTotalLabel, { color: theme.colors.text }]}>TỔNG CỘNG:</Text>
              <Text style={[styles.grandTotalValue, { color: theme.colors.primaryAlt }]}>{vnd(totals.total)}</Text>
            </View>
            
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: theme.colors.textMuted }]}>Đã TT:</Text>
              <Text style={[styles.totalValue, { color: theme.colors.success }]}>{vnd(totals.paid)}</Text>
            </View>
            
            <View style={[styles.totalRow, styles.remainingHighlight, { backgroundColor: theme.mode==='dark' ? 'rgba(245,158,11,0.15)' : '#FEF3C7' }]}>
              <Text style={[styles.remainingLabel, { color: theme.colors.warning }]}>CÒN LẠI:</Text>
              <Text style={[styles.remainingValue, { color: theme.colors.warning }]}>{vnd(totals.remain)}</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  backRow: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  backIcon: {
    fontSize: 16,
    fontWeight: "700",
  },
  backText: {
    marginLeft: 6,
    fontWeight: "600",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  invoiceCard: {
    margin: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    overflow: "hidden",
  },
  header: {
    backgroundColor: "#3B82F6",
    paddingVertical: 16,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "#2563EB",
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#FFFFFF",
    opacity: 0.9,
    marginTop: 2,
    letterSpacing: 2,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#F9FAFB",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaLabel: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },
  metaValue: {
    fontSize: 12,
    color: "#111827",
    fontWeight: "700",
    fontFamily: "monospace",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  twoColumnSection: {
    flexDirection: "row",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    gap: 12,
  },
  column: {
    flex: 1,
  },
  columnRight: {
    borderLeftWidth: 1,
    borderLeftColor: "#E5E7EB",
    paddingLeft: 12,
  },
  columnTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
  },
  infoText: {
    fontSize: 12,
    color: "#374151",
    marginBottom: 3,
  },
  infoSecondary: {
    fontSize: 11,
    color: "#6B7280",
  },
  detailsGrid: {
    flexDirection: "row",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    gap: 8,
  },
  detailItem: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 8,
    borderRadius: 6,
  },
  detailLabel: {
    fontSize: 10,
    color: "#6B7280",
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 11,
    color: "#111827",
    fontWeight: "600",
  },
  itemsSection: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    padding: 8,
    borderRadius: 6,
    marginBottom: 4,
  },
  tableHeaderText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#374151",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    alignItems: "center",
  },
  tableCellText: {
    fontSize: 12,
    color: "#374151",
  },
  tableCellTextBold: {
    fontSize: 12,
    color: "#111827",
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 12,
    color: "#9CA3AF",
    textAlign: "center",
    paddingVertical: 12,
  },
  totalsSection: {
    flexDirection: "row",
    padding: 12,
    gap: 12,
  },
  totalsLeft: {
    flex: 1.2,
    justifyContent: "flex-end",
  },
  noteTextSmall: {
    fontSize: 10,
    color: "#6B7280",
    lineHeight: 14,
  },
  totalsRight: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 10,
    borderRadius: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  totalLabel: {
    fontSize: 12,
    color: "#6B7280",
  },
  totalValue: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 8,
  },
  grandTotalLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },
  grandTotalValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#3B82F6",
  },
  remainingHighlight: {
    backgroundColor: "#FEF3C7",
    marginHorizontal: -10,
    marginBottom: -10,
    padding: 10,
    marginTop: 6,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  remainingLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#92400E",
  },
  remainingValue: {
    fontSize: 15,
    fontWeight: "900",
    color: "#D97706",
  },
});
