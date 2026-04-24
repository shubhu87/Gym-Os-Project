import type { ClassRecord, CheckInRecord, GymMember, TrainerProfile } from "@/lib/models/firestore";
import type { Invoice, PaymentRecordLite } from "@/lib/invoicesStore";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function labelForDate(date: Date) {
  return `${MONTHS[date.getMonth()]} ${String(date.getDate()).padStart(2, "0")}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function parseDate(value?: string) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getRevenueSeries(invoices: Invoice[], days = 16) {
  const now = new Date();
  const start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      key: date.toISOString().slice(0, 10),
      d: labelForDate(date),
      v: 0,
    };
  });
  const lookup = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  invoices.forEach((invoice) => {
    const issued = parseDate(invoice.issued);
    if (!issued) return;
    const key = issued.toISOString().slice(0, 10);
    const bucket = lookup.get(key);
    if (!bucket) return;
    if (invoice.status === "Paid") {
      bucket.v += invoice.amount;
    }
  });

  return buckets.map(({ d, v }) => ({ d, v }));
}

export function getPaymentRevenueSeries(payments: PaymentRecordLite[], days = 16) {
  const now = new Date();
  const start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      key: date.toISOString().slice(0, 10),
      d: labelForDate(date),
      v: 0,
    };
  });
  const lookup = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  payments.forEach((payment) => {
    if (payment.status !== "paid") return;
    const paidAt = parseDate(payment.paidAt);
    if (!paidAt) return;
    const bucket = lookup.get(paidAt.toISOString().slice(0, 10));
    if (bucket) bucket.v += payment.amount;
  });

  return buckets.map(({ d, v }) => ({ d, v }));
}

export function getCheckInsByHour(checkins: CheckInRecord[]) {
  const now = new Date();
  const today = startOfDay(now);
  const buckets = Array.from({ length: 17 }, (_, index) => {
    const hour = index + 5;
    const normalized = hour === 12 ? 12 : hour % 12;
    const suffix = hour < 12 ? "a" : "p";
    return { h: `${normalized}${suffix}`, hour, v: 0 };
  });
  const lookup = new Map(buckets.map((bucket) => [bucket.hour, bucket]));

  checkins.forEach((checkin) => {
    const at = parseDate(checkin.checkedInAt);
    if (!at || !sameDay(at, today)) return;
    const bucket = lookup.get(at.getHours());
    if (bucket) bucket.v += 1;
  });

  return buckets.map(({ h, v }) => ({ h, v }));
}

export function getRecentCheckIns(checkins: CheckInRecord[], members: GymMember[]) {
  const memberById = new Map(members.map((member) => [member.id, member]));
  return [...checkins]
    .sort((a, b) => (b.checkedInAt || "").localeCompare(a.checkedInAt || ""))
    .slice(0, 6)
    .map((checkin) => {
      const member = memberById.get(checkin.memberId);
      const at = parseDate(checkin.checkedInAt);
      return {
        id: checkin.id,
        member: member?.name ?? checkin.memberId,
        method: checkin.method.toUpperCase(),
        status: checkin.status === "in" ? "In" : "Out",
        time: at
          ? at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          : "--:--",
      };
    });
}

export function getPlanMix(members: GymMember[]) {
  const counts = new Map<string, number>();
  members.forEach((member) => {
    const name = member.planName ?? "Unassigned";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  });
  return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
}

export function getRetentionSeries(members: GymMember[]) {
  const now = new Date();
  return Array.from({ length: 12 }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (11 - offset), 1);
    const monthLabel = MONTHS[date.getMonth()];
    const total = members.filter((member) => {
      const joined = parseDate(member.joinedAt);
      return joined && joined <= date;
    }).length;
    const active = members.filter((member) => {
      const joined = parseDate(member.joinedAt);
      if (!joined || joined > date) return false;
      return member.status === "active";
    }).length;
    const v = total === 0 ? 0 : Math.round((active / total) * 100);
    return { m: monthLabel, v };
  });
}

export function getAssignedTrainers(
  currentUserEmail: string | undefined,
  members: GymMember[],
  trainers: TrainerProfile[],
) {
  const member = members.find((item) => item.email.toLowerCase() === (currentUserEmail ?? "").toLowerCase());
  if (!member?.trainerId) return trainers.slice(0, 3);
  const assigned = trainers.filter((trainer) => trainer.id === member.trainerId);
  return assigned.length ? assigned : trainers.slice(0, 3);
}

export function getMemberDashboardStats(
  currentUserEmail: string | undefined,
  checkins: CheckInRecord[],
  members: GymMember[],
  invoices: Invoice[],
) {
  const member = members.find((item) => item.email.toLowerCase() === (currentUserEmail ?? "").toLowerCase());
  const memberCheckins = checkins.filter((item) => item.memberId === member?.id);
  const now = new Date();
  const thisMonth = memberCheckins.filter((item) => {
    const at = parseDate(item.checkedInAt);
    return at && at.getMonth() === now.getMonth() && at.getFullYear() === now.getFullYear();
  });
  const durations = memberCheckins
    .map((item) => {
      const start = parseDate(item.checkedInAt);
      const end = parseDate(item.checkedOutAt);
      if (!start || !end) return null;
      return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
    })
    .filter((value): value is number => value !== null);
  const avgDurationMins = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;
  const invoice = invoices.find((item) => item.member === member?.name) ?? null;

  return {
    visitCount: thisMonth.length,
    avgDurationLabel: avgDurationMins ? `${Math.floor(avgDurationMins / 60)}h ${avgDurationMins % 60}m` : "0h 00m",
    nextPaymentAmount: invoice?.amount ?? member?.billingAmount ?? 0,
    lastCheckInLabel:
      memberCheckins[0]?.checkedInAt
        ? new Date(memberCheckins[0].checkedInAt).toLocaleString()
        : "No visits yet",
  };
}

export function getClassFillRate(classes: ClassRecord[]) {
  const capacity = classes.reduce((sum, item) => sum + item.capacity, 0);
  if (capacity === 0) return 0;
  const booked = classes.reduce((sum, item) => sum + item.booked, 0);
  return Math.round((booked / capacity) * 100);
}
