import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { AppButton, Card, InputField, Screen } from "@/components/ui";
import { useAppTheme } from "@/theme";
import { signIn } from "../../lib/auth";

export default function LoginScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setErr(null);
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (e: any) {
      setErr(e?.message || "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      {/* Logo */}
      <View style={{ alignItems: "center", marginBottom: 20 }}>
        <Image
          source={{ uri: "https://www.midoripark-theglory.com/assets/img/common/logo_shine.png" }}
          style={{ width: 120, height: 120, resizeMode: "contain" }}
        />
      </View>

      <Card spacing="lg">
        <InputField
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          placeholder="example@email.com"
        />
        <InputField
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
        />

        {err ? (
          <Text
            style={{
              color: theme.colors.danger,
              fontWeight: "600",
              marginTop: 4,
            }}
          >
            {err}
          </Text>
        ) : null}

        <AppButton
          title="Đăng nhập"
          onPress={onSubmit}
          loading={loading}
          style={{ marginTop: 12 }}
        />

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: 14,
          }}
        >
          <TouchableOpacity>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontWeight: "600",
              }}
            >
              Quên mật khẩu?
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation?.navigate?.("Register")}
          >
            <Text
              style={{
                color: theme.colors.primary,
                fontWeight: "700",
              }}
            >
              Tạo tài khoản
            </Text>
          </TouchableOpacity>
        </View>
      </Card>
    </Screen>
  );
}
