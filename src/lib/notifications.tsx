import * as React from "react";
import { notificationsSeed, type Notification } from "./mock";

type Ctx = {
  items: Notification[];
  unread: (audience: "admin" | "member") => number;
  markAllRead: (audience: "admin" | "member") => void;
  toggleRead: (id: string) => void;
  push: (n: Omit<Notification, "id" | "time" | "read">) => void;
};

const NotificationContext = React.createContext<Ctx | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<Notification[]>(notificationsSeed);

  const unread = React.useCallback(
    (audience: "admin" | "member") => items.filter((i) => i.audience === audience && !i.read).length,
    [items],
  );
  const markAllRead = React.useCallback((audience: "admin" | "member") => {
    setItems((prev) => prev.map((i) => (i.audience === audience ? { ...i, read: true } : i)));
  }, []);
  const toggleRead = React.useCallback((id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, read: !i.read } : i)));
  }, []);
  const push = React.useCallback((n: Omit<Notification, "id" | "time" | "read">) => {
    setItems((prev) => [
      { ...n, id: `N-${Date.now()}`, time: "just now", read: false },
      ...prev,
    ]);
  }, []);

  const value = React.useMemo(() => ({ items, unread, markAllRead, toggleRead, push }), [items, unread, markAllRead, toggleRead, push]);
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = React.useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used inside <NotificationProvider>");
  return ctx;
}
