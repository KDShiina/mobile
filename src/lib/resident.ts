import { db } from "@/config/firebase";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  startAt,
  endAt,
  limit as fblimit,
  arrayUnion,
  type Unsubscribe,
} from "firebase/firestore";
import type {
  Household,
  HouseholdMember,
  Incident,
  IncidentStatus,
  Feedback,
} from "@/types/resident";

const householdsCollection = collection(db, "households");
const householdDoc = (id: string) => doc(db, "households", id);
const incidentsCol = collection(db, "incidents");
const feedbackCol = collection(db, "feedback");
const usersCol = collection(db, "users");

// Tìm hộ theo UID cư dân: ưu tiên tìm theo mảng members (array-contains), nếu không có thì theo headId
export async function findHouseholdIdByMember(uid: string): Promise<string | null> {
  try {
    const q1 = query(householdsCollection, where("members", "array-contains", uid));
    const s1 = await getDocs(q1);
    if (!s1.empty) return s1.docs[0].id;
  } catch {}
  try {
    const q2 = query(householdsCollection, where("headId", "==", uid));
    const s2 = await getDocs(q2);
    if (!s2.empty) return s2.docs[0].id;
  } catch {}
  return null;
}

export async function getHousehold(uid: string): Promise<Household & { docId: string } | null> {
  const id = await findHouseholdIdByMember(uid);
  if (!id) return null;
  const ref = householdDoc(id);
  const snap = await getDoc(ref);
  return snap.exists() ? ({ docId: id, ...(snap.data() as any) } as any) : null;
}

// Lấy hộ gia đình theo document id đã biết (ví dụ users.householdId)
export async function getHouseholdById(docId: string): Promise<(Household & { docId: string }) | null> {
  if (!docId) return null as any;
  const ref = householdDoc(docId);
  const snap = await getDoc(ref);
  return snap.exists() ? ({ docId, ...(snap.data() as any) } as any) : null;
}

export async function updateHouseholdInfo(
  docId: string,
  partial: any
): Promise<void> {
  const ref = householdDoc(docId);
  await updateDoc(ref, { ...partial, updatedAt: Date.now() } as any);
}

type MemberInput = Omit<HouseholdMember, "id" | "createdAt"> | { uid: string } | string;

export async function addHouseholdMember(docId: string, member: MemberInput): Promise<void> {
  const ref = householdDoc(docId);
  const snap = await getDoc(ref);
  const now = Date.now();
  if (!snap.exists()) return;
  const data = snap.data() as any;

  // Schema B: members is string[] of UIDs
  if (Array.isArray(data.members) && data.members.length > 0 && typeof data.members[0] === "string") {
    const uid = typeof member === "string" ? member : (member as any).uid;
    if (!uid) {
      throw new Error("addHouseholdMember: household uses string[] members; please pass a UID string or { uid }");
    }
    const unique = Array.from(new Set([...(data.members as string[]), uid].filter(Boolean)));
    await updateDoc(ref, { members: unique, updatedAt: now } as any);
    return;
  }

  // Schema A: members is HouseholdMember[] objects
  let m: HouseholdMember;
  if (typeof member === "string") {
    m = { id: member, name: member, relation: "Khác", createdAt: now };
  } else if ((member as any).uid) {
    const uid = (member as any).uid as string;
    m = { id: uid, name: uid, relation: "Khác", createdAt: now };
  } else {
    m = { id: `${now}-${Math.random().toString(36).slice(2)}`, createdAt: now, ...(member as any) } as HouseholdMember;
  }
  const members = [...(((data.members as HouseholdMember[]) ?? []) as HouseholdMember[]), m];
  await updateDoc(ref, { members, updatedAt: now } as any);
}

