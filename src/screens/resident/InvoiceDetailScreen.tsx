// src/screens/InvoiceDetailScreen.tsx
import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, FlatList, ScrollView, TouchableOpacity, Alert, Share, Modal, TextInput, StyleSheet } from "react-native";
import { subscribeInvoiceById, addInvoicePayment } from "@/lib/invoice";
import { pickImage, uploadImage } from "@/lib/media";
import type { Invoice } from "@/types/invoice";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { createMoMoPayment, parseUrlParams as parseMomoParams } from "@/lib/momo";
import { useAppTheme } from "@/theme";

function vnd(n?: number) {
  if (typeof n !== "number") return "";
  try { 
    return new Intl.NumberFormat("vi-VN").format(n) + " ₫"; 
  } catch { 
    return `${n.toLocaleString()} ₫`; 
  }
}

export default function InvoiceDetailScreen({ route, navigation }: any) {
  const { theme } = useAppTheme();
  const { id } = route.params || {};
  const [inv, setInv] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [receiptModal, setReceiptModal] = useState(false);
  const [receiptUrls, setReceiptUrls] = useState<string[]>([]);
  const [amountText, setAmountText] = useState<string>("");
  const [noteText, setNoteText] = useState<string>("");

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeInvoiceById(id, (i) => setInv(i));
    return unsub;
  }, [id]);

  const unpaid = useMemo(() => {
    if (!inv) return 0;
    const total = Number(inv.total) || 0;
    const paid = (inv.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    return Math.max(total - paid, 0);
  }, [inv]);

  function buildInvoiceShareText(i: Invoice, remaining: number): string {
    const lines: string[] = [];
    lines.push(`Hóa đơn ${i.month ? `(${i.month})` : ""} ${i.apartment ? `- ${i.apartment}` : ""}`);
    lines.push(`Mã: ${i.id}`);
    if (i.dueDate) lines.push(`Hạn thanh toán: ${i.dueDate}`);
    lines.push("");
    lines.push("Chi tiết:");
    (i.items || []).forEach((it) => {
      lines.push(`- ${it.description}: ${it.quantity} ${it.unit || ""} × ${it.unitPrice} = ${it.amount}`);
    });
    lines.push("");
    if (typeof i.subtotal === "number") lines.push(`Tạm tính: ${i.subtotal}`);
    if (typeof i.discount === "number") lines.push(`Giảm giá: -${i.discount}`);
    if (typeof i.lateFee === "number") lines.push(`Phí trễ hạn: +${i.lateFee}`);
    lines.push(`Tổng cộng: ${i.total}`);
    lines.push(`Còn lại: ${remaining}`);
    return lines.join("\n");
  }

  async function handleShareInvoice() {
    if (!inv) return;
    const message = buildInvoiceShareText(inv, unpaid);
    try {
      await Share.share({ message });
    } catch (e: any) {
      Alert.alert("Chia sẻ", e?.message || "Không thể chia sẻ hóa đơn.");
    }
  }

  async function handleUploadReceipt() {
    if (!inv) return;
    try {
      setUploading(true);
      const uri = await pickImage();
      if (!uri) return;
      const url = await uploadImage(uri, `invoices/${inv.id}/receipts/${Date.now()}.jpg`);
      setReceiptUrls((arr) => [...arr, url]);
      setAmountText(String(unpaid || ""));
      setReceiptModal(true);
    } catch (e: any) {
      if (e?.message === "PERMISSION_DENIED") {
        Alert.alert("Quyền truy cập", "Ứng dụng cần quyền truy cập thư viện ảnh.");
      } else {
        Alert.alert("Tải chứng từ", e?.message || "Không thể tải chứng từ.");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmReceiptPayment() {
    if (!inv) return;
    const amt = Number(amountText);
    if (!isFinite(amt) || amt <= 0) {
      Alert.alert("Số tiền", "Vui lòng nhập số tiền hợp lệ.");
      return;
    }
    try {
      await addInvoicePayment(inv.id, {
        amount: amt,
        currency: "VND",
        method: "BANK_TRANSFER",
        note: noteText ? `${noteText} (kèm chứng từ, chờ duyệt)` : "Chuyển khoản - kèm chứng từ, chờ duyệt",
        receipts: receiptUrls,
        residentUid: inv.residentUid || "unknown",
      });
      setReceiptModal(false);
      setReceiptUrls([]);
      setAmountText("");
      setNoteText("");
      Alert.alert("Chứng từ", "Đã gửi chứng từ chuyển khoản. Vui lòng chờ xác nhận.");
    } catch (e: any) {
      Alert.alert("Thanh toán", e?.message || "Không thể ghi nhận thanh toán.");
    }
  }

  async function handlePayMomo() {
    if (!inv) return;
    if (unpaid <= 0) {
      Alert.alert("Thanh toán", "Hoá đơn đã thanh toán đủ.");
      return;
    }
    try {
      setPaying(true);
      const returnUrl = Linking.createURL("momo-return");
      const orderInfo = `Thanh toan hoa don ${inv.id}${inv.month ? "-" + inv.month : ""}`;
      const { payUrl } = await createMoMoPayment({
        amount: unpaid,
        orderInfo,
        redirectUrl: returnUrl,
        extraData: JSON.stringify({ invoiceId: inv.id }),
      });
      if (!payUrl) throw new Error("Không nhận được payUrl từ MoMo");
      const result = await WebBrowser.openAuthSessionAsync(payUrl, returnUrl);
      if (result.type === "success" && result.url) {
        const params = parseMomoParams(result.url);
        const resultCode = params["resultCode"];
        if (resultCode === "0") {
          const amountNum = Number(params["amount"] || unpaid);
          const createdAt = Date.now();
          await addInvoicePayment(inv.id, {
            amount: amountNum,
            currency: "VND",
            method: "WALLET",
            note: "Thanh toán qua MoMo",
            residentUid: inv.residentUid || "unknown",
            createdAt,
            gatewayCardType: "MoMo",
            gatewayTxnNo: params["transId"] || params["orderId"],
            responseCode: resultCode,
          });
          Alert.alert("MoMo", "Thanh toán thành công.");
        } else {
          Alert.alert("MoMo", `Thanh toán không thành công (mã ${resultCode ?? "?"}).`);
        }
      }
    } catch (e: any) {
      Alert.alert("MoMo", e?.message || "Lỗi khi mở trang thanh toán.");
    } finally {
      setPaying(false);
    }
  }

  if (!inv) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  const statusStr = String(inv.status || "").toLowerCase();
  let statusColor = "#6B7280";
  let statusBg = "#F3F4F6";
  if (statusStr.includes("paid") || statusStr === "completed") {
    statusColor = "#10B981";
    statusBg = "#D1FAE5";
  } else if (unpaid > 0) {
    statusColor = "#F59E0B";
    statusBg = "#FEF3C7";
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.backRow, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[
            styles.backButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
          ]}
          activeOpacity={0.85}
        >
          <Text style={[styles.backIcon, { color: theme.colors.text }]}>←</Text>
          <Text style={[styles.backText, { color: theme.colors.text }]}>Quay lại</Text>
        </TouchableOpacity>
      </View>

      {/* Header Card */}
      <View style={[styles.headerCard, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
              Hóa đơn {inv.month ? `${inv.month}` : ""}
            </Text>
            <Text style={[styles.headerApartment, { color: theme.colors.textMuted }]}>{inv.apartment || "—"}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {unpaid > 0 ? "CHƯA TT" : "ĐÃ TT"}
            </Text>
          </View>
        </View>
        
        <View style={[styles.headerInfo, { borderTopColor: theme.colors.border }]}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>📅 Hạn thanh toán</Text>
            <Text style={styles.infoValue}>{inv.dueDate || "—"}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>🏠 Hộ gia đình</Text>
            <Text style={styles.infoValue}>{inv.householdId || "—"}</Text>
          </View>
        </View>
      </View>

      {/* Items Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>📦 Chi tiết dịch vụ</Text>
          <Text style={[styles.sectionCount, { color: theme.colors.textMuted }]}>{(inv.items || []).length} mục</Text>
        </View>
        
        <FlatList
          data={inv.items || []}
          keyExtractor={(it, idx) => it.sku || String(idx)}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => (
            <View style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemDescription}>{item.description}</Text>
                <Text style={styles.itemAmount}>{vnd(item.amount)}</Text>
              </View>
              <Text style={styles.itemDetails}>
                {item.quantity} {item.unit || ""} × {vnd(item.unitPrice)}
              </Text>
            </View>
          )}
          ListEmptyComponent={() => (
            <Text style={styles.emptyText}>Không có mục chi tiết.</Text>
          )}
        />
      </View>

      {/* Totals Card */}
      <View style={styles.totalsCard}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Tạm tính</Text>
          <Text style={styles.totalValue}>{vnd(inv.subtotal)}</Text>
        </View>
        
        {typeof inv.discount === "number" && inv.discount > 0 && (
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: "#10B981" }]}>Giảm giá</Text>
            <Text style={[styles.totalValue, { color: "#10B981" }]}>-{vnd(inv.discount)}</Text>
          </View>
        )}
        
        {typeof inv.lateFee === "number" && inv.lateFee > 0 && (
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: "#EF4444" }]}>Phí trễ hạn</Text>
            <Text style={[styles.totalValue, { color: "#EF4444" }]}>+{vnd(inv.lateFee)}</Text>
          </View>
        )}
        
        <View style={styles.divider} />
        
        <View style={styles.totalRow}>
          <Text style={styles.grandTotalLabel}>TỔNG CỘNG</Text>
          <Text style={styles.grandTotalValue}>{vnd(inv.total)}</Text>
        </View>
        
        {unpaid > 0 && (
          <View style={styles.unpaidRow}>
            <Text style={styles.unpaidLabel}>CÒN LẠI</Text>
            <Text style={styles.unpaidValue}>{vnd(unpaid)}</Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        <TouchableOpacity
          onPress={() => navigation.navigate("InvoiceEInvoice", { id })}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonText}>📄 Xem hóa đơn điện tử</Text>
        </TouchableOpacity>

        {unpaid > 0 && (
          <>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                onPress={handleUploadReceipt}
                disabled={uploading}
                style={[styles.secondaryButton, uploading && styles.buttonDisabled]}
              >
                <Text style={styles.secondaryButtonText}>
                  {uploading ? "⏳ Đang tải..." : "📸 Tải chứng từ"}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={handleShareInvoice}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>📤 Chia sẻ</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handlePayMomo}
              disabled={paying}
              style={[styles.momoButton, paying && styles.buttonDisabled]}
            >
              <Text style={styles.momoButtonText}>
                {paying ? "⏳ Đang mở MoMo..." : "💳 Thanh toán qua MoMo"}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {unpaid <= 0 && (
          <TouchableOpacity
            onPress={handleShareInvoice}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>📤 Chia sẻ hóa đơn</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Payment History */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>💳 Lịch sử thanh toán</Text>
          <Text style={[styles.sectionCount, { color: theme.colors.textMuted }]}>{(inv.payments || []).length}</Text>
        </View>
        
        <FlatList
          data={inv.payments || []}
          keyExtractor={(p) => p.id}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item, index }) => {
            const isLast = index === (inv.payments || []).length - 1;
            let methodIcon = "💵";
            let methodColor = "#6B7280";
            if (item.method === "WALLET" || item.gatewayCardType === "MoMo") {
              methodIcon = "💳";
              methodColor = "#A21CAF";
            } else if (item.method === "BANK_TRANSFER") {
              methodIcon = "🏦";
              methodColor = "#3B82F6";
            }

            return (
              <View style={styles.paymentItem}>
                <View style={styles.timelineContainer}>
                  <View style={[styles.timelineDot, { backgroundColor: methodColor }]} />
                  {!isLast && <View style={styles.timelineLine} />}
                </View>
                
                <View style={styles.paymentCard}>
                  <View style={styles.paymentHeader}>
                    <View style={styles.paymentLeft}>
                      <Text style={styles.paymentIcon}>{methodIcon}</Text>
                      <View>
                        <Text style={styles.paymentAmount}>{vnd(item.amount)}</Text>
                        <Text style={styles.paymentMethod}>
                          {item.gatewayCardType || item.method || "—"}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.paymentDate}>
                      {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                    </Text>
                  </View>
                  
                  {item.note && (
                    <Text style={styles.paymentNote}>📝 {item.note}</Text>
                  )}
                  
                  {item.gatewayTxnNo && (
                    <Text style={styles.paymentTxn}>
                      Mã GD: {item.gatewayTxnNo}
                    </Text>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={() => (
            <View style={[styles.emptyPaymentContainer, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.emptyPaymentText, { color: theme.colors.textMuted }]}>💸 Chưa có thanh toán nào</Text>
            </View>
          )}
        />
      </View>

      {/* Receipt Modal */}
      <Modal 
        visible={receiptModal} 
        animationType="slide" 
        transparent 
        onRequestClose={() => setReceiptModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={styles.modalTitle}>Xác nhận chuyển khoản</Text>
            
            <Text style={styles.inputLabel}>Số tiền</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder="Nhập số tiền đã chuyển"
              style={[styles.input, { borderColor: theme.colors.border, backgroundColor: theme.mode==='dark' ? '#0F172A' : '#F9FAFB', color: theme.colors.text }]}
              placeholderTextColor={theme.colors.textMuted}
            />
            
            <Text style={styles.inputLabel}>Ghi chú</Text>
            <TextInput
              value={noteText}
              onChangeText={setNoteText}
              placeholder="Ví dụ: Chuyển khoản ngày 01/01/2024"
              style={[styles.input, { borderColor: theme.colors.border, backgroundColor: theme.mode==='dark' ? '#0F172A' : '#F9FAFB', color: theme.colors.text }]}
              placeholderTextColor={theme.colors.textMuted}
              multiline
            />
            
            {!!receiptUrls.length && (
              <View style={[styles.receiptBadge, { backgroundColor: theme.mode==='dark' ? 'rgba(16,185,129,0.18)' : '#D1FAE5' }]}>
                <Text style={[styles.receiptBadgeText, { color: theme.colors.success }]}>
                  ✅ Đã đính kèm {receiptUrls.length} ảnh chứng từ
                </Text>
              </View>
            )}
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                onPress={() => setReceiptModal(false)} 
                style={[styles.modalCancelButton, { borderColor: theme.colors.border, backgroundColor: theme.mode==='dark' ? '#0F172A' : '#F9FAFB' }]}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleConfirmReceiptPayment} 
                style={[styles.modalConfirmButton, { backgroundColor: theme.colors.success, shadowColor: theme.colors.success }]}
              >
                <Text style={styles.modalConfirmText}>Xác nhận</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={{ height: 30 }} />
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
  headerCard: {
    margin: 16,
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  headerApartment: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  headerInfo: {
    flexDirection: "row",
    gap: 12,
  },
  infoItem: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 12,
    borderRadius: 10,
  },
  infoLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    color: "#111827",
    fontWeight: "600",
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  sectionCount: {
    fontSize: 13,
    color: "#6B7280",
    fontWeight: "600",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  itemCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: "#3B82F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  itemDescription: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginRight: 8,
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: "700",
    color: "#3B82F6",
  },
  itemDetails: {
    fontSize: 13,
    color: "#6B7280",
  },
  emptyText: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    paddingVertical: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  totalsCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  totalLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  totalValue: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 12,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  grandTotalValue: {
    fontSize: 18,
    fontWeight: "900",
    color: "#111827",
  },
  unpaidRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#FEF3C7",
    marginHorizontal: -16,
    marginBottom: -16,
    marginTop: 12,
    padding: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  unpaidLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#92400E",
  },
  unpaidValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#D97706",
  },
  actionsSection: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#6B7280",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  momoButton: {
    backgroundColor: "#A21CAF",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#A21CAF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  momoButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  paymentItem: {
    flexDirection: "row",
  },
  timelineContainer: {
    width: 30,
    alignItems: "center",
    marginRight: 12,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#E5E7EB",
    marginTop: 4,
  },
  paymentCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  paymentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  paymentLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  paymentIcon: {
    fontSize: 24,
  },
  paymentAmount: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  paymentMethod: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  paymentDate: {
    fontSize: 11,
    color: "#9CA3AF",
    fontWeight: "600",
  },
  paymentNote: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 8,
    fontStyle: "italic",
  },
  paymentTxn: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 6,
    fontFamily: "monospace",
  },
  emptyPaymentContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
  },
  emptyPaymentText: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 16,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 20,
    textAlign: "center",
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },
  receiptBadge: {
    backgroundColor: "#D1FAE5",
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  receiptBadgeText: {
    fontSize: 13,
    color: "#059669",
    fontWeight: "600",
    textAlign: "center",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#6B7280",
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "#10B981",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
