// src/lib/auth.ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { updateDoc } from "firebase/firestore";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { auth, db } from "../config/firebase";
import { ROLES, type Role, type AppUser } from "../types/role";

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;

  const raw: any = snap.data();

  // Normalize role: accept number 1|2|3 or string values like 'admin'|'staff'|'resident'|'head'
  let role: Role = ROLES.RESIDENT;
  const r = raw?.role;
  if (typeof r === "number" && (r === 1 || r === 2 || r === 3)) {
    role = r as Role;
  } else if (typeof r === "string") {
    const s = r.toLowerCase();
    if (s === "1" || s === "admin" || s === "administrator") role = ROLES.ADMIN;
    else if (s === "2" || s === "staff" || s === "nhanvien") role = ROLES.STAFF;
    else role = ROLES.RESIDENT; // resident/head/member → 3
  }

  const profile: AppUser = {
    uid, // ensure uid always present
    email: raw?.email ?? null,
    displayName: raw?.displayName ?? raw?.name ?? null,
    name: raw?.name ?? raw?.displayName ?? null,
    role,
    department: raw?.department ?? null,
    citizenId: raw?.citizenId ?? null,
    dateOfBirth: raw?.dateOfBirth ?? raw?.dob ?? null,
    education: raw?.education ?? null,
    ethnicity: raw?.ethnicity ?? null,
    gender: raw?.gender ?? null,
    maritalStatus: raw?.maritalStatus ?? null,
    occupation: raw?.occupation ?? null,
    permanentAddress: raw?.permanentAddress ?? null,
    phone: raw?.phone ?? null,
    relationshipToHead: raw?.relationshipToHead ?? null,
    religion: raw?.religion ?? null,
    workplace: raw?.workplace ?? null,
    householdId: raw?.householdId ?? null,
    createdAt: raw?.createdAt ?? Date.now(),
    updatedAt: raw?.updatedAt ?? Date.now(),
  };
  return profile;
}

type SignUpArgs = {
  email: string;
  password: string;
  displayName?: string;
  role?: Role; // 1|2|3
};

export async function signUp({
  email,
  password,
  displayName,
  role = ROLES.RESIDENT,
}: SignUpArgs): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);

  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }

  const userDoc: AppUser = {
    uid: cred.user.uid,
    email: cred.user.email,
    displayName: cred.user.displayName,
    role,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, "users", cred.user.uid), userDoc);
  return cred.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const res = await signInWithEmailAndPassword(auth, email, password);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await fbSignOut(auth);
}

export async function updateUserProfile(uid: string, partial: { displayName?: string | null; name?: string | null; phone?: string | null; email?: string | null; department?: string | null }): Promise<void> {
  const ref = doc(db, "users", uid);
  const payload: any = { ...partial, updatedAt: Date.now() };
  // Mirror name/displayName for compatibility across screens
  if (partial?.displayName && !partial?.name) payload.name = partial.displayName;
  if (partial?.name && !partial?.displayName) payload.displayName = partial.name;
  await updateDoc(ref, payload);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("Bạn cần đăng nhập lại để đổi mật khẩu.");
  if (!newPassword || newPassword.length < 6) throw new Error("Mật khẩu mới phải từ 6 ký tự trở lên.");
  const cred = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, cred);
  await updatePassword(user, newPassword);
}
