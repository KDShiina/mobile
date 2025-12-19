import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, Image, TouchableOpacity, Modal, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { AppButton, Card, EmptyState, InputField, Pill, Screen } from "@/components/ui";
import { useAuthRole } from "@/hooks/useAuthRole";
import { subscribeIncidentById, updateIncident, appendIncidentImages, deleteIncident } from "@/lib/resident";
import { pickImage, uploadImage } from "@/lib/media";
import { useAppTheme } from "@/theme";

function statusLabel(s: string) {
  switch (s) {
    case "pending":
      return "Chờ xử lý";
    case "in_progress":
      return "Đang xử lý";
    case "resolved":
      return "Đã xử lý";
    default:
      return s;
  }
}

function statusTone(s: string) {
  switch (s) {
    case "pending":
      return "warning" as const;
    case "in_progress":
      return "info" as const;
    case "resolved":
      return "success" as const;
    default:
      return "neutral" as const;
  }
}

export default function IncidentDetailScreen({ route, navigation }: any) {
  const { theme } = useAppTheme();
  const nav = useNavigation<any>();
  const { id } = route.params || {};
  const { profile, firebaseUser } = useAuthRole();
  const [item, setItem] = useState<any | null>(null);
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = subscribeIncidentById(id, (i) => {
      setItem(i);
      if (i?.description != null) setDesc(i.description);
    });
    return unsub;
  }, [id]);

  const canEditOwner = !!item && item.createdByUid === (profile?.uid || firebaseUser?.uid);
  const canEditContent = canEditOwner && item?.status !== "pending";

  const onSave = async () => {
    if (!canEditContent) return;
    setSaving(true);
    setErr(null);
    try {
      await updateIncident(id, { description: desc });
    } catch (e: any) {
      setErr(e?.message || "Lỗi lưu cập nhật");
    } finally {
      setSaving(false);
    }
  };

  const onAddImage = async () => {
    if (!canEditContent) return;
    try {
      const uri = await pickImage();
      if (!uri) return;
      setUploading(true);
      setErr(null);
      try {
        const uid = profile?.uid || firebaseUser?.uid || "unknown";
        const url = await uploadImage(uri, `incidents/${uid}/${id}/${Date.now()}.jpg`);
        await appendIncidentImages(id, [url]);
      } finally {
        setUploading(false);
      }
    } catch (e: any) {
      if (String(e?.message).includes("PERMISSION_DENIED")) {
        setErr("Ứng dụng cần quyền truy cập Ảnh. Vui lòng cấp quyền trong Cài đặt.");
      } else {
        setErr(e?.message || "Không thể mở thư viện ảnh");
      }
    }
  };

  const onDelete = async () => {
    if (!canEditOwner) return;
    setDeleting(true);
    setErr(null);
    try {
      await deleteIncident(id);
      navigation.goBack();
    } catch (e: any) {
      setErr(e?.message || "Xoá sự cố thất bại");
    } finally {
      setDeleting(false);
    }
  };

  if (!item) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const tone = statusTone(item.status);

  return (
    <Screen
      title={item.title || "Chi tiết sự cố"}
      subtitle={new Date(item.updatedAt).toLocaleDateString("vi-VN")}
    >
      <TouchableOpacity style={styles.backRow} onPress={() => nav.goBack()}>
        <Ionicons name="arrow-back" size={18} color={theme.colors.text} />
        <Text style={{ marginLeft: 6, color: theme.colors.text }}>Quay lại</Text>
      </TouchableOpacity>

      {err ? (
        <Card>
          <Text style={{ color: theme.colors.danger, fontWeight: "600" }}>{err}</Text>
        </Card>
      ) : null}

      <Card title="Trạng thái">
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Pill label={statusLabel(item.status)} tone={tone} />
          {canEditOwner ? (
            <Text style={{ color: theme.colors.textMuted }}>
              Cập nhật {new Date(item.updatedAt).toLocaleString("vi-VN")}
            </Text>
          ) : null}
        </View>
      </Card>

      <Card title="Mô tả">
        <InputField
          value={desc}
          onChangeText={setDesc}
          multiline
          rows={5}
          placeholder="Nhập mô tả chi tiết..."
          helperText={!canEditContent && canEditOwner ? "Đang chờ xử lý - không thể chỉnh sửa" : undefined}
        />
        {canEditContent ? (
          <AppButton title="Lưu" onPress={onSave} loading={saving} />
        ) : null}
      </Card>

      <Card
        title="Hình ảnh"
        right={
          canEditContent ? (
            <AppButton
              title="Thêm"
              size="sm"
              variant="outline"
              onPress={onAddImage}
              loading={uploading}
            />
          ) : null
        }
      >
        {item.images && item.images.length > 0 ? (
          <View style={styles.images}>
            {item.images.map((u: string, idx: number) => (
              <TouchableOpacity key={`${u}-${idx}`} onPress={() => setSelectedImage(u)} activeOpacity={0.85}>
                <Image source={{ uri: u }} style={styles.img} />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <EmptyState title="Chưa có hình ảnh" message="Thêm ảnh để mô tả sự cố rõ hơn." />
        )}
      </Card>

      {canEditOwner ? (
        <AppButton
          title="Xoá sự cố"
          variant="danger"
          onPress={onDelete}
          loading={deleting}
        />
      ) : null}

      <Modal
        visible={selectedImage !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedImage(null)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSelectedImage(null)}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedImage(null)}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
            <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
              {selectedImage ? <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" /> : null}
            </ScrollView>
          </TouchableOpacity>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backRow: { flexDirection: "row", alignItems: "center", marginTop: 4, marginBottom: 8, paddingVertical: 4 },
  images: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  img: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  closeBtn: {
    position: "absolute",
    top: 40,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  fullImage: {
    width: "100%",
    height: 400,
  },
});
