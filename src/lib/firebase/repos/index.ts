import { collections } from "@/lib/firebase/collections";
import { collectionRepo } from "./collectionRepo";
import type { Notification, Slot } from "@/lib/entities";
import type { Invoice } from "@/lib/invoicesStore";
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
export const notificationsRepo = collectionRepo<Notification>(collections.notifications);
