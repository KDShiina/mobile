import React, { useState } from "react";
import { View, Image, Text, TouchableOpacity, Modal, ScrollView } from "react-native";
import { AppButton, Card, EmptyState, InputField, Screen } from "@/components/ui";
import { useAppTheme } from "@/theme";
import { useAuthRole } from "@/hooks/useAuthRole";
import { createIncident } from "@/lib/resident";
import { pickImage, uploadImage } from "@/lib/media";

const MAX_PHOTOS = 6;

export default function IncidentCreateScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const { profile, firebaseUser } = useAuthRole();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const onSubmit = async () => {
    const uid = profile?.uid || firebaseUser?.uid;
    if (!uid) return;
    
    // Validation
    let hasError = false;
    if (!title.trim()) {
      setTitleError("Vui lòng nhập tiêu đề");
      hasError = true;
    } else {
      setTitleError(null);
    }
    
    if (!description.trim()) {
      setDescError("Vui lòng nhập mô tả chi tiết");
      hasError = true;
    } else if (description.trim().length < 10) {
      setDescError("Mô tả quá ngắn, vui lòng mô tả rõ hơn (tối thiểu 10 ký tự)");
      hasError = true;
    } else {
      setDescError(null);
    }
    
    if (hasError) return;

    setLoading(true);
    setGlobalError(null);
    try {
      let urls: string[] = [];
      if (photos.length) {
        setUploading(true);
        const uploaded = await Promise.all(
          photos.map((uri) => uploadImage(uri, `incidents/${uid}/new/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`))
        );
        urls = uploaded.filter(Boolean) as string[];
        setUploading(false);
      }
      await createIncident(uid, title.trim(), description.trim(), urls);
      navigation.goBack();
    } catch (e: any) {
      setGlobalError(e?.message || "Gửi báo cáo thất bại");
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
      title="Tạo báo cáo sự cố"
      subtitle="Mô tả ngắn gọn và bổ sung hình ảnh"
      actions={
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: theme.colors.surface,
            alignItems: "center",
            justifyContent: "center",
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
          label="Tiêu đề"
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (text.trim()) setTitleError(null);
          }}
          placeholder="Ví dụ: Thang máy block B lỗi"
          error={titleError || undefined}
        />
        <InputField
          label="Mô tả chi tiết"
          value={description}
          onChangeText={(text) => {
            setDescription(text);
            if (text.trim().length >= 10) setDescError(null);
          }}
          multiline
          rows={6}
          placeholder="Nêu rõ vị trí, thời gian và tình trạng sự cố..."
          error={descError || undefined}
        />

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
              message="Thêm ảnh để Ban quản lý xử lý nhanh hơn." 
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

        <AppButton 
          title={uploading ? "Đang tải ảnh lên..." : "Gửi báo cáo"} 
          onPress={onSubmit} 
          loading={loading || uploading} 
          style={{ marginTop: 8 }}
          disabled={!title.trim() || !description.trim() || loading || uploading}
        />
        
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
