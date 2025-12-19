import React, { useState } from "react";
import { Text, TouchableOpacity } from "react-native";
import { AppButton, Card, InputField, Screen } from "@/components/ui";
import { useAuthRole } from "@/hooks/useAuthRole";
import { createNotification } from "@/lib/notifications";
import { useAppTheme } from "@/theme";

export default function NotificationCreateScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [scheduledAtText, setScheduledAtText] = useState(""); // YYYY-MM-DD HH:mm
  const [publishing, setPublishing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const parseDateTime = (txt: string): number | undefined => {
    try {
      if (!txt.trim()) return undefined;
      const [d, t] = txt.trim().split(" ");
      const [Y, M, D] = d.split("-").map((x) => Number(x));
      const [h, m] = (t || "00:00").split(":").map((x) => Number(x));
      const when = new Date(Y, (M - 1) || 0, D || 1, h || 0, m || 0).getTime();
      if (!isFinite(when)) return undefined;
      return when;
    } catch {
      return undefined;
    }
  };

  const onSubmit = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    if (!title.trim() || !message.trim()) {
      setErr("Vui lòng nhập tiêu đề và nội dung");
      return;
    }
    setErr(null);
    setPublishing(true);
    try {
      const when = parseDateTime(scheduledAtText);
      await createNotification({
        id: "" as any,
        title: title.trim(),
        message: message.trim(),
        audience: "all",
        createdByUid: uid,
        published: false,
        scheduledAt: when,
      } as any);
      navigation.goBack();
    } catch (e: any) {
      setErr(e?.message || "Tạo thông báo thất bại");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Screen
      title="Tạo thông báo"
      subtitle="Gửi tin đến cư dân"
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
        <InputField label="Tiêu đề" value={title} onChangeText={setTitle} placeholder="Tiêu đề" />
        <InputField
          label="Nội dung"
          value={message}
          onChangeText={setMessage}
          multiline
          rows={5}
          placeholder="Nội dung thông báo"
          error={err || undefined}
        />
        <InputField
          label="Lịch gửi (YYYY-MM-DD HH:mm)"
          value={scheduledAtText}
          onChangeText={setScheduledAtText}
          placeholder="2025-10-31 08:30"
        />
        {err ? <Text style={{ color: theme.colors.danger }}>{err}</Text> : null}
        <AppButton title="Lưu (chưa xuất bản)" onPress={onSubmit} loading={publishing} style={{ marginTop: 8 }} />
      </Card>
    </Screen>
  );
}
