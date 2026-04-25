import type { Role } from "@/lib/auth";
import type { Invoice } from "@/lib/invoicesStore";
import type { Plan } from "@/lib/plansStore";
import type {
  InventoryItem,
  Member,
  Notification,
  Slot,
  StaffMember,
  Trainer,
} from "@/lib/entities";

export type TimestampString = string;

export type AuditFields = {
  createdAt: TimestampString;
  updatedAt: TimestampString;
};

export type AppUserRole = Role | "trainer" | "staff";
export type RecordStatus = "active" | "inactive" | "archived" | "suspended";
export type GymStatus = "draft" | "active" | "paused" | "closed";
export type MembershipStatus = "trial" | "active" | "paused" | "expired" | "cancelled";
export type BillingCycle = "monthly" | "quarterly" | "half_yearly" | "yearly" | "custom";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partial";
export type PaymentMode =
  | "cash"
  | "upi"
  | "card"
  | "net_banking"
  | "wallet"
  | "bank_transfer"
  | "other";
export type StaffRole =
  | "manager"
  | "front_desk"
  | "trainer"
  | "nutritionist"
  | "cleaner"
  | "sales"
  | "owner"
  | "other";
export type InventoryMovementType = "purchase" | "sale" | "adjustment" | "damage" | "transfer";
export type RevenueSource =
  | "membership"
  | "admission_fee"
  | "personal_training"
  | "class_booking"
  | "product_sale"
  | "other";

export type FirestoreUser = AuditFields & {
  uid: string;
  email: string;
  name: string;
  role: AppUserRole;
  gymId?: string;
  gymName?: string;
  phone?: string;
  avatarUrl?: string;
  locale: "en-IN";
  timezone: "Asia/Kolkata";
  status: RecordStatus;
  lastLoginAt?: TimestampString;
};

export type SuperAdminProfile = AuditFields & {
  id: string;
  userId: string;
  email: string;
  name: string;
  status: RecordStatus;
  permissions: string[];
  notes?: string;
};

export type Gym = AuditFields & {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  brandName?: string;
  ownerAdminUid?: string;
  status: GymStatus;
  contactEmail: string;
  contactPhone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: "IN";
  timezone: "Asia/Kolkata";
  currency: "INR";
  taxId?: string;
  openingDate?: string;
};

export type PendingAdmin = AuditFields & {
  uid?: string;
  gymId?: string;
  gymName?: string;
  name: string;
  email: string;
  role: "admin";
  subscriptionActive: boolean;
  subscriptionMonths: number;
  subscriptionAmount: number;
  subscriptionStartedAt?: TimestampString;
  subscriptionEndsAt?: TimestampString;
  onboardedAt?: TimestampString;
  status?: "pending" | "active" | "expired" | "removed";
};

export type MembershipPlan = Plan &
  AuditFields & {
    gymId?: string;
    status: "active" | "inactive" | "archived";
    admissionFee?: number;
    sessionLimit?: number | null;
    freezeLimitDays?: number;
    taxRate?: number;
  };

export type PlatformSubscription = AuditFields & {
  id: string;
  gymId: string;
  adminUid: string;
  planId: string;
  status: "trial" | "active" | "past_due" | "cancelled" | "expired";
  billingCycle: BillingCycle;
  amount: number;
  startsAt: TimestampString;
  endsAt: TimestampString;
  autoRenew: boolean;
};

export type GymMember = Omit<Member, "status" | "plan"> &
  AuditFields & {
    gymId: string;
    userId?: string;
    memberCode: string;
    billingAmount?: number;
    planId?: string;
    membershipId?: string;
    planName?: string;
    status: MembershipStatus;
    joinedAt: string;
    renewsAt?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    notes?: string;
  };

export type Membership = AuditFields & {
  id: string;
  gymId: string;
  memberId: string;
  planId: string;
  status: MembershipStatus;
  startsAt: TimestampString;
  endsAt: TimestampString;
  billingCycle: BillingCycle;
  autoRenew: boolean;
  price: number;
  discountAmount?: number;
  taxAmount?: number;
  finalAmount: number;
  nextBillingAt?: TimestampString;
  freezeStartAt?: TimestampString;
  freezeEndAt?: TimestampString;
  source: "walk_in" | "online" | "admin";
};

