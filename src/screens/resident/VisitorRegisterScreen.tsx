import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { getAuth } from 'firebase/auth';
import { createVisitorRegistration } from '../../services/visitors';
import { useAppTheme } from '@/theme';

export default function VisitorRegisterScreen({ navigation, route }: any) {
  const { theme } = useAppTheme();
  const defApartment = route?.params?.apartment ?? '';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cccd, setCccd] = useState('');
  const [people, setPeople] = useState('1');
  const [department, setDepartment] = useState('');
  const [purpose, setPurpose] = useState('');
  const [apartment, setApartment] = useState(defApartment);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!name || !phone || !cccd || !department || !purpose || !apartment) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ các trường.');
      return;
    }
    if (!/^[0-9]{9,12}$/.test(cccd)) {
      Alert.alert('CCCD không hợp lệ', 'CCCD phải là số 9-12 chữ số.');
      return;
    }
    const uid = getAuth().currentUser?.uid;
    if (!uid) return Alert.alert('Lỗi', 'Bạn chưa đăng nhập');

    setLoading(true);
    try {
      const id = await createVisitorRegistration(
        { name, phone, cccd, people: Number(people || '1'), department, purpose, apartment },
        uid
      );
      Alert.alert('Thành công', 'Đăng ký khách/ người thân.');
      navigation.replace('VisitorsList', { showQR: id });
    } catch (e: any) {
      Alert.alert('Lỗi', e?.message || 'Không thể đăng ký.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} contentContainerStyle={{ padding: 16 }}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.85}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          marginBottom: 12,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.text }}>←</Text>
        <Text style={{ marginLeft: 6, fontWeight: '600', color: theme.colors.text }}>Quay lại</Text>
      </TouchableOpacity>
      <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.text, marginBottom: 12 }}>Đăng ký khách</Text>
      <View style={{ gap: 10 }}>
        <Field label="Họ tên" value={name} onChangeText={setName} theme={theme} />
        <Field label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" theme={theme} />
        <Field label="CCCD" value={cccd} onChangeText={setCccd} keyboardType="number-pad" theme={theme} />
        <Field label="Số người" value={people} onChangeText={setPeople} keyboardType="number-pad" theme={theme} />
        <Field label="Phòng ban cần đến" value={department} onChangeText={setDepartment} theme={theme} />
        <Field label="Mục đích" value={purpose} onChangeText={setPurpose} theme={theme} />
        <Field label="Căn hộ" value={apartment} onChangeText={setApartment} theme={theme} />
      </View>
      <TouchableOpacity disabled={loading} onPress={onSubmit} style={{ marginTop: 16, backgroundColor: theme.colors.primaryAlt, padding: 12, borderRadius: 10, alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '600' }}>{loading ? 'Đang lưu...' : 'Đăng ký'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Field({ label, theme, ...props }: any) {
  return (
    <View>
      <Text style={{ color: theme.colors.text, opacity: 0.8, marginBottom: 6 }}>{label}</Text>
      <TextInput
        {...props}
        style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, color: theme.colors.text, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 }}
        placeholderTextColor={theme.colors.textMuted}
      />
    </View>
  );
}
