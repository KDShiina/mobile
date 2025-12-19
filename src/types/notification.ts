export type AppNotification = {
  id: string;
  title: string;
  message: string;
  audience: "all"; // extendable later
  createdAt: number; // ms epoch
  createdByUid: string;
  published: boolean;
  scheduledAt?: number; // ms epoch (optional: immediate if missing)
  updatedAt?: number;
};

