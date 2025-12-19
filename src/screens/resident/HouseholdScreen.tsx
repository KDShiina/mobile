import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useAuthRole } from "@/hooks/useAuthRole";
import {
  getHousehold,
  getHouseholdById,
  addHouseholdMember,
  removeHouseholdMember,
  searchUsersByNameOrPhone,
  type BasicUser,
} from "@/lib/resident";
import type { Household } from "@/types/resident";
import { getUserProfile } from "@/lib/auth";
import { db } from "@/config/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { useAppTheme, theme } from "@/theme";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";

export default function HouseholdScreen() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { profile, firebaseUser } = useAuthRole();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<(Household & { docId?: string }) | null>(null);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [memberInfo, setMemberInfo] = useState<
    Record<string, { name: string; email?: string | null }>
  >({});
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<BasicUser[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  const uid = profile?.uid || firebaseUser?.uid;

  useEffect(() => {
    const load = async () => {
      if (!uid) return;
      setLoading(true);
      setError(null);
      try {
        const householdId = (profile as any)?.householdId as string | undefined;
        const h = householdId ? await getHouseholdById(householdId) : await getHousehold(uid);
        if (!h) {
          setError("Bạn chưa được gán vào hộ gia đình nào.");
        }
        setData(h);
      } catch (e: any) {
        setError(e?.message || "Lỗi tải dữ liệu hộ gia đình");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [uid]);

  useEffect(() => {
    if (!data?.docId) return;
    const ref = doc(db, "households", data.docId);
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const d = {
          docId: data.docId,
          ...(snap.data() as any),
        } as Household & { docId: string };
        setData(d);
      }
    });
    return unsub;
  }, [data?.docId]);

  useEffect(() => {
    const fetchNames = async () => {
      const arr = (data as any)?.members;
      if (!arr || !Array.isArray(arr) || arr.length === 0) return;
      if (typeof arr[0] !== "string") return;
      const uids: string[] = arr as string[];
      const namesMap: Record<string, string> = {};
      const infoMap: Record<string, { name: string; email?: string | null }> = {};
      for (const id of uids) {
        try {
          const u: any = await getUserProfile(id);
          const display = u
            ? (u as any).name ||
              (u as any).displayName ||
              (u as any).email ||
              id
            : id;
          namesMap[id] = display;
          infoMap[id] = { name: display, email: (u as any)?.email ?? null };
        } catch {
          namesMap[id] = id;
          infoMap[id] = { name: id };
        }
      }
      setMemberNames(namesMap);
      setMemberInfo(infoMap);
    };
    fetchNames();
  }, [data?.members]);

  useEffect(() => {
    const t = setTimeout(async () => {
      const term = searchTerm.trim();
      if (!term) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        const r = await searchUsersByNameOrPhone(term, 10);
        setResults(r);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const onRemoveMember = async (member: any) => {
    if (!data?.docId) return;
    const idOrUid = typeof member === "string" ? member : member?.id;
    if (!idOrUid) return;
    setSaving(true);
    setError(null);
    try {
      await removeHouseholdMember(data.docId, idOrUid);
    } catch (e: any) {
      setError(e?.message || "Lỗi xoá thành viên");
    } finally {
      setSaving(false);
    }
  };

  const members = Array.isArray((data as any)?.members)
    ? ((data as any).members as any[])
    : [];

  const renderHeader = () => (
    <>
      {/* Compact Header */}
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <View style={s.headerRow}>
          <View style={s.headerLeft}>
            <View style={s.headerIcon}>
              <Ionicons name="home" size={20} color="#fff" />
            </View>
            <View>
              <Text style={s.headerTitle}>Hộ gia đình</Text>
              <Text style={s.headerSubtitle}>{members.length} thành viên</Text>
            </View>
          </View>
          {data && (
            <TouchableOpacity
              style={s.settingsBtn}
              onPress={() => navigation.navigate("HouseholdDetail")}
              activeOpacity={0.7}
            >
              <Ionicons name="settings-outline" size={20} color={theme.colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {error ? (
        <View style={s.errorBox}>
          <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
          <Text style={s.errorText}>{error}</Text>
        </View>
      ) : null}

      {!data ? (
        <View style={s.emptyBox}>
          <Ionicons name="home-outline" size={48} color={theme.colors.textMuted} />
          <Text style={s.emptyTitle}>Chưa có hộ gia đình</Text>
          <Text style={s.emptyText}>Bạn chưa được gán vào hộ nào</Text>
        </View>
      ) : (
        <>
          {/* Info Card */}
          <View style={s.infoCard}>
            <View style={s.infoRow}>
              <View style={s.infoIconBox}>
                <Ionicons name="business" size={18} color={theme.colors.primary} />
              </View>
              <View style={s.infoContent}>
                <Text style={s.infoLabel}>Địa chỉ</Text>
                <Text style={s.infoValue}>
                  Block {data?.block || "-"}{data?.apartment ? ` • Căn ${data.apartment}` : ""}
                </Text>
              </View>
            </View>
            {data?.headId && (
              <View style={[s.infoRow, { marginTop: 10 }]}>
                <View style={s.infoIconBox}>
                  <Ionicons name="person" size={18} color={theme.colors.primary} />
                </View>
                <View style={s.infoContent}>
                  <Text style={s.infoLabel}>Chủ hộ</Text>
                  <Text style={s.infoValue}>{memberNames[data.headId] || "Đang tải..."}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Quick Action */}
          <TouchableOpacity
            style={s.quickBtn}
            onPress={() => navigation.navigate("VisitorsList")}
            activeOpacity={0.7}
          >
            <View style={s.quickBtnIcon}>
              <Ionicons name="people" size={18} color={theme.colors.primary} />
            </View>
            <Text style={s.quickBtnText}>Danh sách khách</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>

          {/* Section Header */}
          <View style={s.sectionHeader}>
            <View style={s.sectionLeft}>
              <Text style={s.sectionTitle}>Thành viên</Text>
              <View style={s.badge}>
                <Text style={s.badgeText}>{members.length}</Text>
              </View>
            </View>
            {!editing ? (
              <TouchableOpacity style={s.addBtn} onPress={() => setEditing(true)}>
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={s.addBtnText}>Thêm</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={s.doneBtn}
                onPress={() => {
                  setEditing(false);
                  setShowSearch(false);
                  setSearchTerm("");
                  setResults([]);
                }}
              >
                <Text style={s.doneBtnText}>Xong</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Search Section */}
          {editing && (
            <View style={s.searchSection}>
              <TouchableOpacity
                style={s.searchToggle}
                onPress={() => setShowSearch(!showSearch)}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name={showSearch ? "search" : "search-outline"} 
                  size={16} 
                  color={theme.colors.text} 
                />
                <Text style={s.searchToggleText}>
                  {showSearch ? "Ẩn tìm kiếm" : "Tìm theo tên/SĐT"}
                </Text>
                <Ionicons 
                  name={showSearch ? "chevron-up" : "chevron-down"} 
                  size={14} 
                  color={theme.colors.textMuted} 
                />
              </TouchableOpacity>

              {showSearch && (
                <View style={s.searchBox}>
                  <View style={s.searchInputContainer}>
                    <Ionicons name="search" size={16} color={theme.colors.textMuted} />
                    <TextInput
                      placeholder="Nhập tên hoặc số điện thoại"
                      value={searchTerm}
                      onChangeText={setSearchTerm}
                      style={s.searchInput}
                      placeholderTextColor={theme.colors.textMuted}
                    />
                    {searching && (
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    )}
                  </View>

                  {results.length > 0 && (
                    <View style={s.searchResults}>
                      {results.map((item) => (
                        <View key={item.uid} style={s.resultItem}>
                          <View style={s.resultAvatar}>
                            <Text style={s.resultAvatarText}>
                              {(item.name || item.email || "?")[0]?.toUpperCase()}
                            </Text>
                          </View>
                          <View style={s.resultInfo}>
                            <Text style={s.resultName}>
                              {item.name || item.email || item.uid}
                            </Text>
                            {item.phone && (
                              <Text style={s.resultPhone}>📱 {item.phone}</Text>
                            )}
                          </View>
                          <TouchableOpacity
                            style={s.resultAddBtn}
                            onPress={async () => {
                              if (!data?.docId) return;
                              setSaving(true);
                              try {
                                await addHouseholdMember(data.docId, item.uid);
                                setSearchTerm("");
                                setResults([]);
                              } finally {
                                setSaving(false);
                              }
                            }}
                          >
                            <Ionicons name="add" size={18} color="#fff" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {searchTerm.trim() && !searching && results.length === 0 && (
                    <Text style={s.noResults}>Không tìm thấy kết quả</Text>
                  )}
                </View>
              )}
            </View>
          )}
        </>
      )}
    </>
  );

  if (loading) {
    return (
      <View style={s.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={s.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={[s.container, { backgroundColor: theme.colors.background }]}
      data={members}
      keyExtractor={(item, idx) =>
        typeof item === "string" ? item : item.id || String(idx)
      }
      ListHeaderComponent={renderHeader}
      renderItem={({ item }) => {
        const isString = typeof item === "string";
        const id = isString ? (item as string) : (item as any).id;

        if (isString) {
          const uidOrName = memberNames[item] || (item as string);
          const info = memberInfo[item] || { name: uidOrName };
          const isHead = data?.headId && data.headId === item;

          return (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate("MemberDetail", {
                  id,
                  type: "uid",
                  name: info.name,
                  email: info.email ?? null,
                  isHead,
                })
              }
            >
              <View style={s.memberCard}>
                <View style={s.memberAvatar}>
                  <Text style={s.memberAvatarText}>
                    {uidOrName[0]?.toUpperCase()}
                  </Text>
                </View>
                <View style={s.memberInfo}>
                  <Text style={s.memberName}>{uidOrName}</Text>
                  <View style={s.memberMeta}>
                    {isHead && (
                      <View style={s.headBadge}>
                        <Text style={s.headBadgeText}>Chủ hộ</Text>
                      </View>
                    )}
                    <Text style={s.memberId}>ID: {id.substring(0, 8)}...</Text>
                  </View>
                </View>
                {editing ? (
                  <TouchableOpacity
                    style={s.removeBtn}
                    onPress={() => onRemoveMember(item)}
                  >
                    <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
                  </TouchableOpacity>
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
                )}
              </View>
            </TouchableOpacity>
          );
        }

        const isHead = data?.headId && data.headId === (item as any).id;
        return (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() =>
              navigation.navigate("MemberDetail", {
                id,
                type: "object",
                member: item,
                isHead,
              })
            }
          >
            <View style={s.memberCard}>
              <View style={s.memberAvatar}>
                <Text style={s.memberAvatarText}>
                  {((item as any).name?.[0] || "?").toUpperCase()}
                </Text>
              </View>
              <View style={s.memberInfo}>
                <Text style={s.memberName}>{(item as any).name}</Text>
                <View style={s.memberMeta}>
                  {isHead && (
                    <View style={s.headBadge}>
                      <Text style={s.headBadgeText}>Chủ hộ</Text>
                    </View>
                  )}
                  <Text style={s.memberId}>
                    {(item as any).relation || "Thành viên"}
                    {(item as any).phone ? ` • ${(item as any).phone}` : ""}
                  </Text>
                </View>
              </View>
              {editing ? (
                <TouchableOpacity
                  style={s.removeBtn}
                  onPress={() => onRemoveMember(item)}
                >
                  <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
                </TouchableOpacity>
              ) : (
                <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
              )}
            </View>
          </TouchableOpacity>
        );
      }}
      ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
      ListEmptyComponent={() =>
        !data ? null : (
          <View style={s.emptyMembers}>
            <Ionicons name="people-outline" size={48} color={theme.colors.textMuted} />
            <Text style={s.emptyMembersTitle}>Chưa có thành viên</Text>
            <Text style={s.emptyMembersText}>Nhấn "Thêm" để thêm thành viên</Text>
          </View>
        )
      }
      contentContainerStyle={s.contentContainer}
      showsVerticalScrollIndicator={false}
    />
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  contentContainer: { paddingBottom: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F2F2F7' },
  loadingText: { marginTop: 10, fontSize: 13, color: '#8E8E93', fontWeight: '500' },

  // Header
  header: { paddingHorizontal: 16, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  headerSubtitle: { fontSize: 12, color: '#8E8E93', fontWeight: '500', marginTop: 2 },
  settingsBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center' },

  // Error
  errorBox: { marginHorizontal: 16, marginTop: 12, padding: 10, backgroundColor: theme.colors.danger + '15', borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { flex: 1, color: theme.colors.danger, fontSize: 12, fontWeight: '600' },

  // Empty
  emptyBox: { marginHorizontal: 16, marginTop: 12, padding: 40, backgroundColor: '#fff', borderRadius: 12, alignItems: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E', marginTop: 12, marginBottom: 4 },
  emptyText: { fontSize: 13, color: '#8E8E93', textAlign: 'center' },

  // Info Card
  infoCard: { marginHorizontal: 16, marginTop: 12, padding: 12, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E5E5EA' },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  infoIconBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#8E8E93', fontWeight: '500', marginBottom: 2 },
  infoValue: { fontSize: 13, fontWeight: '600', color: '#1C1C1E' },

  // Quick Button
  quickBtn: { marginHorizontal: 16, marginTop: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E5E5EA' },
  quickBtnIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  quickBtnText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#1C1C1E' },

  // Section Header
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 16, marginBottom: 10 },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1E' },
  badge: { backgroundColor: theme.colors.primary, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.primary, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, gap: 4 },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  doneBtn: { backgroundColor: '#F2F2F7', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1.5, borderColor: theme.colors.primary },
  doneBtnText: { fontSize: 12, fontWeight: '700', color: theme.colors.primary },

  // Search
  searchSection: { marginHorizontal: 16, marginBottom: 10 },
  searchToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10, borderRadius: 8, gap: 8, borderWidth: 1, borderColor: '#E5E5EA' },
  searchToggleText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#1C1C1E' },
  searchBox: { marginTop: 6, backgroundColor: '#fff', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#E5E5EA' },
  searchInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F7', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 13, color: '#1C1C1E', fontWeight: '500' },
  searchResults: { marginTop: 8, borderRadius: 8, backgroundColor: '#F2F2F7', overflow: 'hidden' },
  resultItem: { flexDirection: 'row', alignItems: 'center', padding: 8, borderBottomWidth: 1, borderBottomColor: '#E5E5EA' },
  resultAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  resultAvatarText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginBottom: 2 },
  resultPhone: { fontSize: 11, color: '#8E8E93' },
  resultAddBtn: { width: 28, height: 28, borderRadius: 6, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  noResults: { padding: 12, textAlign: 'center', fontSize: 12, color: '#8E8E93' },

  // Member Card
  memberCard: { marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E5E5EA' },
  memberAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  memberAvatarText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginBottom: 3 },
  memberMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headBadge: { backgroundColor: theme.colors.primary + '15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  headBadgeText: { fontSize: 9, fontWeight: '700', color: theme.colors.primary, textTransform: 'uppercase' },
  memberId: { fontSize: 11, color: '#8E8E93', fontWeight: '500' },
  removeBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: theme.colors.danger + '10', justifyContent: 'center', alignItems: 'center' },

  // Empty Members
  emptyMembers: { marginHorizontal: 16, padding: 32, backgroundColor: '#fff', borderRadius: 12, alignItems: 'center' },
  emptyMembersTitle: { fontSize: 15, fontWeight: '700', color: '#1C1C1E', marginTop: 12, marginBottom: 4 },
  emptyMembersText: { fontSize: 12, color: '#8E8E93', textAlign: 'center' },
});