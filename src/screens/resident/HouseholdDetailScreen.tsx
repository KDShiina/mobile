import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, TextInput, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { getHousehold, getHouseholdById, updateHouseholdInfo } from "@/lib/resident";
import type { Household } from "@/types/resident";
import { getUserProfile } from "@/lib/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/config/firebase";
import { useAppTheme, theme } from "@/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";

export default function HouseholdDetailScreen() {
  const { theme } = useAppTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuthRole();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<(Household & { docId?: string }) | null>(null);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [block, setBlock] = useState("");
  const [floor, setFloor] = useState("");
  const [apartment, setApartment] = useState("");
  const [area, setArea] = useState("");
  const [status, setStatus] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [headId, setHeadId] = useState("");

  const uid = profile?.uid || firebaseUser?.uid;

  useEffect(() => {
    const load = async () => {
      if (!uid) return;
      setLoading(true);
      setError(null);
      try {
        const householdId = (profile as any)?.householdId as string | undefined;
        const h = householdId ? await getHouseholdById(householdId) : await getHousehold(uid);
        if (!h) setError("Không tìm thấy thông tin hộ gia đình.");
        setData(h);
      } catch (e: any) {
        setError(e?.message || "Lỗi tải dữ liệu hộ gia đình");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  useEffect(() => {
    if (!data?.docId) return;
    const ref = doc(db, "households", data.docId);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const d = { docId: data.docId, ...(snap.data() as any) } as Household & { docId: string };
        setData(d);
      }
    });
    return unsub;
  }, [data?.docId]);

  useEffect(() => {
    if (!data) return;
    setBlock(data.block ?? "");
    setFloor(data.floor ?? "");
    setApartment(data.apartment ?? "");
    setArea(typeof data.area === "number" ? String(data.area) : data.area ?? "");
    setStatus(data.status ?? "");
    setRegistrationDate(data.registrationDate ?? "");
    setHeadId(data.headId ?? "");
  }, [data]);

  useEffect(() => {
    const fetchNames = async () => {
      const head = (data as any)?.headId as string | undefined;
      if (!head) return;
      try {
        const u: any = await getUserProfile(head);
        const display = u ? (u.name || u.displayName || u.email || head) : head;
        setMemberNames({ [head]: display });
      } catch {
        setMemberNames({ [head]: head });
      }
    };
    fetchNames();
  }, [data?.headId]);

  const onSaveInfo = async () => {
    if (!data?.docId) return;
    setSaving(true);
    setError(null);
    try {
      const partial: any = { block, floor, apartment, status, registrationDate, headId };
      const parsedArea = Number(area);
      if (!Number.isNaN(parsedArea)) partial.area = parsedArea;
      await updateHouseholdInfo(data.docId, partial);
      setEditing(false);
    } catch (e: any) {
      setError(e?.message || "Lỗi lưu thông tin hộ");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setBlock(data?.block ?? "");
    setFloor(data?.floor ?? "");
    setApartment(data?.apartment ?? "");
    setArea(typeof data?.area === "number" ? String(data.area) : (data?.area as any) ?? "");
    setStatus(data?.status ?? "");
    setRegistrationDate(data?.registrationDate ?? "");
    setHeadId(data?.headId ?? "");
  };

  if (loading) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={s.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={s.emptyContainer}>
        <Ionicons name="home-outline" size={64} color={theme.colors.textMuted} />
        <Text style={s.emptyTitle}>Không có dữ liệu</Text>
        <Text style={s.emptyText}>Không tìm thấy thông tin hộ</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[s.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      <View style={s.backRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
          style={[
            s.backButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
          ]}
        >
          <Text style={[s.backIcon, { color: theme.colors.text }]}>←</Text>
          <Text style={[s.backText, { color: theme.colors.text }]}>Quay lại</Text>
        </TouchableOpacity>
      </View>
      {/* Header */}
      <View style={s.header}>
        <View style={s.headerRow}>
          <View style={s.headerIcon}>
            <Ionicons name="document-text" size={20} color="#fff" />
          </View>
          <View style={s.headerContent}>
            <Text style={s.headerTitle}>Chi tiết hộ gia đình</Text>
            <Text style={s.headerSubtitle}>Block {data.block || "-"} • Căn {data.apartment || "-"}</Text>
          </View>
        </View>
      </View>

      {error && (
        <View style={s.errorBox}>
          <Ionicons name="alert-circle" size={16} color={theme.colors.danger} />
          <Text style={s.errorText}>{error}</Text>
        </View>
      )}

      {/* Card */}
      <View style={s.card}>
        <View style={s.cardHeader}>
          <Text style={s.cardTitle}>Thông tin căn hộ</Text>
          {!editing ? (
            <TouchableOpacity style={s.editBtn} onPress={() => setEditing(true)} activeOpacity={0.7}>
              <Ionicons name="pencil" size={14} color={theme.colors.primary} />
              <Text style={s.editBtnText}>Sửa</Text>
            </TouchableOpacity>
          ) : (
            <View style={s.actionBtns}>
              {saving ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <>
                  <TouchableOpacity style={s.cancelBtn} onPress={handleCancel} activeOpacity={0.7}>
                    <Ionicons name="close" size={18} color={theme.colors.textMuted} />
                  </TouchableOpacity>
                  <TouchableOpacity style={s.saveBtn} onPress={onSaveInfo} activeOpacity={0.7}>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={s.saveBtnText}>Lưu</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>

        {!editing ? (
          <View style={s.infoGrid}>
            {data.block && <InfoRow icon="business" label="Block" value={data.block} />}
            {data.floor && <InfoRow icon="layers" label="Tầng" value={data.floor} />}
            {data.apartment && <InfoRow icon="home" label="Căn hộ" value={data.apartment} />}
            {typeof data.area === "number" && <InfoRow icon="resize" label="Diện tích" value={`${data.area} m²`} />}
            {data.status && <InfoRow icon="bar-chart" label="Trạng thái" value={data.status} />}
            {data.registrationDate && <InfoRow icon="calendar" label="Ngày đăng ký" value={data.registrationDate} />}
            {data.headId && (
              <InfoRow icon="person" label="Chủ hộ" value={memberNames[data.headId] || data.headId} isHead />
            )}
          </View>
        ) : (
          <View style={s.formGrid}>
            <InputField icon="business" label="Block" value={block} onChangeText={setBlock} />
            <InputField icon="layers" label="Tầng" value={floor} onChangeText={setFloor} />
            <InputField icon="home" label="Căn hộ" value={apartment} onChangeText={setApartment} />
            <InputField icon="resize" label="Diện tích (m²)" value={area} onChangeText={setArea} keyboardType="numeric" />
            <InputField icon="bar-chart" label="Trạng thái" value={status} onChangeText={setStatus} />
            <InputField icon="calendar" label="Ngày đăng ký" value={registrationDate} onChangeText={setRegistrationDate} placeholder="YYYY-MM-DD" />
            <InputField icon="person" label="UID Chủ hộ" value={headId} onChangeText={setHeadId} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const InfoRow = ({ icon, label, value, isHead }: { icon: string; label: string; value: string; isHead?: boolean }) => (
  <View style={s.infoRow}>
    <View style={s.infoIconBox}>
      <Ionicons name={icon as any} size={16} color={theme.colors.primary} />
    </View>
    <View style={s.infoContent}>
      <Text style={s.infoLabel}>{label}</Text>
      <View style={s.infoValueRow}>
        <Text style={s.infoValue}>{value}</Text>
        {isHead && (
          <View style={s.headBadge}>
            <Text style={s.headBadgeText}>Chủ hộ</Text>
          </View>
        )}
      </View>
    </View>
  </View>
);

const InputField = ({ icon, label, value, onChangeText, placeholder, keyboardType }: any) => (
  <View style={s.inputGroup}>
    <View style={s.inputLabelRow}>
      <Ionicons name={icon} size={14} color={theme.colors.text} />
      <Text style={s.inputLabel}>{label}</Text>
    </View>
    <TextInput
      placeholder={placeholder || `Nhập ${label.toLowerCase()}`}
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
      style={s.input}
      placeholderTextColor={theme.colors.textMuted}
    />
  </View>
);

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  backRow: { paddingHorizontal: 16, paddingTop: 8, marginBottom: 4 },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  backIcon: { fontSize: 16, fontWeight: '700' },
  backText: { marginLeft: 6, fontWeight: '600' },
  
  // Loading
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7' },
  loadingText: { marginTop: 10, fontSize: 13, color: '#8E8E93', fontWeight: '500' },
  
  // Empty
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7', padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginTop: 16, marginBottom: 6 },
  emptyText: { fontSize: 13, color: '#8E8E93', textAlign: 'center' },
  
  // Header
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  headerContent: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginBottom: 2 },
  headerSubtitle: { fontSize: 12, color: '#8E8E93', fontWeight: '500' },
  
  // Error
  errorBox: { marginHorizontal: 16, marginTop: 12, padding: 10, backgroundColor: theme.colors.danger + '15', borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { flex: 1, color: theme.colors.danger, fontSize: 12, fontWeight: '600' },
  
  // Card
  card: { margin: 16, padding: 16, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E5E5EA' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },
  
  // Buttons
  actionBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  editBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.primary + '15', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, gap: 4 },
  editBtnText: { fontSize: 12, color: theme.colors.primary, fontWeight: '700' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.primary, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, gap: 4 },
  saveBtnText: { fontSize: 12, color: '#fff', fontWeight: '700' },
  cancelBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7', borderRadius: 8 },
  
  // Info Grid
  infoGrid: { gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#F2F2F7', borderRadius: 8 },
  infoIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#8E8E93', marginBottom: 2, fontWeight: '600', textTransform: 'uppercase' },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#1C1C1E' },
  headBadge: { backgroundColor: theme.colors.primary + '15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  headBadgeText: { fontSize: 9, fontWeight: '700', color: theme.colors.primary, textTransform: 'uppercase' },
  
  // Form
  formGrid: { gap: 12 },
  inputGroup: { gap: 6 },
  inputLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#1C1C1E', textTransform: 'uppercase' },
  input: { padding: 10, backgroundColor: '#F2F2F7', borderRadius: 8, fontSize: 13, color: '#1C1C1E', fontWeight: '500', borderWidth: 1, borderColor: 'transparent' },
});