export async function removeHouseholdMember(docId: string, memberIdOrUid: string): Promise<void> {
  const ref = householdDoc(docId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const data = snap.data() as any;
  let members: any[] = Array.isArray(data.members) ? data.members : [];
  if (members.length && typeof members[0] === "string") {
    members = (members as string[]).filter((x) => x !== memberIdOrUid);
  } else {
    members = (members as HouseholdMember[]).filter((m) => m.id !== memberIdOrUid);
  }
  await updateDoc(ref, { members, updatedAt: Date.now() } as any);
}

export async function createIncident(uid: string, title: string, description: string, images?: string[]): Promise<string> {
  const now = Date.now();
  const docRef = await addDoc(incidentsCol, {
    createdByUid: uid,
    title,
    description,
    status: "pending" as IncidentStatus,
    images: images ?? [],
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export function subscribeIncidents(
  uid: string,
  cb: (items: Incident[]) => void
): Unsubscribe {
  const q = query(incidentsCol, where("createdByUid", "==", uid), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const items: Incident[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      cb(items);
    },
    (err) => {
      console.warn("subscribeIncidents error", err?.message || err);
      cb([]);
    }
  );
}

export async function createFeedback(uid: string, message: string, anonymous: boolean, images?: string[]): Promise<string> {
  const now = Date.now();
  const docRef = await addDoc(feedbackCol, {
    createdByUid: uid,
    message,
    anonymous,
    status: "open",
    responses: [],
    images: images ?? [],
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export function subscribeFeedback(
  uid: string,
  cb: (items: Feedback[]) => void
): Unsubscribe {
  const q = query(feedbackCol, where("createdByUid", "==", uid), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const items: Feedback[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      cb(items);
    },
    (err) => {
      console.warn("subscribeFeedback error", err?.message || err);
      cb([]);
    }
  );
}

// Incident helpers
export async function getIncidentById(id: string): Promise<any | null> {
  const ref = doc(db, "incidents", id);
  const snap = await getDoc(ref);
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as any) }) : null;
}

export function subscribeIncidentById(id: string, cb: (item: any | null) => void): Unsubscribe {
  const ref = doc(db, "incidents", id);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) cb(null);
    else cb({ id: snap.id, ...(snap.data() as any) });
  });
}

export async function updateIncident(id: string, partial: any): Promise<void> {
  const ref = doc(db, "incidents", id);
  await updateDoc(ref, { ...partial, updatedAt: Date.now() });
}

export async function appendIncidentImages(id: string, urls: string[]): Promise<void> {
  const ref = doc(db, "incidents", id);
  // Prefer arrayUnion for concurrency
  try {
    await updateDoc(ref, { images: arrayUnion(...urls), updatedAt: Date.now() } as any);
  } catch {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const cur = ((snap.data() as any).images ?? []) as string[];
    const next = Array.from(new Set([...cur, ...urls]));
    await updateDoc(ref, { images: next, updatedAt: Date.now() } as any);
  }
}

export async function deleteIncident(id: string): Promise<void> {
  await deleteDoc(doc(db, "incidents", id));
}

export async function deleteFeedback(id: string): Promise<void> {
  await deleteDoc(doc(db, "feedback", id));
}

// User search (prefix by name or phone)
export type BasicUser = { uid: string; name?: string; phone?: string; email?: string };
export async function searchUsersByNameOrPhone(term: string, max: number = 10): Promise<BasicUser[]> {
  const t = term.trim();
  if (!t) return [];
  const results: Record<string, BasicUser> = {};
  try {
    const q1 = query(usersCol, orderBy("name" as any), startAt(t), endAt(t + "\uf8ff"), fblimit(max));
    const s1 = await getDocs(q1);
    s1.forEach((d) => {
      const x = d.data() as any;
      results[d.id] = { uid: d.id, name: x?.name ?? x?.displayName ?? undefined, phone: x?.phone, email: x?.email };
    });
  } catch {}
  try {
    const q2 = query(usersCol, orderBy("phone" as any), startAt(t), endAt(t + "\uf8ff"), fblimit(max));
    const s2 = await getDocs(q2);
    s2.forEach((d) => {
      const x = d.data() as any;
      results[d.id] = { uid: d.id, name: x?.name ?? x?.displayName ?? undefined, phone: x?.phone, email: x?.email };
    });
  } catch {}
  return Object.values(results).slice(0, max);
}
