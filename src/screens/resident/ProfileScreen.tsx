import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Modal } from "react-native";
import { useNavigation } from "@react-navigation/native";
import LogoutButton from "@/components/LogoutButton";
import { useAuthRole } from "@/hooks/useAuthRole";
import { getUserProfile, changePassword } from "@/lib/auth";
import Constants from "expo-constants";
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from "@/theme";
import { ensurePermissions } from "@/lib/notifier";
import Ionicons from "@expo/vector-icons/Ionicons";

export default function ResidentProfileScreen() {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const navigation = useNavigation<any>();
  const uid = profile?.uid || firebaseUser?.uid;
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [birthDate, setBirthDate] = useState("");
  
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);
  const [permStatus, setPermStatus] = useState<"unknown"|"granted"|"denied"|"unavailable">("unknown");

  async function refreshNotifPermission() {
    try {
      const Notifications = require('expo-notifications');
      const s = await Notifications.getPermissionsAsync?.();
      const status = (s?.status as string) || (s?.granted ? 'granted' : 'denied');
      setPermStatus((status === 'granted' ? 'granted' : (status === 'denied' ? 'denied' : 'unknown')) as any);
    } catch {
      setPermStatus('unavailable');
    }
  }

  useEffect(() => {
    const load = async () => {
      if (!uid) return;
      setLoading(true);
      try {
        const u = await getUserProfile(uid);
        setDisplayName(u?.displayName || "");
        setEmail(u?.email || "");
        setPhone((u as any)?.phone || "");
        setAddress((u as any)?.address || "");
        setBirthDate((u as any)?.birthDate || "");
        setNotifEnabled((u as any)?.notifEnabled ?? true);
        setEmailNotif((u as any)?.emailNotif ?? true);
      } finally {
        setLoading(false);
      }
    };
    load();
    refreshNotifPermission();
  }, [uid]);

  const [pwdModal, setPwdModal] = useState(false);
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);

  const onChangePassword = () => {
    setOldPwd("");
    setNewPwd("");
    setConfirmPwd("");
    setPwdModal(true);
  };

  const onConfirmChangePassword = async () => {
    if (!oldPwd || !newPwd || !confirmPwd) {
      Alert.alert("Đổi mật khẩu", "Vui lòng nhập đầy đủ trường.");
      return;
    }
    if (newPwd.length < 6) {
      Alert.alert("Đổi mật khẩu", "Mật khẩu mới phải từ 6 ký tự trở lên.");
      return;
    }
    if (newPwd !== confirmPwd) {
      Alert.alert("Đổi mật khẩu", "Xác nhận mật khẩu không khớp.");
      return;
    }
    try {
      setPwdSaving(true);
      await changePassword(oldPwd, newPwd);
      setPwdModal(false);
      Alert.alert("Thành công", "Đã đổi mật khẩu.");
    } catch (e: any) {
      const msg = e?.message || String(e) || "Đổi mật khẩu thất bại";
      Alert.alert("Đổi mật khẩu", msg);
    } finally {
      setPwdSaving(false);
    }
  };

  const onDeleteAccount = () => {
    Alert.alert("Xóa tài khoản", "Bạn có chắc chắn muốn xóa tài khoản? Hành động này không thể hoàn tác.",
      [
        { text: "Hủy", style: "cancel" },
        { text: "Xóa", style: "destructive", onPress: () => Alert.alert("Tính năng chưa hỗ trợ") }
      ]);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <LinearGradient colors={["#2563EB", "#10B981"]} style={styles.header}>
        <Text style={styles.headerProject}>MIDORI PARK</Text>
        <Text style={styles.headerTitle}>Tài khoản của bạn</Text>
        <Text style={styles.headerSubtitle}>Quản lý thông tin và bảo mật</Text>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

          <TouchableOpacity style={styles.outlineBtn} onPress={() => navigation.navigate("ProfileEdit")}>
            <Text style={styles.outlineBtnText}>Xem/Chỉnh sửa thông tin</Text>
          </TouchableOpacity>

          <View style={styles.infoList}>
            <InfoRow icon="person-circle-outline" label="Họ tên" value={displayName || "Chưa cập nhật"} />
            <InfoRow icon="mail-outline" label="Email" value={email || "Chưa cập nhật"} />
            <InfoRow icon="call-outline" label="Số điện thoại" value={phone || "Chưa cập nhật"} />
            {address ? <InfoRow icon="home-outline" label="Địa chỉ" value={address} /> : null}
            {birthDate ? <InfoRow icon="calendar-outline" label="Ngày sinh" value={birthDate} /> : null}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Thông báo</Text>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.label}>Thông báo đẩy</Text>
              <Text style={styles.helper}>Quyền: {permStatus}</Text>
            </View>
            <Switch value={notifEnabled} onValueChange={setNotifEnabled} trackColor={{ false: "#E5E7EB", true: theme.colors.primary }} thumbColor={notifEnabled ? "#fff" : "#f4f3f4"} />
          </View>
          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.label}>Email thông báo</Text>
              <Text style={styles.helper}>Nhận bản sao qua email</Text>
            </View>
            <Switch value={emailNotif} onValueChange={setEmailNotif} trackColor={{ false: "#E5E7EB", true: theme.colors.primary }} thumbColor={emailNotif ? "#fff" : "#f4f3f4"} />
          </View>
          <TouchableOpacity style={styles.outlineBtn} onPress={ensurePermissions}>
            <Text style={styles.outlineBtnText}>Kiểm tra quyền thông báo</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Bảo mật</Text>
          <TouchableOpacity style={styles.outlineBtn} onPress={onChangePassword}>
            <Text style={styles.outlineBtnText}>Đổi mật khẩu</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={onDeleteAccount}>
            <Text style={styles.deleteBtnText}>Xóa tài khoản</Text>
          </TouchableOpacity>
        </View>

        <LogoutButton />
        <Text style={{ marginTop: 12, color: "#94A3B8", textAlign: "center" }}>App version: {Constants.expoConfig?.version}</Text>
      </View>

      <Modal
        visible={pwdModal}
        transparent
        animationType="fade"
        onRequestClose={() => setPwdModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Đổi mật khẩu</Text>
            
            <Text style={styles.label}>Mật khẩu hiện tại</Text>
            <TextInput value={oldPwd} onChangeText={setOldPwd} style={styles.input} secureTextEntry placeholder="••••••" placeholderTextColor="#94A3B8" />

            <Text style={styles.label}>Mật khẩu mới</Text>
            <TextInput value={newPwd} onChangeText={setNewPwd} style={styles.input} secureTextEntry placeholder="Tối thiểu 6 ký tự" placeholderTextColor="#94A3B8" />

            <Text style={styles.label}>Nhập lại mật khẩu mới</Text>
            <TextInput value={confirmPwd} onChangeText={setConfirmPwd} style={styles.input} secureTextEntry placeholder="Nhập lại" placeholderTextColor="#94A3B8" />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setPwdModal(false)}>
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={onConfirmChangePassword} disabled={pwdSaving}>
                {pwdSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalSaveText}>Lưu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={theme.colors.primary} style={{ marginRight: 10 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F5F9" },
  header: { padding: 24, paddingTop: 36, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: "hidden" },
  headerProject: { color: "#E0F2FE", letterSpacing: 1, fontWeight: "700", fontSize: 12 },
  headerTitle: { color: "#fff", fontSize: 24, fontWeight: "900", marginTop: 6 },
  headerSubtitle: { color: "rgba(255,255,255,0.9)", marginTop: 4 },
  content: { padding: 16, gap: 14 },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 2, borderWidth: 1, borderColor: "#E2E8F0" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A", marginBottom: 12 },
  field: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: "600", color: "#0F172A", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 12, backgroundColor: "#F8FAFC", color: "#0F172A" },
  helper: { color: "#94A3B8", marginTop: 4 },
  saveBtn: { backgroundColor: "#0EA5E9", paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 4 },
  saveBtnText: { color: "#fff", fontWeight: "700" },
  infoList: { marginTop: 8, gap: 10 },
  infoRow: { flexDirection: "row", alignItems: "center" },
  infoLabel: { fontSize: 12, color: "#64748B" },
  infoValue: { fontSize: 14, color: "#0F172A", fontWeight: "700" },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  outlineBtn: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 6 },
  outlineBtnText: { color: "#0F172A", fontWeight: "700" },
  deleteBtn: { backgroundColor: "#FEE2E2", paddingVertical: 12, borderRadius: 12, alignItems: "center", marginTop: 8 },
  deleteBtnText: { color: "#EF4444", fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 16 },
  modalContent: { borderRadius: 16, padding: 16, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  modalTitle: { fontSize: 18, fontWeight: "800", marginBottom: 12 },
  modalButtons: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, gap: 10 },
  modalCancel: { flex: 1, borderWidth: 1, borderColor: "#E2E8F0", paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  modalCancelText: { color: "#0F172A", fontWeight: "700" },
  modalSave: { flex: 1, backgroundColor: "#0EA5E9", paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  modalSaveText: { color: "#fff", fontWeight: "700" },
});
