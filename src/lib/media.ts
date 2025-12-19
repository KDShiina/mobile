import * as ImagePicker from "expo-image-picker";
import { CLOUDINARY } from "@/config/media";

export async function pickImage(): Promise<string | null> {
  // Check + request permission explicitly and throw if denied so callers can surface an error
  const current = await ImagePicker.getMediaLibraryPermissionsAsync();
  let status = current.status;
  if (status !== "granted") {
    const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
    status = req.status;
  }
  if (status !== "granted") {
    throw new Error("PERMISSION_DENIED");
  }
  // Be compatible across expo-image-picker versions:
  // Prefer MediaType if available; fall back to MediaTypeOptions; finally, use string 'images'.
  const mediaTypeImages =
    (ImagePicker as any)?.MediaType?.Images ??
    (ImagePicker as any)?.MediaTypeOptions?.Images ??
    ("images" as any);
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: mediaTypeImages as any, quality: 0.8, allowsMultipleSelection: false } as any);
  if (res.canceled) return null;
  const uri = res.assets?.[0]?.uri;
  return uri ?? null;
}

function extractFolderFromPath(path?: string): string | undefined {
  if (!path) return undefined;
  const parts = path.split("/").filter(Boolean);
  if (parts.length <= 1) return undefined;
  // Use everything except the last segment as folder
  return parts.slice(0, parts.length - 1).join("/");
}

async function uploadToCloudinary(uri: string, targetPath?: string): Promise<string> {
  if (!CLOUDINARY.cloudName || !CLOUDINARY.uploadPreset) throw new Error("Cloudinary chưa cấu hình cloudName/uploadPreset");
  const form = new FormData();
  form.append("file", { uri, name: "upload.jpg", type: "image/jpeg" } as any);
  form.append("upload_preset", String(CLOUDINARY.uploadPreset));
  if (CLOUDINARY.apiKey) form.append("api_key", String(CLOUDINARY.apiKey));
  const folder = extractFolderFromPath(targetPath);
  if (folder) form.append("folder", folder);
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`;
  const res = await fetch(url, { method: "POST", body: form } as any);
  if (!res.ok) {
    let msg = "Tải ảnh lên Cloudinary thất bại";
    try {
      const txt = await res.text();
      msg += `: ${txt}`;
    } catch {}
    throw new Error(msg);
  }
  const json = await res.json();
  return json.secure_url as string;
}

// Always upload to Cloudinary (no Firebase fallback)
export async function uploadImage(uri: string, targetPath: string): Promise<string> {
  // Enforce Cloudinary configuration
  if (!CLOUDINARY.enabled) {
    throw new Error("Cloudinary bị tắt (CLOUDINARY.enabled=false)");
  }
  if (!CLOUDINARY.cloudName) {
    throw new Error("Cloudinary chưa cấu hình cloudName (src/config/media.ts)");
  }
  if (!CLOUDINARY.uploadPreset) {
    throw new Error("Cloudinary chưa cấu hình uploadPreset (unsigned). Vui lòng tạo preset unsigned và điền vào src/config/media.ts");
  }
  return uploadToCloudinary(uri, targetPath);
}
