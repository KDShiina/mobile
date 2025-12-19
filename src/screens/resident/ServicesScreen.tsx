import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useAppTheme } from "@/theme";
import { useNavigation } from "@react-navigation/native";

export default function ServicesScreen() {
  const navigation: any = useNavigation();
  const { theme } = useAppTheme();
  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: theme.colors.background }}>
      <Text style={{ fontSize: 18, fontWeight: "700", marginBottom: 12, color: theme.colors.text }}>Dịch vụ cư dân</Text>
              <TouchableOpacity
          onPress={() => navigation.navigate("VisitorsList")}
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 10, padding: 16 }}
        >
          <Text style={{ fontWeight: "700", marginBottom: 4, color: theme.colors.text }}>��ng k? kh�ch</Text>
          <Text style={{ color: theme.colors.text, opacity: 0.7 }}>��ng k?/h?y ��ng k? ng�?i th�n, b?n b� gh� th�m.</Text>
        </TouchableOpacity>        <TouchableOpacity
          onPress={() => navigation.navigate("Incidents")}
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 10, padding: 16 }}
        >
          <Text style={{ fontWeight: "700", marginBottom: 4, color: theme.colors.text }}>Báo cáo sự cố</Text>
          <Text style={{ color: theme.colors.text, opacity: 0.7 }}>Tạo và theo dõi xử lý sự cố trong căn hộ/khu vực.</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate("Feedback")}
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 10, padding: 16 }}
        >
          <Text style={{ fontWeight: "700", marginBottom: 4, color: theme.colors.text }}>Góp ý/Phản hồi</Text>
          <Text style={{ color: theme.colors.text, opacity: 0.7 }}>Gửi góp ý đến ban quản lý và xem phản hồi.</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate("Invoices")}
          style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 10, padding: 16 }}
        >
          <Text style={{ fontWeight: "700", marginBottom: 4, color: theme.colors.text }}>Hóa đơn & Thanh toán</Text>
          <Text style={{ color: theme.colors.text, opacity: 0.7 }}>Xem hóa đơn, thanh toán MoMo hoặc tải chứng từ chuyển khoản.</Text>
        </TouchableOpacity>
    </View>
  );
}

