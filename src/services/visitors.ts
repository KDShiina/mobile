// src/services/visitors.ts
import { addDoc, collection, doc, getDocs, query, updateDoc, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';

export type VisitorPayload = {
  name: string;
  phone: string;
  cccd: string;
  people: number;
  department: string;
  purpose: string;
  apartment: string;
};

const COL = 'visitors';

export async function createVisitorRegistration(data: VisitorPayload, createdBy: string) {
  const now = Date.now();
  const payload = {
    ...data,
    status: 'expected',
    createdBy,
    createdAt: now,
    updatedAt: now,
  } as const;
  const ref = await addDoc(collection(db, COL), payload as any);
  return ref.id;
}

export async function cancelVisitorRegistration(id: string) {
  const now = Date.now();
  await updateDoc(doc(db, COL, id), { status: 'canceled', updatedAt: now });
}

export async function listMyVisitors(uid: string) {
  const q = query(collection(db, COL), where('createdBy', '==', uid));
  const snap = await getDocs(q);
  const rows = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
  rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return rows;
}


export function subscribeMyVisitors(uid: string, cb: (rows: any[]) => void) {
  const q = query(
    collection(db, COL),
    where('createdBy', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const unsub = onSnapshot(q, (snap) => {
    const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    cb(rows);
  });
  return unsub;
}
