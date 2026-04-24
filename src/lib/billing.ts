import type { GymMember } from "@/lib/models/firestore";
import type { Invoice } from "@/lib/invoicesStore";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addMonthsISO(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + Math.max(1, months));
  return d.toISOString().slice(0, 10);
}

export function buildMemberInvoice(member: GymMember, existingInvoices: Invoice[]) {
  const openInvoice =
    existingInvoices.find(
      (invoice) =>
        (invoice.memberId && invoice.memberId === member.id) ||
        (invoice.userId && member.userId && invoice.userId === member.userId),
    ) ??
    existingInvoices.find(
      (invoice) => invoice.member === member.name && invoice.status !== "Paid",
    );

  const issued = todayISO();
  const due = member.renewsAt ?? addMonthsISO(1);

  return {
    id: openInvoice?.id ?? `INV-${Date.now()}`,
    member: member.name,
    memberId: member.id,
    userId: member.userId,
    planId: member.planId,
    amount: member.billingAmount ?? 0,
    issued: openInvoice?.issued ?? issued,
    due,
    status: openInvoice?.status === "Paid" ? "Pending" : openInvoice?.status ?? "Pending",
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
