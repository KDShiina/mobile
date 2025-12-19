import React, { useEffect, useMemo } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { useNavigation, NavigationProp, ParamListBase } from "@react-navigation/native";
import { useAuthRole } from "@/hooks/useAuthRole";
import { ROLES, type Role } from "@/types/role";

type Props = {
  /** Danh sách role được phép. Nếu bỏ trống => chỉ cần đăng nhập là vào được */
  allow?: Role[];
  /** Danh sách role bị cấm (ưu tiên hơn allow) */
  deny?: Role[];
  /** Tên màn để chuyển hướng khi chưa đăng nhập */
  redirectIfUnauthedTo?: string;    // ví dụ: "Login"
  /** Tên màn để chuyển hướng khi không đủ quyền */
  redirectIfUnauthorizedTo?: string; // ví dụ: "Home" | "ResidentHome"
  /** Dùng replace thay vì navigate khi redirect */
  redirectReplace?: boolean;

  /** UI thay thế cho trạng thái loading */
  loadingFallback?: React.ReactNode;
  /** UI thay thế khi chưa đăng nhập (nếu không redirect) */
  unauthenticatedFallback?: React.ReactNode;
  /** UI thay thế khi không đủ quyền (nếu không redirect) */
  unauthorizedFallback?: React.ReactNode;

  /** Căn giữa nội dung mặc định */
  center?: boolean;

  children: React.ReactNode;
};

export default function RoleGuard({
  allow,
  deny,
  redirectIfUnauthedTo,
  redirectIfUnauthorizedTo,
  redirectReplace = true,
  loadingFallback,
  unauthenticatedFallback,
  unauthorizedFallback,
  center = true,
  children,
}: Props) {
  const { loading, profile } = useAuthRole();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const isAllowed = useMemo(() => {
    if (!profile) return false;
    const r = profile.role as Role;

    if (deny && deny.length && deny.includes(r)) return false; // deny ưu tiên
    if (!allow || allow.length === 0) return true;            // chỉ cần đăng nhập
    return allow.includes(r);
  }, [profile, allow, deny]);

  // Redirect khi chưa đăng nhập
  useEffect(() => {
    if (loading) return;
    if (!profile && redirectIfUnauthedTo) {
      if (redirectReplace) navigation.reset({ index: 0, routes: [{ name: redirectIfUnauthedTo }] });
      else navigation.navigate(redirectIfUnauthedTo as never);
    }
  }, [loading, profile, navigation, redirectIfUnauthedTo, redirectReplace]);

  // Redirect khi không đủ quyền
  useEffect(() => {
    if (loading || !profile) return;
    if (!isAllowed && redirectIfUnauthorizedTo) {
      if (redirectReplace) navigation.reset({ index: 0, routes: [{ name: redirectIfUnauthorizedTo }] });
      else navigation.navigate(redirectIfUnauthorizedTo as never);
    }
  }, [loading, profile, isAllowed, navigation, redirectIfUnauthorizedTo, redirectReplace]);

  // Loading
  if (loading) {
    return (
      <>
        {loadingFallback ?? (
          <View style={{ flex: 1, justifyContent: center ? "center" : "flex-start", alignItems: center ? "center" : "flex-start", padding: 16 }}>
            <ActivityIndicator size="large" />
            <Text style={{ marginTop: 12 }}>Đang tải...</Text>
          </View>
        )}
      </>
    );
  }

  // Chưa đăng nhập
  if (!profile) {
    if (redirectIfUnauthedTo) return <View style={{ flex: 1 }} />; // đang redirect
    return (
      <>
        {unauthenticatedFallback ?? (
          <View style={{ flex: 1, justifyContent: center ? "center" : "flex-start", alignItems: center ? "center" : "flex-start", padding: 16 }}>
            <Text>Vui lòng đăng nhập.</Text>
          </View>
        )}
      </>
    );
  }

  // Không đủ quyền
  if (!isAllowed) {
    if (redirectIfUnauthorizedTo) return <View style={{ flex: 1 }} />; // đang redirect
    return (
      <>
        {unauthorizedFallback ?? (
          <View style={{ flex: 1, justifyContent: center ? "center" : "flex-start", alignItems: center ? "center" : "flex-start", padding: 16 }}>
            <Text>Bạn không có quyền truy cập.</Text>
          </View>
        )}
      </>
    );
  }

  // Đủ quyền
  return <View style={{ flex: 1 }}>{children}</View>;
}
