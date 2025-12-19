export type InvoiceItem = {
  sku: string;
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  amount: number;
  type?: string; // UTILITY, TRASH, ...
};

export type InvoicePayment = {
  id: string;
  amount: number;
  currency?: string; // VND
  method?: "CASH" | "BANK_TRANSFER" | "CARD" | "WALLET" | "OTHER";
  note?: string;
  receipts?: string[]; // image URLs
  residentUid: string; // who paid
  createdAt: number;
  // Gateway metadata (optional)
  gatewayCardType?: string; // e.g., ATM, QRCODE, INTCARD
  gatewayBankCode?: string; // e.g., NCB
  gatewayTxnNo?: string; // gateway transaction id
  responseCode?: string; // gateway response code
};

export type InvoiceStatus = "DRAFT" | "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE";

export type Invoice = {
  id: string;
  householdId: string;
  residentUid?: string; // Optional owner uid if invoice is resident-specific
  apartment?: string;
  month?: string; // YYYY-MM
  currency?: string; // VND
  items: InvoiceItem[];
  subtotal?: number;
  discount?: number;
  lateFee?: number;
  total: number;
  status: InvoiceStatus;
  dueDate?: string; // YYYY-MM-DD
  notes?: string;
  payments?: InvoicePayment[];
  createdAt: string | number;
  updatedAt?: string | number;
  createdBy?: string;
};
