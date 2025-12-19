export type HouseholdMember = {
  id: string;
  name: string;
  relation: string;
  phone?: string;
  dob?: string; // YYYY-MM-DD (optional)
  createdAt: number;
};

export type Household = {
  id?: string; // doc id (nếu dùng), có thể khác với uid
  ownerUid?: string;
  // Schema A (trước đây)
  address?: string;
  apartmentNumber?: string;
  contactPhone?: string;
  members?: HouseholdMember[]; // hoặc là string[] (Schema B)
  // Schema B (theo dữ liệu hiện có)
  apartment?: string;
  area?: number;
  block?: string;
  floor?: string;
  headId?: string;
  registrationDate?: string;
  status?: string;
  // Common metadata
  createdAt?: number;
  updatedAt?: number;
};

export type IncidentStatus = "pending" | "in_progress" | "resolved";

export type Incident = {
  id: string;
  createdByUid: string;
  title: string;
  description: string;
  status: IncidentStatus;
  images?: string[]; // optional image URLs
  createdAt: number;
  updatedAt: number;
};

export type FeedbackResponse = {
  id: string;
  message: string;
  senderRole?: number; // 1|2|3 optional for display
  createdAt: number;
};

export type Feedback = {
  id: string;
  createdByUid: string;
  message: string;
  anonymous: boolean;
  status: "open" | "closed";
  responses?: FeedbackResponse[];
  images?: string[]; // optional image URLs
  createdAt: number;
  updatedAt: number;
};
