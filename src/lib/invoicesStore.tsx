import * as React from "react";
import { invoicesRepo } from "@/lib/firebase/repos";

export type InvoiceStatus = "Paid" | "Pending" | "Overdue";
export type Invoice = {
  id: string;
  member: string;
  memberId?: string;
  userId?: string;
  planId?: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
};

type Ctx = {
  invoices: Invoice[];
  setStatus: (id: string, status: InvoiceStatus) => void;
  upsertInvoice: (invoice: Invoice) => void;
};

const InvoicesContext = React.createContext<Ctx | null>(null);

export function InvoicesProvider({ children }: { children: React.ReactNode }) {
  const [invoices, setInvoices] = React.useState<Invoice[]>([]);

  React.useEffect(() => {
    let active = true;
    void invoicesRepo.list().then((next) => {
      if (active) setInvoices(next);
    });
    const unsub = invoicesRepo.subscribe((next) => {
      if (active) setInvoices(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const setStatus = React.useCallback((id: string, status: InvoiceStatus) => {
    setInvoices((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, status };
        void invoicesRepo.upsert(next);
        return next;
      }),
    );
  }, []);

  const upsertInvoice = React.useCallback((invoice: Invoice) => {
    setInvoices((prev) => {
      const exists = prev.some((item) => item.id === invoice.id);
      const next = exists
        ? prev.map((item) => (item.id === invoice.id ? invoice : item))
        : [invoice, ...prev];
      return next;
    });
    void invoicesRepo.upsert(invoice);
  }, []);

  return (
    <InvoicesContext.Provider value={{ invoices, setStatus, upsertInvoice }}>
      {children}
    </InvoicesContext.Provider>
  );
}

export function useInvoices() {
  const ctx = React.useContext(InvoicesContext);
  if (!ctx) throw new Error("useInvoices must be used within InvoicesProvider");
  return ctx;
}
