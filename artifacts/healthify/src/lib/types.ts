export type UserRole = "admin" | "doctor" | "patient";
export type UserStatus = "pending" | "approved" | "rejected";
export type RecordType = "BP" | "SUGAR" | "WEIGHT" | "HEIGHT" | "DOCUMENT";
export type Sex = "male" | "female" | "other";

export interface AuditEntry {
  editedBy: string;
  editedByName: string;
  editedAt: string;
  changes: Record<string, { from: unknown; to: unknown }>;
}

export interface AppUser {
  uid: string;
  name: string;
  phone: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  age?: number;
  sex?: Sex;
  height?: number;
  weight?: number;
  createdAt: string;
  createdBy?: string;
  createdByName?: string;
  editLog?: AuditEntry[];
}

export interface DoctorReview {
  id: string;
  patientId: string;
  text?: string;
  imageUrl?: string;
  audioUrl?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  editLog?: AuditEntry[];
}

export interface HealthRecord {
  id: string;
  patientId: string;
  type: RecordType;
  measuredAt: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  editLog?: AuditEntry[];

  systolic?: number;
  diastolic?: number;
  sugarLevel?: number;
  sugarUnit?: "mg/dL" | "mmol/L";
  weight?: number;
  weightUnit?: "kg" | "lbs";
  height?: number;
  heightUnit?: "cm" | "in";
  documentUrl?: string;
  documentName?: string;
  notes?: string;
}

export interface TeamMember {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  addedAt: string;
  addedBy: string;
}
