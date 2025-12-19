import React, { useEffect, useMemo, useState } from "react";
import { View, Text, ActivityIndicator, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useAppTheme } from "@/theme";
import type { HouseholdMember } from "@/types/resident";
import type { AppUser } from "@/types/role";
import { getUserProfile } from "@/lib/auth";
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from "@react-navigation/native";

type Params = {
  id: string;
  type: "uid" | "object";
  member?: HouseholdMember;
  name?: string;
  email?: string | null;
  isHead?: boolean;
};

export default function MemberDetailScreen({ route }: { route: { params: Params } }) {
  const { theme } = useAppTheme();
  const navigation = useNavigation<any>();
  const { id, type, member, name, email, isHead } = route.params || ({} as Params);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<AppUser | null>(null);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const u = await getUserProfile(id);
        if (u) setProfile(u);
        else setProfile({
          uid: id,
          email: email ?? null,
          displayName: name ?? null,
          name: name ?? null,
          role: 3,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        } as AppUser);
      } catch {
        setProfile({
          uid: id,
          email: email ?? null,
          displayName: name ?? null,
          name: name ?? null,
          role: 3,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        } as AppUser);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  const title = type === "object" ? member?.name : profile?.name || profile?.displayName || name || id;
  const initials = title ? title[0]?.toUpperCase() : "?";

  const s = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScrollView style={[s.container, { backgroundColor: theme.colors.background }]} showsVerticalScrollIndicator={false}>
      <View style={s.backRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
          style={[
            s.backButton,
            { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
          ]}
        >
          <Text style={[s.backIcon, { color: theme.colors.text }]}>←</Text>
          <Text style={[s.backText, { color: theme.colors.text }]}>Quay lại</Text>
        </TouchableOpacity>
      </View>
      <LinearGradient colors={theme.gradients.hero} style={s.header}>
        <View style={s.headerContent}>
          <View style={s.avatarLarge}>
            <Text style={s.avatarLargeText}>{initials}</Text>
          </View>
          <Text style={s.headerTitle}>{title}</Text>
          {isHead ? (
            <View style={s.headBadge}>
              <Text style={s.headBadgeIcon}>👑</Text>
              <Text style={s.headBadgeText}>Chủ hộ</Text>
            </View>
          ) : (
            <Text style={s.headerSubtitle}>Thành viên hộ gia đình</Text>
          )}
        </View>
      </LinearGradient>

      <View style={s.content}>
        {/* Thông tin từ danh sách thành viên */}
        {type === "object" && member ? (
          <View style={[s.card, { backgroundColor: theme.colors.surface }]}>
            <View style={s.cardHeader}>
              <View style={s.cardTitleRow}>
                <View style={s.titleIconBox}>
                  <Text style={s.titleIcon}>👥</Text>
                </View>
                <Text style={s.cardTitle}>Thông tin thành viên</Text>
              </View>
            </View>
            <View style={s.infoGrid}>
              <InfoRow icon="🔗" label="Quan hệ" value={member?.relation || "Không xác định"} />
              {member?.phone ? (
                <InfoRow icon="📱" label="Số điện thoại" value={member.phone} />
              ) : null}
              {member?.dob ? (
                <InfoRow icon="🎂" label="Ngày sinh" value={member.dob} />
              ) : null}
              <InfoRow icon="🔑" label="Mã thành viên" value={member?.id || id} />
            </View>
          </View>
        ) : null}

        {/* Hồ sơ cư dân */}
        <View style={[s.card, { backgroundColor: theme.colors.surface }]}>
          <View style={s.cardHeader}>
            <View style={s.cardTitleRow}>
              <View style={s.titleIconBox}>
                <Text style={s.titleIcon}>📋</Text>
              </View>
              <Text style={s.cardTitle}>Hồ sơ cư dân</Text>
            </View>
          </View>

          {loading ? (
            <View style={s.loadingBox}>
              <ActivityIndicator size="large" color={theme.colors.primaryAlt} />
              <Text style={s.loadingText}>Đang tải thông tin...</Text>
            </View>
          ) : (
            <View style={s.infoGrid}>
              <InfoRow icon="🆔" label="UID" value={profile?.uid || id} small />
              
              {profile?.name || profile?.displayName ? (
                <InfoRow 
                  icon="👤" 
                  label="Họ và tên" 
                  value={(profile?.name || profile?.displayName)!} 
                />
              ) : null}
              
              {profile?.phone ? (
                <InfoRow icon="📱" label="Số điện thoại" value={profile.phone} />
              ) : null}
              
              {profile?.email ? (
                <InfoRow icon="📧" label="Email" value={profile.email} small />
              ) : null}
              
              {profile?.gender ? (
                <InfoRow 
                  icon={profile.gender === 'Nam' ? '👨' : '👩'} 
                  label="Giới tính" 
                  value={String(profile.gender)} 
                />
              ) : null}
              
              {profile?.dateOfBirth ? (
                <InfoRow icon="🎂" label="Ngày sinh" value={profile.dateOfBirth} />
              ) : null}
              
              {profile?.citizenId ? (
                <InfoRow icon="🪪" label="CCCD/CMND" value={profile.citizenId} />
              ) : null}
              
              {profile?.religion ? (
                <InfoRow icon="🙏" label="Tôn giáo" value={profile.religion} />
              ) : null}
              
              {profile?.ethnicity ? (
                <InfoRow icon="🌍" label="Dân tộc" value={profile.ethnicity} />
              ) : null}
              
              {profile?.education ? (
                <InfoRow icon="🎓" label="Trình độ học vấn" value={profile.education} />
              ) : null}
              
              {profile?.occupation ? (
                <InfoRow icon="💼" label="Nghề nghiệp" value={profile.occupation} />
              ) : null}
              
              {profile?.workplace ? (
                <InfoRow icon="🏢" label="Nơi làm việc" value={profile.workplace} />
              ) : null}
              
              {profile?.maritalStatus ? (
                <InfoRow icon="💑" label="Tình trạng hôn nhân" value={profile.maritalStatus} />
              ) : null}
              
              {profile?.permanentAddress ? (
                <InfoRow 
                  icon="🏠" 
                  label="Hộ khẩu thường trú" 
                  value={profile.permanentAddress} 
                />
              ) : null}
              
              {profile?.relationshipToHead ? (
                <InfoRow 
                  icon="👨‍👩‍👧‍👦" 
                  label="Vai trò trong hộ" 
                  value={profile.relationshipToHead} 
                />
              ) : null}
              
              {profile?.householdId ? (
                <InfoRow 
                  icon="🏘️" 
                  label="Mã hộ gia đình" 
                  value={profile.householdId} 
                  small 
                />
              ) : null}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const InfoRow = ({ 
  icon, 
  label, 
  value, 
  small 
}: { 
  icon: string; 
  label: string; 
  value: string;
  small?: boolean;
}) => {
  const { theme } = useAppTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={s.infoRow}>
      <View style={s.infoIconBox}>
        <Text style={s.infoIcon}>{icon}</Text>
      </View>
      <View style={s.infoContent}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={[s.infoValue, small && s.infoValueSmall]}>{value}</Text>
      </View>
    </View>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  backRow: { paddingHorizontal: 20, paddingTop: 16 },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  backIcon: { fontSize: 16, fontWeight: '700' },
  backText: { marginLeft: 6, fontWeight: '600' },
  
  // Header
  header: { 
    paddingTop: 60, 
    paddingBottom: 40, 
    paddingHorizontal: 24,
    alignItems: 'center',
    borderBottomLeftRadius: 32, 
    borderBottomRightRadius: 32,
    marginBottom: 24
  },
  headerContent: { 
    alignItems: 'center',
    width: '100%'
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)'
  },
  avatarLargeText: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF'
  },
  headerTitle: { 
    fontSize: 28, 
    fontWeight: '800', 
    color: '#FFFFFF', 
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.5
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500'
  },
  headBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4
  },
  headBadgeIcon: {
    fontSize: 16
  },
  headBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  
  // Content
  content: {
    padding: 20,
    gap: 20,
    paddingBottom: 40
  },
  card: { 
    backgroundColor: theme.colors.surface, 
    borderRadius: 24,
    padding: 20,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4
  },
  cardHeader: { 
    marginBottom: 20
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  titleIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2
  },
  titleIcon: {
    fontSize: 24
  },
  cardTitle: { 
    fontSize: 20, 
    fontWeight: '800', 
    color: theme.colors.text,
    flex: 1
  },
  
  // Loading
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center'
  },
  loadingText: { 
    marginTop: 16, 
    fontSize: 15, 
    color: theme.colors.textMuted,
    fontWeight: '600'
  },
  
  // Info Grid
  infoGrid: { 
    gap: 12 
  },
  infoRow: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    padding: 16, 
    backgroundColor: theme.colors.background, 
    borderRadius: 16,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1
  },
  infoIconBox: { 
    width: 44, 
    height: 44, 
    borderRadius: 14, 
    backgroundColor: theme.colors.surface, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 14,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2
  },
  infoIcon: { 
    fontSize: 22
  },
  infoContent: { 
    flex: 1,
    paddingTop: 2
  },
  infoLabel: { 
    fontSize: 12, 
    color: theme.colors.textMuted, 
    marginBottom: 6, 
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8
  },
  infoValue: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: theme.colors.text,
    lineHeight: 22
  },
  infoValueSmall: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    opacity: 0.8
  }
});
