import { doc, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "./client";
import { collections } from "./collections";
import {
  classes,
  inventory,
  invoices,
  members,
  notificationsSeed,
  slots,
  staff,
  trainers,
} from "@/lib/mock";
import type { Plan } from "@/lib/plansStore";

const defaultPlans: Plan[] = [
  {
    id: "lite",
    name: "Lite",
    price: 1499,
    cycle: "monthly",
    durationMonths: 1,
    description: "Entry-level access for regular gym floor usage.",
    features: ["Gym floor access", "2 classes / week", "Basic support"],
  },
  {
    id: "standard",
    name: "Standard",
    price: 2499,
    cycle: "monthly",
    durationMonths: 1,
    description: "Balanced option for most active members.",
    features: ["Unlimited gym access", "5 classes / week", "Priority support"],
  },
  {
    id: "elite",
    name: "Elite",
    price: 3999,
    cycle: "monthly",
    durationMonths: 1,
    description: "Premium access with coach support and guest passes.",
    features: ["Unlimited classes", "Guest passes", "Coach support"],
  },
];

export async function seedFirestoreFromMock() {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase DB is not configured.");

  const now = new Date().toISOString();
  const ops: Array<Promise<void>> = [];
  members.forEach((item) => ops.push(setDoc(doc(db, collections.members, item.id), { ...item, createdAt: now, updatedAt: now })));
  trainers.forEach((item) => ops.push(setDoc(doc(db, collections.trainers, item.id), { ...item, createdAt: now, updatedAt: now })));
  staff.forEach((item) => ops.push(setDoc(doc(db, collections.users, item.id), { ...item, createdAt: now, updatedAt: now })));
  slots.forEach((item) => ops.push(setDoc(doc(db, collections.slots, item.id), item)));
  classes.forEach((item) => ops.push(setDoc(doc(db, collections.classes, item.id), item)));
  inventory.forEach((item) => ops.push(setDoc(doc(db, collections.inventory, item.id), item)));
  invoices.forEach((item) => ops.push(setDoc(doc(db, collections.invoices, item.id), item)));
  notificationsSeed.forEach((item) =>
    ops.push(setDoc(doc(db, collections.notifications, item.id), item)),
  );
  defaultPlans.forEach((item) => ops.push(setDoc(doc(db, collections.plans, item.id), item)));

  await Promise.all(ops);
}
