import React, { useState } from "react";
import { View, Image, Switch, Text, TouchableOpacity, Modal, ScrollView } from "react-native";
import { AppButton, Card, EmptyState, InputField, Screen } from "@/components/ui";
import { useAppTheme } from "@/theme";
import { useAuthRole } from "@/hooks/useAuthRole";
import { createFeedback } from "@/lib/resident";
import { pickImage, uploadImage } from "@/lib/media";

const MAX_PHOTOS = 6;

export default function FeedbackCreateScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [loading, setLoading] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const onSubmit = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    
    // Validation
    if (!message.trim()) {
      setMessageError("Vui lòng nhập nội dung góp ý");
      return;
    } else if (message.trim().length < 10) {
      setMessageError("Nội dung quá ngắn, vui lòng mô tả rõ hơn (tối thiểu 10 ký tự)");
      return;
    } else {
      setMessageError(null);
    }

    setLoading(true);
    setGlobalError(null);
    try {
      let urls: string[] = [];
      if (photos.length) {
        setUploading(true);
        const uploaded = await Promise.all(
          photos.map((uri) => uploadImage(uri, `feedback/${uid}/new/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`))
        );
        urls = uploaded.filter(Boolean) as string[];
        setUploading(false);
      }
      await createFeedback(uid, message.trim(), anonymous, urls);
      navigation.goBack();
    } catch (e: any) {
      setGlobalError(e?.message || "Gửi góp ý thất bại");
    } finally {
      setLoading(false);
    }
  };

  const onAddPhoto = async () => {
    if (photos.length >= MAX_PHOTOS) {
      setGlobalError(`Chỉ có thể thêm tối đa ${MAX_PHOTOS} ảnh`);
      return;
    }
    
    try {
      const uri = await pickImage();
      if (uri) {
        setPhotos((p) => [...p, uri]);
        setGlobalError(null);
      }
    } catch (e: any) {
      if (String(e?.message).includes("PERMISSION_DENIED")) {
        setGlobalError("Ứng dụng cần quyền truy cập Ảnh. Vui lòng cấp quyền trong Cài đặt.");
      } else {
        setGlobalError(e?.message || "Không thể mở thư viện ảnh");
      }
    }
  };

  const onRemovePhoto = (index: number) => {
    setPhotos((p) => p.filter((_, i) => i !== index));
  };

  return (
    <Screen 
      title="Gửi góp ý" 
      subtitle="Chia sẻ để ban quản lý cải thiện dịch vụ"
      actions={
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: theme.colors.border,
          }}
        >
          <Text style={{ fontSize: 18, color: theme.colors.text }}>←</Text>
        </TouchableOpacity>
      }
    >
      <Card spacing="lg">
        <InputField
          label="Nội dung góp ý"
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            if (text.trim().length >= 10) setMessageError(null);
          }}
          multiline
          rows={6}
          placeholder="Nhập điều bạn muốn chia sẻ với ban quản lý..."
          error={messageError || undefined}
        />

        {/* Anonymous Toggle Card */}
        <Card
          spacing="md"
          style={{
            backgroundColor: anonymous ? theme.colors.primaryAlt + '10' : theme.colors.surface,
            borderColor: anonymous ? theme.colors.primaryAlt + '30' : theme.colors.border,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{ fontSize: 18, marginRight: 6 }}>
                  {anonymous ? '🎭' : '👤'}
                </Text>
                <Text style={{ color: theme.colors.text, fontWeight: "600", fontSize: 15 }}>
                  {anonymous ? 'Gửi ẩn danh' : 'Gửi công khai'}
                </Text>
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 13, lineHeight: 18 }}>
                {anonymous 
                  ? 'Thông tin cá nhân của bạn sẽ được ẩn' 
                  : 'Ban quản lý sẽ biết người gửi là bạn'}
              </Text>
            </View>
            <Switch
              value={anonymous}
              onValueChange={setAnonymous}
              trackColor={{ false: theme.colors.border, true: theme.colors.primaryAlt }}
              thumbColor={anonymous ? '#fff' : theme.colors.surface}
              ios_backgroundColor={theme.colors.border}
            />
          </View>
        </Card>

        {/* Photos Section */}
        <Card
          title="Hình ảnh minh hoạ"
          right={
            <AppButton
              title={`Thêm${photos.length > 0 ? ` (${photos.length}/${MAX_PHOTOS})` : ''}`}
              size="sm"
              variant="outline"
              onPress={onAddPhoto}
              loading={uploading}
              disabled={photos.length >= MAX_PHOTOS}
            />
          }
          spacing="md"
          style={{ paddingHorizontal: 0, paddingVertical: 0, borderWidth: 0, shadowOpacity: 0 }}
        >
          {photos.length === 0 ? (
            <EmptyState 
              title="Chưa có hình" 
              message="Tùy chọn nhưng giúp minh hoạ ý kiến tốt hơn." 
            />
          ) : (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8, gap: 12 }}
            >
              {photos.map((uri, index) => (
                <TouchableOpacity
                  key={`${uri}-${index}`}
                  onPress={() => setPreviewPhoto(uri)}
                  activeOpacity={0.8}
                  style={{
                    position: 'relative',
                    width: 100,
                    height: 100,
                    borderRadius: 12,
                    backgroundColor: theme.colors.border,
                  }}
                >
                  <Image 
                    source={{ uri }} 
                    style={{ 
                      width: '100%', 
                      height: '100%', 
                      borderRadius: 12,
                    }} 
                  />
                  {/* Remove button */}
                  <TouchableOpacity
                    onPress={() => onRemovePhoto(index)}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      backgroundColor: 'rgba(0,0,0,0.7)',
                      borderRadius: 12,
                      width: 24,
                      height: 24,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>×</Text>
                  </TouchableOpacity>
                  {/* Index number */}
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      left: 4,
                      backgroundColor: 'rgba(0,0,0,0.6)',
                      borderRadius: 8,
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>
                      {index + 1}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </Card>

        {/* Submit Button */}
        <AppButton 
          title={uploading ? "Đang tải ảnh lên..." : "Gửi góp ý"} 
          onPress={onSubmit} 
          loading={loading || uploading} 
          style={{ marginTop: 8 }}
          disabled={!message.trim() || loading || uploading}
        />
        
        {/* Error Message */}
        {globalError ? (
          <View style={{ 
            backgroundColor: theme.colors.danger + '15', 
            borderRadius: 8, 
            padding: 12, 
            marginTop: 8,
            borderLeftWidth: 3,
            borderLeftColor: theme.colors.danger,
          }}>
            <Text style={{ color: theme.colors.danger, fontSize: 14 }}>
              ⚠️ {globalError}
            </Text>
          </View>
        ) : null}

        {/* Info Note */}
        <View style={{
          backgroundColor: theme.colors.primaryAlt + '10',
          borderRadius: 8,
          padding: 12,
          marginTop: 12,
          borderLeftWidth: 3,
          borderLeftColor: theme.colors.primaryAlt,
        }}>
          <Text style={{ color: theme.colors.text, fontSize: 13, lineHeight: 18 }}>
            💡 <Text style={{ fontWeight: '600' }}>Lưu ý:</Text> Ban quản lý sẽ xem xét và phản hồi trong vòng 3-5 ngày làm việc.
          </Text>
        </View>
      </Card>

      {/* Photo Preview Modal */}
      <Modal
        visible={!!previewPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPhoto(null)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPreviewPhoto(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.9)',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Image
            source={{ uri: previewPhoto || '' }}
            style={{
              width: '90%',
              height: '80%',
            }}
            resizeMode="contain"
          />
          <TouchableOpacity
            onPress={() => setPreviewPhoto(null)}
            style={{
              position: 'absolute',
              top: 50,
              right: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 20,
              width: 40,
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '700' }}>×</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </Screen>
  );
}