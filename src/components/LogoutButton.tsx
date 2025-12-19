import React from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";
import { signOutUser } from "@/lib/auth";
import { theme } from "@/theme";

export default function LogoutButton() {
  return (
    <TouchableOpacity style={s.btn} onPress={() => signOutUser()}>
      <Text style={s.text}>Đăng xuất</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
  },
  text: {
    color: '#fff',
    fontWeight: '700',
  }
});
