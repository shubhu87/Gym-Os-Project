import { collections } from "@/lib/firebase/collections";
import { collectionRepo } from "./collectionRepo";
import type { Notification } from "@/lib/mock";
import type { Invoice } from "@/lib/invoicesStore";
import type { Plan } from "@/lib/plansStore";
import type { Member, Trainer, StaffMember, Slot, InventoryItem } from "@/lib/mock";

export const membersRepo = collectionRepo<Member>(collections.members);
export const trainersRepo = collectionRepo<Trainer>(collections.trainers);
export const staffRepo = collectionRepo<StaffMember>(collections.users);
export const slotsRepo = collectionRepo<Slot>(collections.slots);
export const inventoryRepo = collectionRepo<InventoryItem>(collections.inventory);
export const plansRepo = collectionRepo<Plan>(collections.plans);
export const invoicesRepo = collectionRepo<Invoice>(collections.invoices);
export const notificationsRepo = collectionRepo<Notification>(collections.notifications);
