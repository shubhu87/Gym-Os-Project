import type { Role } from "@/lib/auth";
import type { Invoice } from "@/lib/invoicesStore";
import type { Plan } from "@/lib/plansStore";
import type { Member, Notification, Slot, StaffMember, Trainer, InventoryItem } from "@/lib/mock";

export type FirestoreUser = {
  uid: string;
  email: string;
  name: string;
  role: Role;
  gymName?: string;
  locale: "en-IN";
  timezone: "Asia/Kolkata";
  createdAt: string;
  updatedAt: string;
};

export type PendingAdmin = {
  uid?: string;
  gymName?: string;
  name: string;
  email: string;
  role: "admin";
  subscriptionActive: boolean;
  subscriptionMonths: number;
  subscriptionAmount: number;
  subscriptionStartedAt?: string;
  subscriptionEndsAt?: string;
  onboardedAt?: string;
  status?: "pending" | "active" | "expired";
  createdAt: string;
  updatedAt: string;
};

export type FirestoreCollections = {
  users: FirestoreUser;
  plans: Plan;
  subscriptions: { userId: string; planId: string };
  invoices: Invoice;
  notifications: Notification;
  members: Member;
  trainers: Trainer;
  classes: { id: string; name: string; trainer: string; time: string; capacity: number; booked: number };
  slots: Slot;
  checkins: { id: string; member: string; time: string; method: string; status: string };
  inventory: InventoryItem;
  payments: { id: string; member: string; amount: number; mode: string; status: string; createdAt: string };
  assignments: { id: string; memberId: string; trainerId: string; assignedAt: string };
  salaryRecords: { id: string; trainerId: string; month: string; amount: number; status: string };
  appSettings: { planId?: string; checkedAt?: unknown; source?: string };
  pendingAdmins: PendingAdmin;
  staff: StaffMember;
};
