import { collection, doc, getDoc, getDocs, limit, query, setDoc, where } from "firebase/firestore";
import { collections } from "@/lib/firebase/collections";
import { getFirebaseDb } from "@/lib/firebase/client";
import { buildSystemSeedId } from "@/lib/firebase/systemDocs";

type AppUserRole = "admin" | "member" | "superadmin" | "trainer" | "staff";

export const fallbackGymId = "gym_gymos_hq";
export const fallbackGymName = "GymOS HQ";
export const adminGymResolutionErrorMessage =
  "Admin session could not resolve a gymId (build 2026-04-24). Please sign in again.";

type BootstrapInput = {
  uid: string;
  email: string;
  name: string;
  role: AppUserRole;
  gymId?: string;
  gymName?: string;
};

type BootstrapUserDoc = {
  gymId?: string;
  gymName?: string;
  email?: string;
  name?: string;
  role?: AppUserRole;
  status?: string;
  createdAt?: string;
};

const defaultPlans = [
  {
    id: "lite",
    name: "Lite",
    price: 1499,
    cycle: "monthly",
    durationMonths: 1,
    description: "Entry-level access for regular gym floor usage.",
    features: ["Gym floor access", "2 classes / week", "Basic support"],
    status: "active",
  },
  {
    id: "standard",
    name: "Standard",
    price: 2499,
    cycle: "monthly",
    durationMonths: 1,
    description: "Balanced option for most active members.",
    features: ["Unlimited gym access", "5 classes / week", "Priority support"],
    status: "active",
  },
  {
    id: "elite",
    name: "Elite",
    price: 3999,
    cycle: "monthly",
    durationMonths: 1,
    description: "Premium access with coach support and guest passes.",
    features: ["Unlimited classes", "Guest passes", "Coach support"],
    status: "active",
  },
] as const;

export async function ensureFirestoreSchemaForUser(input: BootstrapInput) {
  const db = getFirebaseDb();
  if (!db) {
    return {
      uid: input.uid,
      email: normalizeEmail(input.email),
      name: input.name.trim() || "User",
      role: input.role,
      gymId: input.gymId,
    };
  }

  const now = new Date().toISOString();
  const email = normalizeEmail(input.email);
  const userRef = doc(db, collections.users, input.uid);
  const existingUserSnap = await getDoc(userRef);
  const existingUser = existingUserSnap.exists()
    ? (existingUserSnap.data() as BootstrapUserDoc)
    : undefined;

  const role = existingUser?.role ?? input.role;
  const name = input.name.trim() || existingUser?.name || "User";
  const resolvedGymId =
    normalizeGymId(input.gymId) ||
    normalizeGymId(existingUser?.gymId) ||
    (await resolveGymIdForUser({
      uid: input.uid,
      email,
      role,
    }));
  const gymId =
    normalizeGymId(resolvedGymId) ||
    (role === "superadmin" ? await resolveDefaultGymId() : undefined);
  const gymName = input.gymName?.trim() || existingUser?.gymName || buildDefaultGymName(name);

  if ((role === "admin" || role === "superadmin") && gymId) {
    if (role === "superadmin") {
      await ensureGymDoc({
        gymId,
        gymName,
        ownerAdminUid: input.uid,
        email,
        now,
      });
      await ensurePendingAdminDoc({
        uid: input.uid,
        email,
        gymId,
        gymName,
        name,
        now,
      });
    }
    await ensureDefaultPlans(gymId, now);
    await ensureCollectionSchemaSeeds(gymId, now);
    await setDoc(
      doc(db, collections.appSettings, "admin-subscription"),
      {
        planId: "standard",
        defaultGymId: gymId,
        source: "bootstrap",
        checkedAt: now,
      },
      { merge: true },
    );
  }

  await setDoc(
    userRef,
    {
      uid: input.uid,
      email,
      name,
      role,
      gymId,
      gymName,
      locale: "en-IN",
      timezone: "Asia/Kolkata",
      status: existingUser?.status ?? "active",
      createdAt: existingUser?.createdAt ?? now,
      updatedAt: now,
    },
    { merge: true },
  );

  return {
    uid: input.uid,
    email,
    name,
    role,
    gymId,
  };
}

