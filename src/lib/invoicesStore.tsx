import * as React from "react";
import { invoices as seed } from "@/lib/mock";

export type InvoiceStatus = "Paid" | "Pending" | "Overdue";
export type Invoice = {
  id: string;
  member: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
};

type Ctx = {
  invoices: Invoice[];
  setStatus: (id: string, status: InvoiceStatus) => void;
};

const InvoicesContext = React.createContext<Ctx | null>(null);

export function InvoicesProvider({ children }: { children: React.ReactNode }) {
  const [invoices, setInvoices] = React.useState<Invoice[]>(() =>
    seed.map((i) => ({ ...i, status: i.status as InvoiceStatus })),
  );

  const setStatus = React.useCallback((id: string, status: InvoiceStatus) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
  }, []);

  return (
    <InvoicesContext.Provider value={{ invoices, setStatus }}>
      {children}
    </InvoicesContext.Provider>
  );
}

export function useInvoices() {
  const ctx = React.useContext(InvoicesContext);
  if (!ctx) throw new Error("useInvoices must be used within InvoicesProvider");
  return ctx;
}
