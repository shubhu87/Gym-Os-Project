import * as React from "react";
import { invoices as seed } from "@/lib/mock";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { collections } from "@/lib/firebase/collections";
import { useFirebaseBackend } from "@/lib/firebase/config";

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

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    const unsub = onSnapshot(collection(db, collections.invoices), (snap) => {
      const next = snap.docs.map((d) => d.data() as Invoice);
      if (next.length) setInvoices(next);
    });
    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    const unsub = onSnapshot(collection(db, collections.invoices), async (snap) => {
      if (!snap.empty) return;
      await Promise.all(seed.map((item) => setDoc(doc(db, collections.invoices, item.id), item)));
    });
    return () => unsub();
  }, []);

  const setStatus = React.useCallback((id: string, status: InvoiceStatus) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      if (db) void setDoc(doc(db, collections.invoices, id), { status }, { merge: true });
    }
  }, []);

  return (
    <InvoicesContext.Provider value={{ invoices, setStatus }}>{children}</InvoicesContext.Provider>
  );
}

export function useInvoices() {
  const ctx = React.useContext(InvoicesContext);
  if (!ctx) throw new Error("useInvoices must be used within InvoicesProvider");
  return ctx;
}
