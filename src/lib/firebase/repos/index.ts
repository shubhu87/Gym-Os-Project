import { collections } from "@/lib/firebase/collections";
import { collectionRepo } from "./collectionRepo";
import type { Notification, Slot } from "@/lib/entities";
import type { Invoice, PaymentRecordLite, RevenueEntryLite } from "@/lib/invoicesStore";
import type {
  CheckInRecord,
  ClassRecord,
  GymMember,
  GymStaff,
  InventoryRecord,
  MembershipPlan,
  TrainerProfile,
} from "@/lib/models/firestore";

export const membersRepo = collectionRepo<GymMember>(collections.members);
export const trainersRepo = collectionRepo<TrainerProfile>(collections.trainers);
export const staffRepo = collectionRepo<GymStaff>(collections.staff);
export const slotsRepo = collectionRepo<Slot>(collections.slots);
export const classesRepo = collectionRepo<ClassRecord>(collections.classes);
export const checkinsRepo = collectionRepo<CheckInRecord>(collections.checkins);
export const inventoryRepo = collectionRepo<InventoryRecord>(collections.inventory);
export const plansRepo = collectionRepo<MembershipPlan>(collections.plans);
export const invoicesRepo = collectionRepo<Invoice>(collections.invoices);
export const paymentsRepo = collectionRepo<PaymentRecordLite>(collections.payments);
export const revenueRepo = collectionRepo<RevenueEntryLite>(collections.revenue);
export const notificationsRepo = collectionRepo<Notification>(collections.notifications);
