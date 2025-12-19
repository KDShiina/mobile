import React, { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, Alert, Modal, Image } from "react-native";
import { getAuth } from "firebase/auth";
import { listMyVisitors, cancelVisitorRegistration, subscribeMyVisitors } from "../../services/visitors";
import { useAppTheme } from "@/theme";

export default function VisitorsListScreen({ navigation, route }: any) {
  const { theme } = useAppTheme();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrId, setQrId] = useState<string | null>(null);
  const firstExpectedId = items.find((x) => x.status === "expected")?.id as string | undefined;

  async function load() {
    setLoading(true);
    const uid = getAuth().currentUser?.uid;
    if (!uid) {
      setItems([]);
      setLoading(false);
      return;
    }
    const rows = await listMyVisitors(uid);
    setItems(rows);
    setLoading(false);
  }

  useEffect(() => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) {
      setItems([]);
      setLoading(false);
      return;
    }
    const unsub = subscribeMyVisitors(uid, (rows) => {
      setItems(rows);
      setLoading(false);
    });
    return () => {
      unsub && unsub();
    };
  }, []);

  useEffect(() => {
    const id = route?.params?.showQR as string | undefined;
    if (id) setQrId(id);
  }, [route?.params?.showQR]);

  function onCancel(id: string) {
    Alert.alert(
      "Hủy đăng ký",
      "Bạn có chắc muốn hủy đăng ký khách này không?",
      [
        { text: "Không" },
        {
          text: "Có",
          style: "destructive",
          onPress: async () => {
            await cancelVisitorRegistration(id);
            load();
          },
        },
      ]
    );
  }

  function renderItem({ item }: any) {
    return (
      <View
        style={{
          padding: 10,
          borderRadius: 10,
          backgroundColor: theme.colors.surface,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <Text style={{ fontWeight: "700", color: theme.colors.text, fontSize: 13 }}>
          {item.name} - {item.phone}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
          CCCD: {item.cccd}  |  Số người: {item.people}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
          Phòng ban: {item.department}  |  Mục đích: {item.purpose}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
          Căn hộ: {item.apartment}
        </Text>

        <View
          style={{
            marginTop: 6,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              color: item.status === "canceled" ? theme.colors.danger : theme.colors.success,
              fontSize: 12,
            }}
          >
            Trạng thái: {item.status === "expected" ? "Đang chờ" : item.status === "canceled" ? "Đã hủy" : item.status}
          </Text>

          {item.status === "expected" && (
            <>
              <TouchableOpacity
                onPress={() => setQrId(item.id)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  backgroundColor: theme.colors.info,
                  marginLeft: "auto",
                  marginRight: 6,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 12 }}>Mã QR</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onCancel(item.id)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  backgroundColor: theme.colors.danger,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 12 }}>Hủy đăng ký</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={{ flex: 1, padding: 16, backgroundColor: theme.colors.background }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: theme.colors.text,
          }}
        >
          Khách của tôi
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {firstExpectedId ? (
            <TouchableOpacity
              onPress={() => setQrId(firstExpectedId)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: 10,
                backgroundColor: theme.colors.info,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "600", fontSize: 12 }}>Mã QR</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => navigation.navigate("VisitorRegister")}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 10,
              backgroundColor: theme.colors.primaryAlt,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "600" }}>+ Đăng ký</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <Text style={{ color: theme.colors.text }}>Đang tải...</Text>
      ) : (
        <FlatList data={items} keyExtractor={(it) => it.id} renderItem={renderItem} />
      )}

      <Modal
        visible={!!qrId}
        transparent
        animationType="fade"
        onRequestClose={() => setQrId(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.5)",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View
            style={{
              backgroundColor: theme.colors.surface,
              padding: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: theme.colors.border,
              alignItems: "center",
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", color: theme.colors.text, marginBottom: 10 }}>
              Mã QR đăng ký khách
            </Text>
            {qrId ? (
              <Image
                source={{
                  uri: `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(qrId)}&margin=0`,
                }}
                style={{ width: 260, height: 260, borderRadius: 6 }}
              />
            ) : null}
            <TouchableOpacity
              onPress={() => setQrId(null)}
              style={{
                marginTop: 14,
                backgroundColor: theme.colors.primaryAlt,
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "600" }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
