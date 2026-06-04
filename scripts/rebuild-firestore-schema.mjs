import fs from "node:fs";
import path from "node:path";

const projectId = "gymos-ed7ee";
const defaultGymId = "gym_gymos_hq";
const defaultGymName = "GymOS HQ";
const timezone = "Asia/Kolkata";
const locale = "en-IN";
const now = new Date().toISOString();

const firebaseToolsPath = path.join(
  process.env.USERPROFILE || "",
  ".config",
  "configstore",
  "firebase-tools.json",
);

const envPath = path.join(process.cwd(), ".env");
const env = readEnvFile(envPath);
const superadminEmails = new Set(
  String(env.VITE_SUPERADMIN_EMAIL || "")
    .split(",")
    .map((email) => normalizeEmail(email))
    .filter(Boolean),
);
const primarySuperadminEmail = [...superadminEmails][0] || "";

const firebaseTools = JSON.parse(fs.readFileSync(firebaseToolsPath, "utf8"));
const accessToken = firebaseTools?.tokens?.access_token;

if (!accessToken) {
  throw new Error("Could not read Firebase CLI access token.");
}

const authUsers = await fetchAuthUsers();
const adminEmails = new Set(
  ["durga.garkal@gmail.com", "shubhamgarkal14@gmail.com"].map(normalizeEmail).filter(Boolean),
);

const usersToUpsert = [];

for (const user of authUsers) {
  const email = normalizeEmail(user.email || "");
  if (!email) continue;

  let role = "member";
  let gymId;
  let gymName;

  if (superadminEmails.has(email)) {
    role = "superadmin";
  } else if (adminEmails.has(email)) {
    role = "admin";
    gymId = defaultGymId;
    gymName = defaultGymName;
  }

  usersToUpsert.push({
    uid: user.localId,
    email,
    name: humanizeEmail(email),
    role,
    gymId,
    gymName,
    locale,
    timezone,
    status: "active",
    createdAt: user.createdAt ? new Date(Number(user.createdAt)).toISOString() : now,
    updatedAt: now,
    lastLoginAt: user.lastLoginAt ? new Date(Number(user.lastLoginAt)).toISOString() : undefined,
  });
}

await upsertDocument("gyms", defaultGymId, {
  id: defaultGymId,
  name: defaultGymName,
  slug: "gymos-hq",
  brandName: defaultGymName,
  status: "active",
  contactEmail:
    usersToUpsert.find((user) => user.role === "admin")?.email ||
    primarySuperadminEmail ||
    "admin@gymos.local",
  country: "IN",
  timezone,
  currency: "INR",
  createdAt: now,
  updatedAt: now,
});

for (const user of usersToUpsert) {
  await upsertDocument("users", user.uid, user);
}

for (const user of usersToUpsert.filter((user) => user.role === "admin")) {
  await upsertDocument("pendingAdmins", normalizedEmailId(user.email), {
    uid: user.uid,
    gymId: defaultGymId,
    gymName: defaultGymName,
    name: user.name,
    email: user.email,
    role: "admin",
    subscriptionActive: true,
    subscriptionMonths: 1,
    subscriptionAmount: 0,
    subscriptionStartedAt: now,
    subscriptionEndsAt: addMonthsIso(1),
    status: "active",
    onboardedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  await upsertDocument("subscriptions", user.uid, {
    id: user.uid,
    gymId: defaultGymId,
    adminUid: user.uid,
    planId: "standard",
    status: "active",
    billingCycle: "monthly",
    amount: 0,
    startsAt: now,
    endsAt: addMonthsIso(1),
    autoRenew: false,
    createdAt: now,
    updatedAt: now,
  });
}

for (const plan of buildDefaultPlans()) {
  await upsertDocument("plans", plan.id, plan);
}

await upsertDocument("appSettings", "admin-subscription", {
  planId: "standard",
  defaultGymId,
  source: "schema-rebuild",
  checkedAt: now,
});

await upsertDocument("appSettings", "bootstrap", {
  defaultGymId,
  source: "schema-rebuild",
  checkedAt: now,
  schemaVersion: "2026-04-24",
  schemaCollections: buildSchemaSeedCollectionNames(),
});

for (const seed of buildSchemaSeeds()) {
  await upsertDocument(seed.collectionName, seed.id, seed.data);
}

console.log(
  JSON.stringify(
    {
      projectId,
      defaultGymId,
      usersRestored: usersToUpsert.length,
      schemaCollectionsSeeded: buildSchemaSeedCollectionNames(),
      adminUsers: usersToUpsert.filter((user) => user.role === "admin").map((user) => user.email),
      memberUsers: usersToUpsert.filter((user) => user.role === "member").map((user) => user.email),
      superadminUsers: usersToUpsert
        .filter((user) => user.role === "superadmin")
        .map((user) => user.email),
    },
    null,
    2,
  ),
);

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const entries = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    entries[key] = value;
  }
  return entries;
}

async function fetchAuthUsers() {
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:batchGet`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to list Firebase Auth users (${response.status}).`);
  }
  const json = await response.json();
  return Array.isArray(json.users) ? json.users : [];
}

