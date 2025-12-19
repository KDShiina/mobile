import { db } from "@/config/firebase";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  updateDoc,
  where,
  addDoc,
  getDocs,
  type Unsubscribe,
} from "firebase/firestore";
import type { Invoice, InvoicePayment } from "@/types/invoice";

const invoicesCol = collection(db, "invoices");

export function subscribeInvoicesByHousehold(householdId: string, cb: (list: Invoice[]) => void): Unsubscribe {
  // Avoid orderBy to reduce index requirements; sort on client
  const q = query(invoicesCol, where("householdId", "==", householdId));
  return onSnapshot(
    q,
    (snap) => {
      const items: Invoice[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      cb(items);
    },
    () => cb([])
  );
}

export async function getInvoicesByHousehold(householdId: string): Promise<Invoice[]> {
  const q = query(invoicesCol, where("householdId", "==", householdId));
  const s = await getDocs(q);
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export function subscribeInvoicesByResident(uid: string, cb: (list: Invoice[]) => void): Unsubscribe {
  const q = query(invoicesCol, where("residentUid", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: Invoice[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      cb(items);
    },
    () => cb([])
  );
}

export async function getInvoicesByResident(uid: string): Promise<Invoice[]> {
  const q = query(invoicesCol, where("residentUid", "==", uid));
  const s = await getDocs(q);
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export function subscribeInvoicesByApartment(apartment: string, cb: (list: Invoice[]) => void): Unsubscribe {
  const q = query(invoicesCol, where("apartment", "==", apartment));
  return onSnapshot(
    q,
    (snap) => {
      const items: Invoice[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      cb(items);
    },
    () => cb([])
  );
}

export async function getInvoicesByApartment(apartment: string): Promise<Invoice[]> {
  const q = query(invoicesCol, where("apartment", "==", apartment));
  const s = await getDocs(q);
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export function subscribeInvoiceById(id: string, cb: (inv: Invoice | null) => void): Unsubscribe {
  const ref = doc(db, "invoices", id);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) return cb(null);
    cb({ id: snap.id, ...(snap.data() as any) });
  });
}

export async function getInvoiceById(id: string): Promise<Invoice | null> {
  const ref = doc(db, "invoices", id);
  const s = await getDoc(ref);
  return s.exists() ? ({ id: s.id, ...(s.data() as any) } as Invoice) : null;
}

function sumPayments(payments?: InvoicePayment[]): number {
  if (!payments || !Array.isArray(payments)) return 0;
  return payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
}

function deriveStatus(inv: Invoice): Invoice["status"] {
  const total = Number(inv.total) || 0;
  const paid = sumPayments(inv.payments);
  const due = inv.dueDate ? new Date(inv.dueDate).getTime() : undefined;
  const now = Date.now();
  if (paid >= total && total > 0) return "PAID";
  if (paid > 0 && paid < total) return "PARTIAL";
  if (total <= 0) return inv.status || "UNPAID";
  if (due && now > due && (inv.status === "UNPAID" || inv.status === "PARTIAL" || inv.status === "DRAFT")) return "OVERDUE";
  return inv.status || "UNPAID";
}

export async function addInvoicePayment(
  invoiceId: string,
  payment: Omit<InvoicePayment, "id" | "createdAt"> & { createdAt?: number }
): Promise<void> {
  const ref = doc(db, "invoices", invoiceId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Invoice not found");
  const inv = { id: snap.id, ...(snap.data() as any) } as Invoice;
  const now = Date.now();
  const p: InvoicePayment = {
    id: `${now}-${Math.random().toString(36).slice(2)}`,
    createdAt: payment.createdAt ?? now,
    amount: Number(payment.amount) || 0,
    currency: payment.currency ?? inv.currency ?? "VND",
    method: payment.method ?? "OTHER",
    note: payment.note,
    receipts: payment.receipts ?? [],
    residentUid: payment.residentUid,
  };
  const payments = Array.isArray(inv.payments) ? [...inv.payments, p] : [p];
  const next: Partial<Invoice> = {
    payments,
    status: deriveStatus({ ...inv, payments } as Invoice),
    updatedAt: new Date().toISOString(),
  };
  await updateDoc(ref, next as any);
}
