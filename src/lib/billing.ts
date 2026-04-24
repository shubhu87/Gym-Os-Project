import type { GymMember } from "@/lib/models/firestore";
import type { Invoice, PaymentRecordLite } from "@/lib/invoicesStore";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addMonthsISO(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + Math.max(1, months));
  return d.toISOString().slice(0, 10);
}

export function buildMemberInvoice(member: GymMember, existingInvoices: Invoice[]) {
  const openInvoice = getMemberInvoices(existingInvoices, {
    memberId: member.id,
    userId: member.userId,
    memberName: member.name,
  })
    .filter((invoice) => invoice.status !== "Paid")
    .sort((a, b) => b.issued.localeCompare(a.issued))[0];

  const issued = todayISO();
  const due = member.renewsAt ?? addMonthsISO(1);

  return {
    id: openInvoice?.id ?? `INV-${Date.now()}`,
    gymId: member.gymId,
    member: member.name,
    memberId: member.id,
    userId: member.userId,
    planId: member.planId,
    planName: member.planName,
    amount: member.billingAmount ?? 0,
    issued: openInvoice?.issued ?? issued,
    due,
    status: openInvoice?.status ?? "Pending",
    createdAt: openInvoice?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } satisfies Invoice;
}

export function getMemberInvoices(invoices: Invoice[], input: { memberId?: string; userId?: string; memberName?: string }) {
  return invoices.filter(
    (invoice) =>
      (!!input.memberId && invoice.memberId === input.memberId) ||
      (!!input.userId && invoice.userId === input.userId) ||
      (!!input.memberName && invoice.member === input.memberName),
  );
}

export function createPaymentFromInvoice(
  invoice: Invoice,
  input: { mode?: PaymentRecordLite["mode"]; paidAt?: string; transactionRef?: string } = {},
) {
  const paidAt = input.paidAt ?? new Date().toISOString();
  return {
    id: invoice.paymentId ?? `PAY-${Date.now()}`,
    gymId: invoice.gymId ?? "gym_missing",
    memberId: invoice.memberId,
    userId: invoice.userId,
    invoiceId: invoice.id,
    amount: invoice.amount,
    currency: "INR",
    mode: input.mode ?? "upi",
    status: "paid",
    paidAt,
    transactionRef: input.transactionRef ?? `TXN-${Date.now()}`,
    member: invoice.member,
    planId: invoice.planId,
    planName: invoice.planName,
    createdAt: invoice.createdAt ?? paidAt,
    updatedAt: paidAt,
  } satisfies PaymentRecordLite;
}

export function getRevenueMtd(payments: PaymentRecordLite[], referenceDate = new Date()) {
  const monthKey = referenceDate.toISOString().slice(0, 7);
  return payments
    .filter((payment) => payment.status === "paid" && payment.paidAt?.slice(0, 7) === monthKey)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function getPaidAmountForMember(
  payments: PaymentRecordLite[],
  input: { memberId?: string; userId?: string; memberName?: string },
) {
  return payments
    .filter(
      (payment) =>
        payment.status === "paid" &&
        ((!!input.memberId && payment.memberId === input.memberId) ||
          (!!input.userId && payment.userId === input.userId) ||
          (!!input.memberName && payment.member === input.memberName)),
    )
    .sort((a, b) => (b.paidAt ?? "").localeCompare(a.paidAt ?? ""))[0];
}