async function resolveGymIdForUser(input: { uid: string; email: string; role: AppUserRole }) {
  const db = getFirebaseDb();
  if (!db) return undefined;

  if (input.role === "admin") {
    const pendingRef = doc(db, collections.pendingAdmins, normalizedEmailId(input.email));
    const pendingSnap = await getDoc(pendingRef);
    if (pendingSnap.exists()) {
      const pending = pendingSnap.data() as { gymId?: string };
      const pendingGymId = normalizeGymId(pending.gymId);
      if (pendingGymId) return pendingGymId;
    }
    return (await resolveDefaultGymId()) || buildGymId(input.uid, input.email);
  }

  const lookups = [
    { name: collections.members, userField: "userId", emailField: "email" },
    { name: collections.staff, userField: "userId", emailField: "email" },
    { name: collections.trainers, userField: "userId", emailField: "email" },
  ] as const;

  for (const lookup of lookups) {
    const byUser = await getDocs(
      query(collection(db, lookup.name), where(lookup.userField, "==", input.uid), limit(1)),
    );
    const userMatch = byUser.docs[0]?.data() as { gymId?: string } | undefined;
    const userGymId = normalizeGymId(userMatch?.gymId);
    if (userGymId) return userGymId;

    const byEmail = await getDocs(
      query(collection(db, lookup.name), where(lookup.emailField, "==", input.email), limit(1)),
    );
    const emailMatch = byEmail.docs[0]?.data() as { gymId?: string } | undefined;
    const emailGymId = normalizeGymId(emailMatch?.gymId);
    if (emailGymId) return emailGymId;
  }

  return undefined;
}

async function resolveDefaultGymId() {
  const db = getFirebaseDb();
  if (!db) return fallbackGymId;

  const appSettingsRef = doc(db, collections.appSettings, "admin-subscription");
  const appSettingsSnap = await getDoc(appSettingsRef);
  if (appSettingsSnap.exists()) {
    const data = appSettingsSnap.data() as { defaultGymId?: string };
    const defaultGymId = normalizeGymId(data.defaultGymId);
    if (defaultGymId) return defaultGymId;
  }

  const gymsSnap = await getDocs(query(collection(db, collections.gyms), limit(1)));
  const gymDoc = gymsSnap.docs[0];
  return gymDoc?.id ?? fallbackGymId;
}

export async function resolveOperationalGymId(input: { uid?: string; email?: string }) {
  const db = getFirebaseDb();
  if (!db) {
    return fallbackGymId;
  }

  if (input.uid) {
    const userSnap = await getDoc(doc(db, collections.users, input.uid));
    if (userSnap.exists()) {
      const data = userSnap.data() as { gymId?: string };
      const gymId = normalizeGymId(data.gymId);
      if (gymId) return gymId;
    }
  }

  const normalizedEmail = normalizeEmail(input.email ?? "");
  if (normalizedEmail) {
    const pendingSnap = await getDoc(
      doc(db, collections.pendingAdmins, normalizedEmailId(normalizedEmail)),
    );
    if (pendingSnap.exists()) {
      const data = pendingSnap.data() as { gymId?: string };
      const gymId = normalizeGymId(data.gymId);
      if (gymId) return gymId;
    }

    const byEmail = await getDocs(
      query(collection(db, collections.users), where("email", "==", normalizedEmail), limit(1)),
    );
    const emailMatch = byEmail.docs[0]?.data() as { gymId?: string } | undefined;
    const emailGymId = normalizeGymId(emailMatch?.gymId);
    if (emailGymId) return emailGymId;
  }

  return resolveDefaultGymId();
}

