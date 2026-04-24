import * as React from "react";
import type { GymMember } from "@/lib/models/firestore";
import { buildMemberInvoice, createPaymentFromInvoice } from "@/lib/billing";
import { invoicesRepo, paymentsRepo, revenueRepo } from "@/lib/firebase/repos";

export type InvoiceStatus = "Paid" | "Pending" | "Overdue";
export type PaymentModeLite =
  | "cash"
  | "upi"
  | "card"
  | "net_banking"
  | "wallet"
  | "bank_transfer"
  | "other";
export type PaymentStatusLite = "pending" | "paid" | "failed" | "refunded" | "partial";

export type Invoice = {
  id: string;
  gymId?: string;
  member: string;
  memberId?: string;
  userId?: string;
  planId?: string;
  planName?: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
  paidAt?: string;
  paymentId?: string;
  revenueId?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type PaymentRecordLite = {
  id: string;
  gymId: string;
  memberId?: string;
  userId?: string;
  invoiceId?: string;
  amount: number;
  currency: "INR";
  mode: PaymentModeLite;
  status: PaymentStatusLite;
  paidAt?: string;
  transactionRef?: string;
  member?: string;
  planId?: string;
  planName?: string;
  createdAt: string;
  updatedAt: string;
};

export type RevenueEntryLite = {
  id: string;
  gymId: string;
  memberId?: string;
  userId?: string;
  invoiceId?: string;
  paymentId?: string;
  source: "membership" | "other";
  grossAmount: number;
  discountAmount: number;
  taxAmount: number;
  netAmount: number;
  recognizedOn: string;
  currency: "INR";
  member?: string;
  planId?: string;
  planName?: string;
  createdAt: string;
  updatedAt: string;
};

type RecordPaymentInput = {
  invoiceId: string;
  mode?: PaymentModeLite;
  paidAt?: string;
  transactionRef?: string;
};

type Ctx = {
  invoices: Invoice[];
  payments: PaymentRecordLite[];
  revenue: RevenueEntryLite[];
  setStatus: (id: string, status: InvoiceStatus) => Promise<void>;
  upsertInvoice: (invoice: Invoice) => Promise<void>;
  syncMemberInvoice: (member: GymMember) => Promise<void>;
  removeMemberBillingRecords: (input: { memberId?: string; userId?: string }) => Promise<void>;
  recordPayment: (input: RecordPaymentInput) => Promise<void>;
};

const InvoicesContext = React.createContext<Ctx | null>(null);

function byNewest<T extends { updatedAt?: string; createdAt?: string }>(rows: T[]) {
  return [...rows].sort((a, b) =>
    (b.updatedAt ?? b.createdAt ?? "").localeCompare(a.updatedAt ?? a.createdAt ?? ""),
  );
}

export function InvoicesProvider({ children }: { children: React.ReactNode }) {
  const [invoices, setInvoices] = React.useState<Invoice[]>([]);
  const [payments, setPayments] = React.useState<PaymentRecordLite[]>([]);
  const [revenue, setRevenue] = React.useState<RevenueEntryLite[]>([]);

  React.useEffect(() => {
    let active = true;
    void invoicesRepo.list().then((next) => {
      if (active) setInvoices(byNewest(next));
    });
    const unsub = invoicesRepo.subscribe((next) => {
      if (active) setInvoices(byNewest(next));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    void paymentsRepo.list().then((next) => {
      if (active) setPayments(byNewest(next));
    });
    const unsub = paymentsRepo.subscribe((next) => {
      if (active) setPayments(byNewest(next));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    void revenueRepo.list().then((next) => {
      if (active) setRevenue(byNewest(next));
    });
    const unsub = revenueRepo.subscribe((next) => {
      if (active) setRevenue(byNewest(next));
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const upsertInvoice = React.useCallback(async (invoice: Invoice) => {
    const now = new Date().toISOString();
    const next = {
      ...invoice,
      createdAt: invoice.createdAt ?? now,
      updatedAt: now,
    };
    setInvoices((prev) => {
      const exists = prev.some((item) => item.id === next.id);
      const merged = exists ? prev.map((item) => (item.id === next.id ? next : item)) : [next, ...prev];
      return byNewest(merged);
    });
    await invoicesRepo.upsert(next);
  }, []);

  const removePaymentArtifacts = React.useCallback(async (invoice: Invoice) => {
    if (invoice.paymentId) {
      await paymentsRepo.remove(invoice.paymentId);
      setPayments((prev) => prev.filter((item) => item.id !== invoice.paymentId));
    }
    if (invoice.revenueId) {
      await revenueRepo.remove(invoice.revenueId);
      setRevenue((prev) => prev.filter((item) => item.id !== invoice.revenueId));
    }
  }, []);

  const recordPayment = React.useCallback(
    async ({ invoiceId, mode = "upi", paidAt, transactionRef }: RecordPaymentInput) => {
      const existing = invoices.find((item) => item.id === invoiceId);
      if (!existing) return;

      const payment = createPaymentFromInvoice(existing, { mode, paidAt, transactionRef });
      const revenueEntry: RevenueEntryLite = {
        id: existing.revenueId ?? `REV-${Date.now()}`,
        gymId: existing.gymId ?? payment.gymId,
        memberId: existing.memberId,
        userId: existing.userId,
        invoiceId: existing.id,
        paymentId: payment.id,
        source: "membership",
        grossAmount: existing.amount,
        discountAmount: 0,
        taxAmount: 0,
        netAmount: existing.amount,
        recognizedOn: payment.paidAt ?? new Date().toISOString(),
        currency: "INR",
        member: existing.member,
        planId: existing.planId,
        planName: existing.planName,
        createdAt: existing.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const nextInvoice: Invoice = {
        ...existing,
        status: "Paid",
        paidAt: payment.paidAt,
        paymentId: payment.id,
        revenueId: revenueEntry.id,
        updatedAt: new Date().toISOString(),
      };

      setPayments((prev) => byNewest([payment, ...prev.filter((item) => item.id !== payment.id)]));
      setRevenue((prev) => byNewest([revenueEntry, ...prev.filter((item) => item.id !== revenueEntry.id)]));
      setInvoices((prev) => byNewest(prev.map((item) => (item.id === invoiceId ? nextInvoice : item))));

      await Promise.all([
        paymentsRepo.upsert(payment),
        revenueRepo.upsert(revenueEntry),
        invoicesRepo.upsert(nextInvoice),
      ]);
    },
    [invoices],
  );

  React.useEffect(() => {
    const legacyPaidInvoices = invoices.filter(
      (invoice) => invoice.status === "Paid" && !payments.some((payment) => payment.invoiceId === invoice.id),
    );
    if (!legacyPaidInvoices.length) return;

    void Promise.all(
      legacyPaidInvoices.map((invoice) =>
        recordPayment({
          invoiceId: invoice.id,
          mode: "upi",
          paidAt: invoice.paidAt ?? invoice.updatedAt ?? `${invoice.issued}T09:00:00.000Z`,
        }),
      ),
    );
  }, [invoices, payments, recordPayment]);

  const setStatus = React.useCallback(
    async (id: string, status: InvoiceStatus) => {
      const existing = invoices.find((item) => item.id === id);
      if (!existing) return;

      if (status === "Paid") {
        await recordPayment({ invoiceId: id, mode: "upi" });
        return;
      }

      await removePaymentArtifacts(existing);
      const next: Invoice = {
        ...existing,
        status,
        paidAt: undefined,
        paymentId: undefined,
        revenueId: undefined,
        updatedAt: new Date().toISOString(),
      };
      setInvoices((prev) => byNewest(prev.map((item) => (item.id === id ? next : item))));
      await invoicesRepo.upsert(next);
    },
    [invoices, recordPayment, removePaymentArtifacts],
  );

  const syncMemberInvoice = React.useCallback(
    async (member: GymMember) => {
      const next = buildMemberInvoice(member, invoices);
      await upsertInvoice(next);
    },
    [invoices, upsertInvoice],
  );

  const removeMemberBillingRecords = React.useCallback(
    async (input: { memberId?: string; userId?: string }) => {
      const relatedInvoices = invoices.filter(
        (invoice) =>
          (!!input.memberId && invoice.memberId === input.memberId) ||
          (!!input.userId && invoice.userId === input.userId),
      );
      const relatedPayments = payments.filter(
        (payment) =>
          (!!input.memberId && payment.memberId === input.memberId) ||
          (!!input.userId && payment.userId === input.userId),
      );
      const relatedRevenue = revenue.filter(
        (entry) =>
          (!!input.memberId && entry.memberId === input.memberId) ||
          (!!input.userId && entry.userId === input.userId),
      );

      await Promise.all([
        ...relatedInvoices.map((invoice) => invoicesRepo.remove(invoice.id)),
        ...relatedPayments.map((payment) => paymentsRepo.remove(payment.id)),
        ...relatedRevenue.map((entry) => revenueRepo.remove(entry.id)),
      ]);

      setInvoices((prev) => prev.filter((invoice) => !relatedInvoices.some((item) => item.id === invoice.id)));
      setPayments((prev) => prev.filter((payment) => !relatedPayments.some((item) => item.id === payment.id)));
      setRevenue((prev) => prev.filter((entry) => !relatedRevenue.some((item) => item.id === entry.id)));
    },
    [invoices, payments, revenue],
  );

  const value = React.useMemo(
    () => ({
      invoices,
      payments,
      revenue,
      setStatus,
      upsertInvoice,
      syncMemberInvoice,
      removeMemberBillingRecords,
      recordPayment,
    }),
    [invoices, payments, revenue, setStatus, upsertInvoice, syncMemberInvoice, removeMemberBillingRecords, recordPayment],
  );

  return <InvoicesContext.Provider value={value}>{children}</InvoicesContext.Provider>;
}

export function useInvoices() {
  const ctx = React.useContext(InvoicesContext);
  if (!ctx) throw new Error("useInvoices must be used within InvoicesProvider");
  return ctx;
}
