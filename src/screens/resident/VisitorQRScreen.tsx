import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '@/theme';
import { LinearGradient } from 'expo-linear-gradient';

export default function VisitorQRScreen({ navigation, route }: any) {
  const { theme } = useAppTheme();
  const id: string | undefined = route?.params?.id;

  const payload = id ? `VISITOR|${id}` : '';
  const size = 260;
  const qrUrl = payload
    ? `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
        payload
      )}&margin=0`
    : undefined;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header with icon */}
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: theme.colors.primaryAlt + '20' }]}>
          <Text style={styles.iconText}>📱</Text>
        </View>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Mã QR Đăng Ký Khách
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          Xuất trình mã này cho nhân viên bảo vệ
        </Text>
      </View>

      {/* QR Code Card with shadow and gradient border */}
      <View style={styles.qrWrapper}>
        <View style={[styles.qrGradientBorder, { borderColor: theme.colors.primaryAlt }]}>
          <View style={styles.qrCard}>
            {qrUrl ? (
              <>
                <View style={styles.qrCodeContainer}>
                  <Image 
                    source={{ uri: qrUrl }} 
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                </View>
                {/* Corner decorations */}
                <View style={[styles.corner, styles.topLeft, { borderColor: theme.colors.primaryAlt }]} />
                <View style={[styles.corner, styles.topRight, { borderColor: theme.colors.primaryAlt }]} />
                <View style={[styles.corner, styles.bottomLeft, { borderColor: theme.colors.primaryAlt }]} />
                <View style={[styles.corner, styles.bottomRight, { borderColor: theme.colors.primaryAlt }]} />
              </>
            ) : (
              <View style={styles.noDataContainer}>
                <Text style={styles.noDataIcon}>❌</Text>
                <Text style={[styles.noDataText, { color: theme.colors.text }]}>
                  Không có dữ liệu QR
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* ID Info Card */}
      {id ? (
        <View style={[styles.idCard, { backgroundColor: theme.colors.primaryAlt + '15', borderColor: theme.colors.primaryAlt + '30' }]}>
          <View style={styles.idRow}>
            <Text style={styles.idLabel}>🎫</Text>
            <View style={styles.idTextContainer}>
              <Text style={[styles.idTitle, { color: theme.colors.text }]}>Mã đăng ký</Text>
              <Text style={[styles.idValue, { color: theme.colors.primaryAlt }]}>{id}</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Instructions */}
      {id ? (
        <View style={styles.instructionsContainer}>
          <View style={styles.instructionItem}>
            <Text style={styles.stepNumber}>1</Text>
            <Text style={[styles.instructionText, { color: theme.colors.textMuted }]}>
              Đến cổng bảo vệ
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Text style={styles.stepNumber}>2</Text>
            <Text style={[styles.instructionText, { color: theme.colors.textMuted }]}>
              Xuất trình mã QR này
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Text style={styles.stepNumber}>3</Text>
            <Text style={[styles.instructionText, { color: theme.colors.textMuted }]}>
              Chờ xác nhận và vào
            </Text>
          </View>
        </View>
      ) : null}

      {/* Done Button */}
      <TouchableOpacity
        onPress={() => navigation.replace('VisitorsList')}
        style={[styles.doneButton, { backgroundColor: theme.colors.primaryAlt }]}
        activeOpacity={0.8}
      >
        <Text style={styles.doneButtonText}>✓ Hoàn tất</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconText: {
    fontSize: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  qrWrapper: {
    marginBottom: 24,
  },
  qrGradientBorder: {
    borderRadius: 20,
    borderWidth: 3,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  qrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    position: 'relative',
  },
  qrCodeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: {
    width: 260,
    height: 260,
    borderRadius: 8,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 3,
  },
  topLeft: {
    top: 8,
    left: 8,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 8,
  },
  topRight: {
    top: 8,
    right: 8,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 8,
  },
  bottomLeft: {
    bottom: 8,
    left: 8,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
  },
  bottomRight: {
    bottom: 8,
    right: 8,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 8,
  },
  noDataContainer: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noDataText: {
    fontSize: 16,
    fontWeight: '600',
  },
  idCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  idLabel: {
    fontSize: 32,
    marginRight: 12,
  },
  idTextContainer: {
    flex: 1,
  },
  idTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  idValue: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
  },
  instructionsContainer: {
    width: '100%',
    maxWidth: 340,
    marginBottom: 24,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F5E9',
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 28,
    marginRight: 12,
  },
  instructionText: {
    fontSize: 14,
    flex: 1,
  },
  doneButton: {
    width: '100%',
    maxWidth: 340,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});