export async function ensureOperationalGymId(input: {
  uid?: string;
  email?: string;
  name?: string;
  role?: AppUserRole;
}) {
  const db = getFirebaseDb();
  const uid = input.uid?.trim();
  const email = normalizeEmail(input.email ?? "");

  if (!db || !uid) {
    return (await resolveOperationalGymId({ uid, email })) || fallbackGymId;
  }

  const userSnap = await getDoc(doc(db, collections.users, uid));
  const existingUser = userSnap.exists() ? (userSnap.data() as BootstrapUserDoc) : undefined;
  const role = input.role ?? existingUser?.role ?? "admin";
  const name = input.name?.trim() || existingUser?.name || "Admin";
  const knownEmail = email || normalizeEmail(existingUser?.email ?? "");

  const repaired = await ensureFirestoreSchemaForUser({
    uid,
    email: knownEmail,
    name,
    role,
    gymId: normalizeGymId(existingUser?.gymId),
    gymName: existingUser?.gymName,
  }).catch(() => null);
  const repairedGymId = normalizeGymId(repaired?.gymId);
  if (repairedGymId) return repairedGymId;

  if (role === "admin" || role === "superadmin") {
    const fallbackRepaired = await ensureFirestoreSchemaForUser({
      uid,
      email: knownEmail,
      name,
      role,
      gymId: fallbackGymId,
      gymName: existingUser?.gymName || fallbackGymName,
    }).catch(() => null);
    const fallbackResolvedGymId = normalizeGymId(fallbackRepaired?.gymId);
    if (fallbackResolvedGymId) return fallbackResolvedGymId;
  }

  return (await resolveOperationalGymId({ uid, email: knownEmail })) || fallbackGymId;
}

async function ensureGymDoc(input: {
  gymId: string;
  gymName: string;
  ownerAdminUid: string;
  email: string;
  now: string;
}) {
  const db = getFirebaseDb();
  if (!db) return;
  const gymRef = doc(db, collections.gyms, input.gymId);
  const gymSnap = await getDoc(gymRef);
  if (gymSnap.exists()) return;

  await setDoc(gymRef, {
    id: input.gymId,
    name: input.gymName,
    slug: slugify(input.gymName || input.gymId),
    ownerAdminUid: input.ownerAdminUid,
    status: "active",
    contactEmail: input.email,
    country: "IN",
    timezone: "Asia/Kolkata",
    currency: "INR",
    createdAt: input.now,
    updatedAt: input.now,
  });
}

async function ensurePendingAdminDoc(input: {
  uid: string;
  email: string;
  gymId: string;
  gymName: string;
  name: string;
  now: string;
}) {
  const db = getFirebaseDb();
  if (!db) return;
  await setDoc(
    doc(db, collections.pendingAdmins, normalizedEmailId(input.email)),
    {
      uid: input.uid,
      gymId: input.gymId,
      gymName: input.gymName,
      name: input.name,
      email: input.email,
      role: "admin",
      subscriptionActive: true,
      subscriptionMonths: 1,
      subscriptionAmount: 0,
      status: "active",
      onboardedAt: input.now,
      createdAt: input.now,
      updatedAt: input.now,
    },
    { merge: true },
  );
}

async function ensureDefaultPlans(gymId: string, now: string) {
  const db = getFirebaseDb();
  if (!db) return;

  await Promise.all(
    defaultPlans.map(async (plan) => {
      const ref = doc(db, collections.plans, plan.id);
      const snap = await getDoc(ref);
      if (snap.exists()) return;
      await setDoc(ref, {
        ...plan,
        gymId,
        createdAt: now,
        updatedAt: now,
      });
    }),
  );
}

