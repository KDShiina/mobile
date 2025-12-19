import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { AppButton, Card, InputField, Pill, Screen } from "@/components/ui";
import { useAppTheme } from "@/theme";
import { signUp } from "@/lib/auth";
import { ROLES, type Role, toRole } from "@/types/role";

export default function RegisterScreen({ route, navigation }: any) {
  const { theme } = useAppTheme();
  const defaultRole: Role = toRole(route?.params?.role, ROLES.RESIDENT);
  const allowChooseRole: boolean = route?.params?.allowChooseRole ?? false;

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(defaultRole);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const onSubmit = async () => {
    setErr(null);
    setOk(false);
    try {
      await signUp({ email: email.trim(), password, displayName, role });
      setOk(true);
    } catch (e: any) {
      setErr(e?.message || "Đăng ký thất bại");
    }
  };

  return (
    <Screen title="Tạo tài khoản" subtitle="Thông tin sẽ được đồng bộ cùng hệ thống cư dân">
      <Card spacing="lg">
        <InputField
          label="Họ tên hiển thị"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Nguyễn Văn A"
        />
        <InputField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="example@email.com"
          keyboardType="email-address"
        />
        <InputField
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          placeholder="Ít nhất 6 ký tự"
          secureTextEntry
        />

        {allowChooseRole ? (
          <View style={{ marginTop: 4 }}>
            <Text style={{ color: theme.colors.text, fontWeight: "600", marginBottom: 8 }}>Chọn vai trò</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {[ROLES.ADMIN, ROLES.STAFF, ROLES.RESIDENT].map((r) => (
                <TouchableOpacity key={r} onPress={() => setRole(r)} activeOpacity={0.9}>
                  <Pill
                    label={r === ROLES.ADMIN ? "Admin" : r === ROLES.STAFF ? "Nhân viên" : "Cư dân"}
                    tone={role === r ? "primary" : "neutral"}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        {err ? <Text style={{ color: theme.colors.danger, marginTop: 8 }}>{err}</Text> : null}
        {ok ? <Text style={{ color: theme.colors.primaryAlt, marginTop: 8 }}>Đăng ký thành công!</Text> : null}

        <AppButton title="Tạo tài khoản" onPress={onSubmit} style={{ marginTop: 12 }} />
        <AppButton
          title="Quay lại đăng nhập"
          variant="outline"
          onPress={() => navigation.goBack()}
          style={{ marginTop: 10 }}
        />
      </Card>
    </Screen>
  );
}
