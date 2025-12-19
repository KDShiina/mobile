// src/types/role.ts
export type Role = 1 | 2 | 3;

// Hằng số vai trò (giữ literal type)
export const ROLES = {
  ADMIN: 1,
  STAFF: 2,
  RESIDENT: 3,
} as const;

// Lấy type từ ROLES nếu thích:
export type RoleFromConst = typeof ROLES[keyof typeof ROLES]; // = 1 | 2 | 3

// Nhãn hiển thị
export const ROLE_LABEL: Record<Role, string> = {
  1: "Admin",
  2: "Nhân viên",
  3: "Cư dân",
};

// Tên key tương ứng (hữu ích khi debug/log)
export const ROLE_NAME: Record<Role, keyof typeof ROLES> = {
  1: "ADMIN",
  2: "STAFF",
  3: "RESIDENT",
};

// Type guard + tiện ích an toàn khi đọc từ Firestore
export const isRole = (v: unknown): v is Role =>
  typeof v === "number" && (v === 1 || v === 2 || v === 3);

export const toRole = (v: unknown, fallback: Role = ROLES.RESIDENT): Role =>
  isRole(v) ? v : fallback;

// Helper check quyền
export const hasRole = (role: Role | undefined, allow: Role[] | Role) => {
  const arr = Array.isArray(allow) ? allow : [allow];
  return !!role && arr.includes(role);
};

// (Tùy chọn) Model user chung cho app
export type AppUser = {
  uid: string;
  email: string | null;
  displayName?: string | null;
  name?: string | null;
  role: Role; // 1|2|3
  department?: string | null;
  // Thông tin mở rộng (nếu có trong users):
  citizenId?: string | null;
  dateOfBirth?: string | null;
  education?: string | null;
  ethnicity?: string | null;
  gender?: string | null; // 'male' | 'female' | ...
  maritalStatus?: string | null;
  occupation?: string | null;
  permanentAddress?: string | null;
  phone?: string | null;
  relationshipToHead?: string | null; // ví dụ: 'Chủ hộ'
  religion?: string | null;
  workplace?: string | null;
  householdId?: string | null;
  createdAt: number;
  updatedAt: number;
};