async function upsertDocument(collectionName, documentId, data) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collectionName}/${encodeURIComponent(documentId)}`;
  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: toFirestoreMap(data) }),
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(
      `Failed to upsert ${collectionName}/${documentId}: ${response.status} ${message}`,
    );
  }
}

function toFirestoreMap(value) {
  const fields = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (nestedValue === undefined) continue;
    fields[key] = toFirestoreValue(nestedValue);
  }
  return fields;
}

function toFirestoreValue(value) {
  if (value === null) return { nullValue: null };
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === "object") {
    return {
      mapValue: {
        fields: toFirestoreMap(value),
      },
    };
  }
  throw new Error(`Unsupported Firestore value type: ${typeof value}`);
}

function buildDefaultPlans() {
  return [
    {
      id: "lite",
      gymId: defaultGymId,
      name: "Lite",
      price: 1499,
      cycle: "monthly",
      durationMonths: 1,
      description: "Entry-level access for regular gym floor usage.",
      features: ["Gym floor access", "2 classes / week", "Basic support"],
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "standard",
      gymId: defaultGymId,
      name: "Standard",
      price: 2499,
      cycle: "monthly",
      durationMonths: 1,
      description: "Balanced option for most active members.",
      features: ["Unlimited gym access", "5 classes / week", "Priority support"],
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "elite",
      gymId: defaultGymId,
      name: "Elite",
      price: 3999,
      cycle: "monthly",
      durationMonths: 1,
      description: "Premium access with coach support and guest passes.",
      features: ["Unlimited classes", "Guest passes", "Coach support"],
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function buildSchemaSeedCollectionNames() {
  return [
    "memberships",
    "invoices",
    "payments",
    "revenue",
    "trainers",
    "staff",
    "classes",
    "classBookings",
    "slots",
    "inventory",
    "inventoryMovements",
    "assignments",
    "salaryRecords",
  ];
}

function buildSchemaSeeds() {
  const schemaDay = now.slice(0, 10);
  const schemaMonth = now.slice(0, 7);

  return [
    {
      collectionName: "memberships",
      id: schemaSeedId("memberships"),
      data: {
        id: schemaSeedId("memberships"),
        gymId: defaultGymId,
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
      collectionName: "invoices",
      id: schemaSeedId("invoices"),
      data: {
        id: schemaSeedId("invoices"),
        gymId: defaultGymId,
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
      collectionName: "payments",
      id: schemaSeedId("payments"),
      data: {
        id: schemaSeedId("payments"),
        gymId: defaultGymId,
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
      collectionName: "revenue",
      id: schemaSeedId("revenue"),
      data: {
        id: schemaSeedId("revenue"),
        gymId: defaultGymId,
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
      collectionName: "trainers",
      id: schemaSeedId("trainers"),
      data: {
        id: schemaSeedId("trainers"),
        gymId: defaultGymId,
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
      collectionName: "staff",
      id: schemaSeedId("staff"),
      data: {
        id: schemaSeedId("staff"),
        gymId: defaultGymId,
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
      collectionName: "classes",
      id: schemaSeedId("classes"),
      data: {
        id: schemaSeedId("classes"),
        gymId: defaultGymId,
        name: "Schema Class",
        trainerId: schemaSeedId("trainers"),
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
      collectionName: "classBookings",
      id: schemaSeedId("classBookings"),
      data: {
        id: schemaSeedId("classBookings"),
        gymId: defaultGymId,
        classId: schemaSeedId("classes"),
        memberId: "__schema__member",
        status: "cancelled",
        bookedAt: now,
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: "slots",
      id: schemaSeedId("slots"),
      data: {
        id: schemaSeedId("slots"),
        day: "Mon",
        start: "00:00",
        end: "00:00",
        zone: "Studio",
        capacity: 0,
        booked: 0,
        trainerId: schemaSeedId("trainers"),
        isSystemSeed: true,
      },
    },
    {
      collectionName: "inventory",
      id: schemaSeedId("inventory"),
      data: {
        id: schemaSeedId("inventory"),
        gymId: defaultGymId,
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
      collectionName: "inventoryMovements",
      id: schemaSeedId("inventoryMovements"),
      data: {
        id: schemaSeedId("inventoryMovements"),
        gymId: defaultGymId,
        itemId: schemaSeedId("inventory"),
        type: "adjustment",
        quantity: 0,
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
    {
      collectionName: "assignments",
      id: schemaSeedId("assignments"),
      data: {
        id: schemaSeedId("assignments"),
        gymId: defaultGymId,
        memberId: "__schema__member",
        trainerId: schemaSeedId("trainers"),
        assignedAt: now,
        isSystemSeed: true,
      },
    },
    {
      collectionName: "salaryRecords",
      id: schemaSeedId("salaryRecords"),
      data: {
        id: schemaSeedId("salaryRecords"),
        gymId: defaultGymId,
        trainerId: schemaSeedId("trainers"),
        month: schemaMonth,
        amount: 0,
        paidAmount: 0,
        status: "pending",
        isSystemSeed: true,
        createdAt: now,
        updatedAt: now,
      },
    },
  ];
}

function schemaSeedId(collectionName) {
  return `__schema__${collectionName}`;
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function normalizedEmailId(email) {
  return normalizeEmail(email).replace(/[^a-z0-9]/g, "_");
}

function humanizeEmail(email) {
  const local = normalizeEmail(email).split("@")[0] || "user";
  return local.replace(/[._-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function addMonthsIso(months) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString();
}