export type GymStaff = Omit<StaffMember, "role"> &
  AuditFields & {
    gymId: string;
    userId?: string;
    staffCode: string;
    role: StaffRole;
    status: RecordStatus;
    joinedAt: string;
    salaryType: "monthly" | "hourly" | "per_session";
  };

export type TrainerProfile = Omit<Trainer, "joined"> &
  AuditFields & {
    gymId: string;
    userId?: string;
    staffId?: string;
    joinedAt: string;
    status: RecordStatus;
  };

export type PaymentRecord = AuditFields & {
  id: string;
  gymId: string;
  memberId?: string;
  membershipId?: string;
  invoiceId?: string;
  revenueId?: string;
  amount: number;
  currency: "INR";
  mode: PaymentMode;
  status: PaymentStatus;
  paidAt?: TimestampString;
  transactionRef?: string;
  collectedByUid?: string;
  notes?: string;
};

export type RevenueEntry = AuditFields & {
  id: string;
  gymId: string;
  memberId?: string;
  membershipId?: string;
  paymentId?: string;
  source: RevenueSource;
  sourceRefId?: string;
  grossAmount: number;
  discountAmount: number;
  taxAmount: number;
  netAmount: number;
  recognizedOn: string;
  currency: "INR";
};

export type InventoryRecord = InventoryItem &
  AuditFields & {
    gymId: string;
    sku?: string;
    status: "in_stock" | "low_stock" | "out_of_stock" | "discontinued";
    lastRestockedAt?: TimestampString;
  };

export type InventoryMovement = AuditFields & {
  id: string;
  gymId: string;
  itemId: string;
  type: InventoryMovementType;
  quantity: number;
  unitCost?: number;
  totalCost?: number;
  vendorName?: string;
  referenceId?: string;
  notes?: string;
};

export type ClassRecord = AuditFields & {
  id: string;
  gymId: string;
  name: string;
  trainerId: string;
  slotId?: string;
  capacity: number;
  booked: number;
  status: "scheduled" | "full" | "cancelled" | "completed";
  startsAt: TimestampString;
  endsAt: TimestampString;
};

export type ClassBooking = AuditFields & {
  id: string;
  gymId: string;
  classId: string;
  memberId: string;
  status: "booked" | "attended" | "cancelled" | "waitlisted";
  bookedAt: TimestampString;
};

export type CheckInRecord = AuditFields & {
  id: string;
  gymId: string;
  memberId: string;
  membershipId?: string;
  checkedInAt: TimestampString;
  checkedOutAt?: TimestampString;
  method: "qr" | "card" | "manual" | "biometric";
  status: "in" | "out";
  performedByUid?: string;
};

export type SalaryRecord = AuditFields & {
  id: string;
  gymId: string;
  staffId?: string;
  trainerId?: string;
  month: string;
  amount: number;
  paidAmount: number;
  status: "pending" | "partial" | "paid";
  paidAt?: TimestampString;
};

export type AuditLog = {
  id: string;
  actorUid: string;
  actorRole: AppUserRole;
  gymId?: string;
  action: string;
  entity: string;
  entityId: string;
  changes?: Record<string, unknown>;
  createdAt: TimestampString;
};

export type AppSetting = {
  planId?: string;
  checkedAt?: unknown;
  source?: string;
  defaultGymId?: string;
};

export type FirestoreCollections = {
  users: FirestoreUser;
  superAdmins: SuperAdminProfile;
  gyms: Gym;
  pendingAdmins: PendingAdmin;
  plans: MembershipPlan;
  subscriptions: PlatformSubscription;
  members: GymMember;
  memberships: Membership;
  invoices: Invoice;
  payments: PaymentRecord;
  revenue: RevenueEntry;
  notifications: Notification;
  trainers: TrainerProfile;
  staff: GymStaff;
  classes: ClassRecord;
  classBookings: ClassBooking;
  slots: Slot;
  checkins: CheckInRecord;
  inventory: InventoryRecord;
  inventoryMovements: InventoryMovement;
  assignments: { id: string; gymId: string; memberId: string; trainerId: string; assignedAt: string };
  salaryRecords: SalaryRecord;
  auditLogs: AuditLog;
  appSettings: AppSetting;
};
