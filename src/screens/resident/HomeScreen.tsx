import React, { useEffect, useMemo, useState } from "react";
import {
  View, Text, TouchableOpacity, ActivityIndicator, ScrollView,
  StyleSheet, RefreshControl, Image, Dimensions
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { getInvoicesByApartment, getInvoicesByResident } from "@/lib/invoice";
import { useAppTheme } from "@/theme";
import type { Invoice } from "@/types/invoice";
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

/* ---------- Brand ---------- */
const BRAND = {
  green: "#10B981",
  greenDark: "#065F46",
  greenLight: "#ECFDF5",
  textDark: "#111827",
  textMuted: "#6B7280",
  border: "#E5E7EB",
  gradientStart: "#059669",
  gradientEnd: "#10B981",
};

/* ---------- Config banner ---------- */
const projectName = "MIDORI PARK – THE GLORY";
const tagline = "Nơi an cư lý tưởng giữa lòng thành phố";
const logoUrl = "https://www.midoripark-theglory.com/assets/img/common/logo_shine.png";

/* ---------- Utils ---------- */
function vnd(n?: number) {
  if (typeof n !== "number") return "";
  try { return new Intl.NumberFormat("vi-VN").format(n) + " ₫"; }
  catch { return `${n?.toLocaleString?.() ?? n} ₫`; }
}
function sumPayments(p?: any[]) { return (p || []).reduce((s, x) => s + (Number(x.amount) || 0), 0); }
function statusConfig(s: Invoice["status"]) {
  switch (s) {
    case "PAID": return { color: "#10B981", bg: "#D1FAE5", label: "Đã thanh toán", icon: "✓" };
    case "PARTIAL": return { color: "#3B82F6", bg: "#DBEAFE", label: "Đang thanh toán", icon: "⏳" };
    case "OVERDUE": return { color: "#EF4444", bg: "#FEE2E2", label: "Quá hạn", icon: "⚠" };
    case "UNPAID": return { color: "#F59E0B", bg: "#FEF3C7", label: "Chưa thanh toán", icon: "○" };
    default: return { color: "#6B7280", bg: "#F3F4F6", label: "Nháp", icon: "•" };
  }
}
function greet() {
  const h = new Date().getHours();
  if (h < 11) return "Chào buổi sáng";
  if (h < 14) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

/* ---------- Hero Banner with Gradient ---------- */
function HeroBanner({
  name,
  tagline,
  logo,
  apartment,
  firstName,
  onPrimary,
  onSecondary,
}: {
  name: string; tagline?: string; logo?: string;
  apartment?: string; firstName?: string;
  onPrimary: () => void; onSecondary: () => void;
}) {
  return (
    <View style={styles.heroWrap}>
      <LinearGradient
        colors={[BRAND.gradientStart, BRAND.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        {/* Decorative circles */}
        <View style={styles.decorCircle1} />
        <View style={styles.decorCircle2} />
        
        {/* Logo */}
        {!!logo && (
          <Image
            source={{ uri: logo }}
            style={styles.heroLogo}
            resizeMode="contain"
          />
        )}

        {/* Project name */}
        <Text style={styles.heroName}>{name}</Text>

        {/* Greeting */}
        <View style={styles.greetingRow}>
          <Text style={styles.greetingIcon}>👋</Text>
          <Text style={styles.heroHello}>
            {greet()}{firstName ? `, ${firstName}` : ""}
          </Text>
        </View>

        {apartment && (
          <View style={styles.apartmentBadge}>
            <Text style={styles.apartmentIcon}>🏠</Text>
            <Text style={styles.apartmentText}>Căn hộ {apartment}</Text>
          </View>
        )}

        {!!tagline && (
          <Text style={styles.heroTagline}>{tagline}</Text>
        )}

        {/* CTA Buttons */}
        <View style={styles.heroActions}>
          <TouchableOpacity onPress={onPrimary} activeOpacity={0.8} style={styles.btnPrimary}>
            <Text style={styles.btnPrimaryText}>📋 Xem hóa đơn</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onSecondary} activeOpacity={0.8} style={styles.btnSecondary}>
            <Text style={styles.btnSecondaryText}>💬 Góp ý</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
}

/* ---------- Screen ---------- */
export default function ResidentHomeScreen() {
  const { theme } = useAppTheme();
  const navigation: any = useNavigation();
  const { profile, firebaseUser } = useAuthRole();
  const uid = profile?.uid || firebaseUser?.uid;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const displayName = profile?.displayName || profile?.email || "Cư dân";
  const firstName = displayName.split(" ")[0];
  const apartment = (profile as any)?.apartment as string | undefined;

  async function loadInvoices(isRefresh = false) {
    if (!uid) return;
    try {
      isRefresh ? setRefreshing(true) : setLoading(true);
      const merged: Record<string, Invoice> = {};
      (await getInvoicesByResident(uid)).forEach((i) => (merged[i.id] = i));
      if (apartment) (await getInvoicesByApartment(apartment)).forEach((i) => (merged[i.id] = i));
      const arr = Object.values(merged).sort(
        (a, b) => new Date(b.createdAt as any).getTime() - new Date(a.createdAt as any).getTime()
      );
      setInvoices(arr);
    } catch (e) {
      console.error(e);
      setInvoices([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { loadInvoices(false); /* eslint-disable-line */ }, [uid, apartment]);
  const onRefresh = () => loadInvoices(true);

  const unpaidSum = useMemo(() => {
    const waiting = invoices.filter((i) => ["UNPAID", "PARTIAL", "OVERDUE"].includes(i.status));
    return waiting.reduce((acc, i) => acc + Math.max((Number(i.total) || 0) - sumPayments(i.payments), 0), 0);
  }, [invoices]);
  const recentInvoices = useMemo(() => invoices.slice(0, 3), [invoices]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={BRAND.green} />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={BRAND.green}
          colors={[BRAND.green]}
        />
      }
    >
      {/* Hero Banner */}
      <HeroBanner
        name={projectName}
        tagline={tagline}
        logo={logoUrl}
        apartment={apartment}
        firstName={firstName}
        onPrimary={() => navigation.navigate("Invoices")}
        onSecondary={() => navigation.navigate("Feedback")}
      />

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#F9FAFB" 
  },

  loadingContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    backgroundColor: "#F9FAFB" 
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: BRAND.textMuted,
    fontWeight: "600",
  },

  /* HERO */
  heroWrap: { 
    marginHorizontal: 16, 
    marginTop: 16,
    marginBottom: 20,
  },
  heroCard: {
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000", 
    shadowOpacity: 0.15, 
    shadowRadius: 20, 
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    overflow: "hidden",
    position: "relative",
  },
  decorCircle1: {
    position: "absolute",
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  decorCircle2: {
    position: "absolute",
    bottom: -30,
    left: -30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  heroLogo: { 
    width: 160, 
    height: 42, 
    marginBottom: 16,
    tintColor: "#FFFFFF",
  },
  heroName: { 
    fontSize: 22, 
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.3,
    textShadowColor: "rgba(0,0,0,0.1)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  greetingIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  heroHello: { 
    fontSize: 14,
    color: "rgba(255,255,255,0.95)",
    fontWeight: "600",
  },
  apartmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 12,
  },
  apartmentIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  apartmentText: {
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "700",
  },
  heroTagline: { 
    marginTop: 8,
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "500",
    lineHeight: 18,
  },
  heroActions: { 
    flexDirection: "row", 
    gap: 10, 
    marginTop: 20,
  },

  btnPrimary: { 
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingVertical: 14, 
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  btnPrimaryText: { 
    fontWeight: "800", 
    fontSize: 14,
    color: BRAND.greenDark,
  },
  btnSecondary: { 
    flex: 1,
    paddingVertical: 14, 
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  btnSecondaryText: { 
    fontWeight: "700", 
    fontSize: 14,
    color: "#FFFFFF",
  },

  /* Stats Cards */
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  statCardSecondary: {
    backgroundColor: BRAND.greenLight,
  },
  statIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: BRAND.greenLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  statIconWrapSecondary: {
    backgroundColor: "#FFFFFF",
  },
  statIcon: {
    fontSize: 24,
  },
  statContent: {
    flex: 1,
    justifyContent: "center",
  },
  statLabel: { 
    fontSize: 12, 
    color: BRAND.textMuted, 
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "900",
    color: BRAND.textDark,
  },

  /* Section */
  section: { 
    marginHorizontal: 16,
  },
  sectionHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "flex-start",
    marginBottom: 16,
  },
  sectionTitle: { 
    fontSize: 20, 
    fontWeight: "900",
    color: BRAND.textDark,
    letterSpacing: 0.2,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: BRAND.textMuted,
    marginTop: 2,
    fontWeight: "500",
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: BRAND.greenLight,
    borderRadius: 8,
  },
  sectionLink: { 
    fontSize: 13, 
    fontWeight: "700",
    color: BRAND.green,
  },
  sectionLinkIcon: {
    fontSize: 16,
    color: BRAND.green,
    fontWeight: "700",
    marginLeft: 2,
  },

  emptyCard: { 
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#F3F4F6",
    borderStyle: "dashed",
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: { 
    fontSize: 16,
    fontWeight: "700",
    color: BRAND.textDark,
  },
  emptySubtext: {
    fontSize: 13,
    color: BRAND.textMuted,
    marginTop: 4,
  },

  /* Invoice Items */
  invoiceItem: { 
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  invoiceItemFirst: {
    borderWidth: 2,
    borderColor: BRAND.green,
    shadowOpacity: 0.1,
  },
  invoiceHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "flex-start",
  },
  invoiceInfo: { 
    flex: 1,
  },
  invoiceMonth: { 
    fontSize: 16, 
    fontWeight: "800",
    color: BRAND.textDark,
    marginBottom: 4,
  },
  invoiceApt: { 
    fontSize: 12,
    color: BRAND.textMuted,
    fontWeight: "600",
  },
  invoiceStatus: { 
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  invoiceStatusText: { 
    fontSize: 11, 
    fontWeight: "800",
  },

  invoiceDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 14,
  },

  invoiceAmount: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "flex-end",
    marginBottom: 12,
  },
  amountLabel: {
    fontSize: 11,
    color: BRAND.textMuted,
    fontWeight: "600",
    marginBottom: 4,
  },
  invoiceTotal: { 
    fontSize: 18, 
    fontWeight: "900",
    color: BRAND.textDark,
  },
  remainingBadge: {
    alignItems: "flex-end",
  },
  remainingLabel: {
    fontSize: 10,
    color: BRAND.textMuted,
    fontWeight: "600",
    marginBottom: 2,
  },
  invoiceRemaining: { 
    fontSize: 14, 
    fontWeight: "800",
    color: "#F59E0B",
  },
  paidIcon: {
    fontSize: 14,
    color: BRAND.green,
    marginBottom: 2,
  },
  invoicePaid: { 
    fontSize: 13, 
    fontWeight: "700",
    color: BRAND.green,
  },

  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  progressTrack: { 
    flex: 1,
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "#E5E7EB",
  },
  progressFill: { 
    height: 8,
    borderRadius: 999,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "800",
    color: BRAND.textMuted,
    minWidth: 35,
    textAlign: "right",
  },
});
