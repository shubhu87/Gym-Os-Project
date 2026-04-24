import * as React from "react";
import type { Notification } from "./entities";
import { notificationsRepo } from "@/lib/firebase/repos";

type Ctx = {
  items: Notification[];
  unread: (audience: "admin" | "member", viewerName?: string) => number;
  markAllRead: (audience: "admin" | "member", viewerName?: string) => void;
  toggleRead: (id: string) => void;
  push: (n: Omit<Notification, "id" | "time" | "read">) => void;
};

const NotificationContext = React.createContext<Ctx | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<Notification[]>([]);

  React.useEffect(() => {
    let active = true;
    void notificationsRepo.list().then((next) => {
      if (active) setItems(next);
    });
    const unsub = notificationsRepo.subscribe((next) => {
      if (active) setItems(next);
    });
    return () => {
      active = false;
      unsub();
    };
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
        void notificationsRepo.upsert({ ...i, read: true });
        return { ...i, read: true };
      }),
    );
  }, []);
  const toggleRead = React.useCallback((id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, read: !i.read };
        void notificationsRepo.upsert(next);
        return next;
      }),
    );
  }, []);
  const push = React.useCallback((n: Omit<Notification, "id" | "time" | "read">) => {
    const next = { ...n, id: `N-${Date.now()}`, time: "just now", read: false } satisfies Notification;
    setItems((prev) => [next, ...prev]);
    void notificationsRepo.upsert(next);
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