async function ensureCollectionSchemaSeeds(gymId: string, now: string) {
  const db = getFirebaseDb();
  if (!db) return;

  const schemaDay = now.slice(0, 10);
  const schemaMonth = now.slice(0, 7);

  const seeds = [
    {
      collectionName: collections.memberships,
      id: buildSystemSeedId(collections.memberships),
      data: {
        id: buildSystemSeedId(collections.memberships),
        gymId,
        memberId: "__schema__member",
        planId: "standard",
        status: "cancelled",
        startsAt: now,
        endsAt: now,
        billingCycle: "monthly",
        autoRenew: false,
        price: 0,
        finalAmount: 0,
        source: "admin",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.invoices,
      id: buildSystemSeedId(collections.invoices),
      data: {
        id: buildSystemSeedId(collections.invoices),
        gymId,
        member: "Schema Billing",
        amount: 0,
        issued: schemaDay,
        due: schemaDay,
        status: "Paid",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.payments,
      id: buildSystemSeedId(collections.payments),
      data: {
        id: buildSystemSeedId(collections.payments),
        gymId,
        amount: 0,
        currency: "INR",
        mode: "cash",
        status: "paid",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.revenue,
      id: buildSystemSeedId(collections.revenue),
      data: {
        id: buildSystemSeedId(collections.revenue),
        gymId,
        source: "other",
        grossAmount: 0,
        discountAmount: 0,
        taxAmount: 0,
        netAmount: 0,
        recognizedOn: schemaDay,
        currency: "INR",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.trainers,
      id: buildSystemSeedId(collections.trainers),
      data: {
        id: buildSystemSeedId(collections.trainers),
        gymId,
        name: "Schema Trainer",
        specialty: "System",
        load: 0,
        rating: 0,
        email: "schema.trainer@gymos.local",
        phone: "",
        joinedAt: schemaDay,
        salary: 0,
        paid: 0,
        initials: "SC",
        status: "inactive",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.staff,
      id: buildSystemSeedId(collections.staff),
      data: {
        id: buildSystemSeedId(collections.staff),
        gymId,
        staffCode: "SYSTEM",
        name: "Schema Staff",
        role: "other",
        email: "schema.staff@gymos.local",
        phone: "",
        shift: "System",
        salary: 0,
        initials: "SC",
        status: "inactive",
        joinedAt: schemaDay,
        salaryType: "monthly",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.classes,
      id: buildSystemSeedId(collections.classes),
      data: {
        id: buildSystemSeedId(collections.classes),
        gymId,
        name: "Schema Class",
        trainerId: buildSystemSeedId(collections.trainers),
        capacity: 0,
        booked: 0,
        status: "cancelled",
        startsAt: now,
        endsAt: now,
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.classBookings,
      id: buildSystemSeedId(collections.classBookings),
      data: {
        id: buildSystemSeedId(collections.classBookings),
        gymId,
        classId: buildSystemSeedId(collections.classes),
        memberId: "__schema__member",
        status: "cancelled",
        bookedAt: now,
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.slots,
      id: buildSystemSeedId(collections.slots),
      data: {
        id: buildSystemSeedId(collections.slots),
        day: "Mon",
        start: "00:00",
        end: "00:00",
        zone: "Studio",
        capacity: 0,
        booked: 0,
        trainerId: buildSystemSeedId(collections.trainers),
        isSystemSeed: true,
      },
    },
    {
      collectionName: collections.inventory,
      id: buildSystemSeedId(collections.inventory),
      data: {
        id: buildSystemSeedId(collections.inventory),
        gymId,
        name: "Schema Inventory",
        category: "Consumables",
        stock: 0,
        reorderAt: 0,
        unitCost: 0,
        supplier: "System",
        status: "out_of_stock",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.inventoryMovements,
      id: buildSystemSeedId(collections.inventoryMovements),
      data: {
        id: buildSystemSeedId(collections.inventoryMovements),
        gymId,
        itemId: buildSystemSeedId(collections.inventory),
        type: "adjustment",
        quantity: 0,
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: collections.assignments,
      id: buildSystemSeedId(collections.assignments),
      data: {
        id: buildSystemSeedId(collections.assignments),
        gymId,
        memberId: "__schema__member",
        trainerId: buildSystemSeedId(collections.trainers),
        assignedAt: now,
        isSystemSeed: true,
      },
    },
    {
      collectionName: collections.salaryRecords,
      id: buildSystemSeedId(collections.salaryRecords),
      data: {
        id: buildSystemSeedId(collections.salaryRecords),
        gymId,
        trainerId: buildSystemSeedId(collections.trainers),
        month: schemaMonth,
        amount: 0,
        paidAmount: 0,
        status: "pending",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
  ] as const;

  await Promise.all(
    seeds.map(async (seed) => {
      const ref = doc(db, seed.collectionName, seed.id);
      const snap = await getDoc(ref);
      if (snap.exists()) return;
      await setDoc(ref, seed.data);
    }),
  );
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizeGymId(gymId?: string) {
  const normalized = gymId?.trim();
  return normalized || undefined;
}

function normalizedEmailId(email: string) {
  return normalizeEmail(email).replace(/[^a-z0-9]/gi, "_");
}

function buildGymId(uid: string, email: string) {
  return `gym_${slugify(email.split("@")[0] || uid).slice(0, 24) || uid.slice(0, 12)}`;
}

function buildDefaultGymName(name: string) {
  return name ? `${name}'s Gym` : "GymOS Gym";
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
