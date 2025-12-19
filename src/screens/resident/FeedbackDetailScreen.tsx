import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, Image, TouchableOpacity, Modal, StyleSheet, ScrollView } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, Card, EmptyState, Pill, Screen } from "@/components/ui";
import { db } from "@/config/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import type { Feedback } from "@/types/resident";
import { useAuthRole } from "@/hooks/useAuthRole";
import { deleteFeedback } from "@/lib/resident";
import { useAppTheme } from "@/theme";

export default function FeedbackDetailScreen({ route, navigation }: any) {
  const { theme } = useAppTheme();
  const nav = useNavigation<any>();
  const { id } = route.params || {};
  const [item, setItem] = useState<Feedback | null>(null);
  const { profile, firebaseUser } = useAuthRole();
  const [deleting, setDeleting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const ref = doc(db, "feedback", id);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) setItem({ id: snap.id, ...(snap.data() as any) });
    });
    return unsub;
  }, [id]);

  if (!item) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const isOpen = item.status === "open";

  return (
    <Screen
      title="Chi tiết góp ý"
      subtitle={new Date(item.createdAt).toLocaleDateString("vi-VN")}
    >
      <TouchableOpacity style={styles.backRow} onPress={() => nav.goBack()}>
        <Ionicons name="arrow-back" size={18} color={theme.colors.text} />
        <Text style={{ marginLeft: 6, color: theme.colors.text }}>Quay lại</Text>
      </TouchableOpacity>

      <Card title="Trạng thái">
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Pill label={isOpen ? "Đang xử lý" : "Hoàn thành"} tone={isOpen ? "info" : "success"} />
          {item.anonymous ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Ionicons name="lock-closed-outline" size={14} color={theme.colors.textMuted} />
              <Text style={{ color: theme.colors.textMuted }}>Ẩn danh</Text>
            </View>
          ) : null}
        </View>
      </Card>

      <Card title="Nội dung">
        <Text style={{ color: theme.colors.text, lineHeight: 22 }}>{item.message}</Text>
        {item.images && item.images.length > 0 ? (
          <View style={styles.images}>
            {item.images.map((u, i) => (
              <TouchableOpacity key={`${u}-${i}`} onPress={() => setSelectedImage(u)} activeOpacity={0.85}>
                <Image source={{ uri: u }} style={styles.img} />
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <EmptyState title="Không có hình ảnh" message="Bạn có thể thêm ảnh khi gửi góp ý lần sau." />
        )}
      </Card>

      <Card title="Phản hồi" subtitle="Từ Ban quản lý">
        {item.responses && item.responses.length > 0 ? (
          item.responses.map((r) => (
            <View key={r.id} style={styles.response}>
              <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{r.message}</Text>
              <Text style={{ color: theme.colors.textMuted, marginTop: 4 }}>
                {new Date(r.createdAt).toLocaleDateString("vi-VN")} •{" "}
                {new Date(r.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
          ))
        ) : (
          <EmptyState title="Chưa có phản hồi" message="Ban quản lý sẽ phản hồi sớm nhất." />
        )}
      </Card>

      {item.createdByUid === (profile?.uid || firebaseUser?.uid) ? (
        <AppButton
          title="Xóa góp ý"
          variant="danger"
          onPress={async () => {
            setDeleting(true);
            try {
              await deleteFeedback(id);
              navigation.goBack();
            } finally {
              setDeleting(false);
            }
          }}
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
            <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)}>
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
    marginTop: 12,
  },
  img: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  response: {
    padding: 12,
    backgroundColor: "#F6F8FB",
    borderRadius: 12,
    marginBottom: 10,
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
  closeButton: {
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
    height: 420,
  },
});
