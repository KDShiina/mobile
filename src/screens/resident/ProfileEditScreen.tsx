import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, Alert, TouchableOpacity } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { getUserProfile, updateUserProfile } from "@/lib/auth";
import { AppButton, Card, InputField, Screen } from "@/components/ui";
import { useAppTheme } from "@/theme";

export default function ProfileEditScreen() {
  const { theme } = useAppTheme();
  const navigation = useNavigation<any>();
  const { profile, firebaseUser } = useAuthRole();
  const uid = profile?.uid || firebaseUser?.uid;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [birthDate, setBirthDate] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!uid) return;
      setLoading(true);
      try {
        const u = await getUserProfile(uid);
        setDisplayName(u?.displayName || (u as any)?.name || "");
        setEmail(u?.email || "");
        setPhone((u as any)?.phone || "");
        setAddress((u as any)?.address || (u as any)?.permanentAddress || "");
        setBirthDate((u as any)?.birthDate || (u as any)?.dateOfBirth || "");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  const onSave = async () => {
    if (!uid) return;
    setSaving(true);
    try {
      await updateUserProfile(uid, {
        displayName,
        email,
        phone,
        ...(address && { address }),
        ...(birthDate && { birthDate }),
      } as any);
      Alert.alert("Thành công", "Đã lưu thông tin tài khoản.");
    } catch (e: any) {
      Alert.alert("Lỗi", e?.message || "Không thể lưu thông tin.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 8, color: theme.colors.textMuted }}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <Screen
      title="Chỉnh sửa thông tin"
      subtitle={displayName || email}
      actions={
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.colors.surface,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: theme.colors.border,
          }}
        >
          <Text style={{ fontSize: 18, color: theme.colors.text }}>←</Text>
        </TouchableOpacity>
      }
    >
      <Card spacing="lg">
        <InputField label="Họ tên" value={displayName} onChangeText={setDisplayName} placeholder="Tên hiển thị" />
        <InputField label="Email" value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" />
        <InputField label="Số điện thoại" value={phone} onChangeText={setPhone} placeholder="Số liên lạc" keyboardType="phone-pad" />
        <InputField label="Địa chỉ" value={address} onChangeText={setAddress} placeholder="Địa chỉ" />
        <InputField label="Ngày sinh" value={birthDate} onChangeText={setBirthDate} placeholder="YYYY-MM-DD" />
        <AppButton title="Lưu thay đổi" onPress={onSave} loading={saving} style={{ marginTop: 8 }} />
      </Card>
    </Screen>
  );
}
