// app.config.js
// Inject ENV → expo.extra (KHÔNG commit secret lên git)
module.exports = ({ config }) => {
  return {
    ...config,
    name: config.name || "ApartmentMS",
    slug: config.slug || "apartmentms",
    scheme: config.scheme || process.env.APP_SCHEME || "apartmentms",
    plugins: [
      ...(config.plugins || []),
      'expo-notifications',
    ],
    extra: {
      ...(config.extra || {}),
      // Cloudinary (tùy dự án của bạn)
      CLOUDINARY_URL: process.env.CLOUDINARY_URL || (config.extra && config.extra.CLOUDINARY_URL),
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || (config.extra && config.extra.CLOUDINARY_CLOUD_NAME),
      CLOUDINARY_UPLOAD_PRESET: process.env.CLOUDINARY_UPLOAD_PRESET || (config.extra && config.extra.CLOUDINARY_UPLOAD_PRESET),
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || (config.extra && config.extra.CLOUDINARY_API_KEY),
      CLOUDINARY_ENABLED: process.env.CLOUDINARY_ENABLED || (config.extra && config.extra.CLOUDINARY_ENABLED),

      // MoMo sandbox config (đặt qua ENV khi build)
      MOMO_PARTNER_CODE: process.env.MOMO_PARTNER_CODE || (config.extra && config.extra.MOMO_PARTNER_CODE) || "",
      MOMO_ACCESS_KEY: process.env.MOMO_ACCESS_KEY || (config.extra && config.extra.MOMO_ACCESS_KEY) || "",
      MOMO_SECRET_KEY: process.env.MOMO_SECRET_KEY || (config.extra && config.extra.MOMO_SECRET_KEY) || "",
      MOMO_CREATE_ENDPOINT: process.env.MOMO_CREATE_ENDPOINT || (config.extra && config.extra.MOMO_CREATE_ENDPOINT) || "https://test-payment.momo.vn/v2/gateway/api/create",
      MOMO_REDIRECT_URL: process.env.MOMO_REDIRECT_URL || (config.extra && config.extra.MOMO_REDIRECT_URL) || "",
      MOMO_IPN_URL: process.env.MOMO_IPN_URL || (config.extra && config.extra.MOMO_IPN_URL) || "",
    },
  };
};
