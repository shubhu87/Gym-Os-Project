import * as React from "react";
import { notificationsSeed, type Notification } from "./mock";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { collections } from "@/lib/firebase/collections";
import { useFirebaseBackend } from "@/lib/firebase/config";

type Ctx = {
  items: Notification[];
  unread: (audience: "admin" | "member", viewerName?: string) => number;
  markAllRead: (audience: "admin" | "member", viewerName?: string) => void;
  toggleRead: (id: string) => void;
  push: (n: Omit<Notification, "id" | "time" | "read">) => void;
};

const NotificationContext = React.createContext<Ctx | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<Notification[]>(notificationsSeed);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    const unsub = onSnapshot(collection(db, collections.notifications), (snap) => {
      const next = snap.docs.map((d) => d.data() as Notification);
      if (next.length) setItems(next);
    });
    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (!useFirebaseBackend) return;
    const db = getFirebaseDb();
    if (!db) return;
    const unsub = onSnapshot(collection(db, collections.notifications), async (snap) => {
      if (!snap.empty) return;
      await Promise.all(
        notificationsSeed.map((item) => setDoc(doc(db, collections.notifications, item.id), item)),
      );
    });
    return () => unsub();
  }, []);

  const visibleFor = React.useCallback(
    (audience: "admin" | "member", viewerName?: string) =>
      items.filter((i) => {
        if (i.audience !== audience) return false;
        if (audience === "admin") return true;
        return !i.recipientName || i.recipientName === viewerName;
      }),
    [items],
  );

  const unread = React.useCallback(
    (audience: "admin" | "member", viewerName?: string) =>
      visibleFor(audience, viewerName).filter((i) => !i.read).length,
    [visibleFor],
  );
  const markAllRead = React.useCallback((audience: "admin" | "member", viewerName?: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.audience !== audience) return i;
        if (audience === "member" && i.recipientName && i.recipientName !== viewerName) return i;
        if (useFirebaseBackend) {
          const db = getFirebaseDb();
          if (db) void setDoc(doc(db, collections.notifications, i.id), { read: true }, { merge: true });
        }
        return { ...i, read: true };
      }),
    );
  }, []);
  const toggleRead = React.useCallback((id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: !i.read } : i)));
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      const current = items.find((i) => i.id === id);
      if (db && current) void setDoc(doc(db, collections.notifications, id), { read: !current.read }, { merge: true });
    }
  }, [items]);
  const push = React.useCallback((n: Omit<Notification, "id" | "time" | "read">) => {
    const next = { ...n, id: `N-${Date.now()}`, time: "just now", read: false } satisfies Notification;
    setItems((prev) => [next, ...prev]);
    if (useFirebaseBackend) {
      const db = getFirebaseDb();
      if (db) void setDoc(doc(db, collections.notifications, next.id), next);
    }
  }, []);

  const value = React.useMemo(
    () => ({ items, unread, markAllRead, toggleRead, push }),
    [items, unread, markAllRead, toggleRead, push],
  );
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = React.useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used inside <NotificationProvider>");
  return ctx;
}
