import { db } from "@/config/firebase";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import type { AppNotification } from "@/types/notification";

const notifsCol = collection(db, "notifications");

export async function createNotification(input: Omit<AppNotification, "id" | "createdAt" | "updatedAt"> & { createdAt?: number }): Promise<string> {
  const now = Date.now();
  const docRef = await addDoc(notifsCol, {
    ...input,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  } as any);
  return docRef.id;
}

export async function updateNotification(id: string, partial: Partial<AppNotification>): Promise<void> {
  const ref = doc(db, "notifications", id);
  await updateDoc(ref, { ...partial, updatedAt: Date.now() } as any);
}

export async function getNotificationById(id: string): Promise<AppNotification | null> {
  const ref = doc(db, "notifications", id);
  const snap = await getDoc(ref);
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as any) } as AppNotification) : null;
}

export function subscribeAllNotifications(cb: (list: AppNotification[]) => void): Unsubscribe {
  const q = query(notifsCol, orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const list: AppNotification[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    cb(list);
  });
}

export function subscribePublishedAll(cb: (list: AppNotification[]) => void): Unsubscribe {
  // Keep subscription simple to avoid requiring a composite index
  const q = query(notifsCol, where("published", "==", true));
  return onSnapshot(q, (snap) => {
    const list: AppNotification[] = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as any) }))
      .sort((a, b) => (b.scheduledAt ?? b.createdAt ?? 0) - (a.scheduledAt ?? a.createdAt ?? 0));
    cb(list);
  });
}
