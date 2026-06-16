import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  type QueryConstraint,
} from "firebase/firestore";
import { db } from "./firebase";
import type { AppUser, DoctorReview, HealthRecord, TeamMember, AuditEntry } from "./types";

// ─── Users / Patients ───────────────────────────────────────────────────────

export const usersRef = () => collection(db, "users");
export const userDocRef = (uid: string) => doc(db, "users", uid);

export async function getUser(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(userDocRef(uid));
  return snap.exists() ? (snap.data() as AppUser) : null;
}

export async function createUser(user: AppUser): Promise<void> {
  await setDoc(userDocRef(user.uid), {
    ...user,
    createdAt: new Date().toISOString(),
  });
}

export async function updateUser(uid: string, data: Partial<AppUser>, editorUid: string, editorName: string): Promise<void> {
  const existing = await getUser(uid);
  const auditEntry: AuditEntry = {
    editedBy: editorUid,
    editedByName: editorName,
    editedAt: new Date().toISOString(),
    changes: {},
  };
  if (existing) {
    for (const key of Object.keys(data) as (keyof AppUser)[]) {
      if (existing[key] !== data[key]) {
        auditEntry.changes[key] = { from: existing[key], to: data[key] };
      }
    }
  }
  const editLog = existing?.editLog ?? [];
  if (Object.keys(auditEntry.changes).length > 0) {
    editLog.push(auditEntry);
  }
  await updateDoc(userDocRef(uid), { ...data, editLog });
}

export async function getPendingUsers(): Promise<AppUser[]> {
  const q = query(usersRef(), where("status", "==", "pending"));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as AppUser);
}

export async function getPatients(): Promise<AppUser[]> {
  const q = query(usersRef(), where("role", "==", "patient"), orderBy("name"));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as AppUser);
}

export async function getDoctors(): Promise<AppUser[]> {
  const q = query(usersRef(), where("role", "in", ["doctor", "admin"]), orderBy("name"));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as AppUser);
}

export async function approveUser(uid: string, role: "doctor" | "patient", editorUid: string, editorName: string): Promise<void> {
  await updateUser(uid, { status: "approved", role }, editorUid, editorName);
}

export async function rejectUser(uid: string, editorUid: string, editorName: string): Promise<void> {
  await updateUser(uid, { status: "rejected" }, editorUid, editorName);
}

// ─── Doctor Reviews ──────────────────────────────────────────────────────────

export const reviewsRef = (patientId: string) =>
  collection(db, "users", patientId, "reviews");

export async function getReviews(patientId: string): Promise<DoctorReview[]> {
  const q = query(reviewsRef(patientId), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as DoctorReview));
}

export async function addReview(patientId: string, review: Omit<DoctorReview, "id">): Promise<string> {
  // Firestore rejects undefined values — strip them out
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(review)) {
    if (value !== undefined) clean[key] = value;
  }
  const ref = await addDoc(reviewsRef(patientId), {
    ...clean,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
}

export async function updateReview(
  patientId: string,
  reviewId: string,
  data: Partial<DoctorReview>,
  editorUid: string,
  editorName: string
): Promise<void> {
  const ref = doc(db, "users", patientId, "reviews", reviewId);
  const snap = await getDoc(ref);
  const existing = snap.data() as DoctorReview | undefined;
  const auditEntry: AuditEntry = {
    editedBy: editorUid,
    editedByName: editorName,
    editedAt: new Date().toISOString(),
    changes: {},
  };
  if (existing) {
    const existingAny = existing as unknown as Record<string, unknown>;
    const dataAny = data as unknown as Record<string, unknown>;
    for (const key of Object.keys(data)) {
      if (existingAny[key] !== dataAny[key]) {
        auditEntry.changes[key] = { from: existingAny[key], to: dataAny[key] };
      }
    }
  }
  const editLog = existing?.editLog ?? [];
  if (Object.keys(auditEntry.changes).length > 0) editLog.push(auditEntry);
  await updateDoc(ref, { ...data, editLog });
}

export async function deleteReview(patientId: string, reviewId: string): Promise<void> {
  await deleteDoc(doc(db, "users", patientId, "reviews", reviewId));
}

// ─── Health Records ───────────────────────────────────────────────────────────

export const recordsRef = (patientId: string) =>
  collection(db, "users", patientId, "healthRecords");

export async function getHealthRecords(patientId: string): Promise<HealthRecord[]> {
  const q = query(recordsRef(patientId), orderBy("measuredAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as HealthRecord));
}

export async function addHealthRecord(patientId: string, record: Omit<HealthRecord, "id">): Promise<string> {
  const ref = await addDoc(recordsRef(patientId), {
    ...record,
    createdAt: new Date().toISOString(),
  });
  return ref.id;
}

export async function updateHealthRecord(
  patientId: string,
  recordId: string,
  data: Partial<HealthRecord>,
  editorUid: string,
  editorName: string
): Promise<void> {
  const ref = doc(db, "users", patientId, "healthRecords", recordId);
  const snap = await getDoc(ref);
  const existing = snap.data() as HealthRecord | undefined;
  const auditEntry: AuditEntry = {
    editedBy: editorUid,
    editedByName: editorName,
    editedAt: new Date().toISOString(),
    changes: {},
  };
  if (existing) {
    const existingAny = existing as unknown as Record<string, unknown>;
    const dataAny = data as unknown as Record<string, unknown>;
    for (const key of Object.keys(data)) {
      if (existingAny[key] !== dataAny[key]) {
        auditEntry.changes[key] = { from: existingAny[key], to: dataAny[key] };
      }
    }
  }
  const editLog = existing?.editLog ?? [];
  if (Object.keys(auditEntry.changes).length > 0) editLog.push(auditEntry);
  await updateDoc(ref, { ...data, editLog });
}

export async function deleteHealthRecord(patientId: string, recordId: string): Promise<void> {
  await deleteDoc(doc(db, "users", patientId, "healthRecords", recordId));
}

// ─── Real-time subscriptions ─────────────────────────────────────────────────

export function subscribeToPatients(cb: (patients: AppUser[]) => void) {
  const q = query(usersRef(), where("role", "==", "patient"), orderBy("name"));
  return onSnapshot(q, snap => cb(snap.docs.map(d => d.data() as AppUser)));
}

export function subscribeToReviews(patientId: string, cb: (reviews: DoctorReview[]) => void) {
  const q = query(reviewsRef(patientId), orderBy("createdAt", "desc"));
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as DoctorReview))));
}

export function subscribeToHealthRecords(patientId: string, cb: (records: HealthRecord[]) => void) {
  const q = query(recordsRef(patientId), orderBy("measuredAt", "desc"));
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as HealthRecord))));
}

export function subscribeToPendingUsers(cb: (users: AppUser[]) => void) {
  const q = query(usersRef(), where("status", "==", "pending"));
  return onSnapshot(q, snap => cb(snap.docs.map(d => d.data() as AppUser)));
}
