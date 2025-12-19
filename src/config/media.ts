// Media configuration for image uploads
// Prefer configuring via Expo extra:
// app.json → expo.extra: { "CLOUDINARY_URL": "cloudinary://<api_key>:<api_secret>@<cloud_name>", "CLOUDINARY_UPLOAD_PRESET": "<unsigned_preset>" }
// This client uses UNSIGNED uploads — DO NOT embed api_secret in app code.

import Constants from "expo-constants";

type CloudinaryConf = {
  cloudName: string;
  uploadPreset: string;
  apiKey?: string;
  enabled: boolean;
};

function parseCloudinaryUrl(u?: string): Partial<CloudinaryConf> {
  if (!u || typeof u !== "string") return {};
  // Format: cloudinary://<api_key>:<api_secret>@<cloud_name>
  const m = u.match(/^cloudinary:\/\/([^:]+):([^@]+)@([^\/?#]+)/i);
  if (!m) return {};
  const [, apiKey, _secretIgnored, cloudName] = m;
  return { cloudName, apiKey };
}

const extra = (Constants?.expoConfig as any)?.extra ?? {};
const fromUrl = parseCloudinaryUrl(extra.CLOUDINARY_URL as string | undefined);

const defaults = {
  cloudName: "dktzlyu8i",
  uploadPreset: "ml_default",
  apiKey: "833233694294787",
};

export const CLOUDINARY: CloudinaryConf = {
  cloudName: (extra.CLOUDINARY_CLOUD_NAME as string) || (fromUrl.cloudName as string) || defaults.cloudName,
  uploadPreset: (extra.CLOUDINARY_UPLOAD_PRESET as string) || defaults.uploadPreset,
  apiKey: (extra.CLOUDINARY_API_KEY as string) || (fromUrl.apiKey as string) || defaults.apiKey,
  enabled: extra.CLOUDINARY_ENABLED !== false,
};
