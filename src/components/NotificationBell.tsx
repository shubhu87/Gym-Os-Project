import * as React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Bell, Receipt, Users, Calendar, Settings as SettingsIcon } from "lucide-react";
import { useNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";

const kindIcon = {
  billing: Receipt,
  member: Users,
  class: Calendar,
  system: SettingsIcon,
};

export function NotificationBell({ audience }: { audience: "admin" | "member" }) {
  const { user } = useAuth();
  const { items, unread, markAllRead, toggleRead } = useNotifications();
  const list = items
    .filter(
      (i) =>
        i.audience === audience &&
        (audience === "admin" || !i.recipientName || i.recipientName === user?.name),
    )
    .slice(0, 6);
  const count = unread(audience, user?.name);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full relative">
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <div className="text-sm font-medium">Notifications</div>
            <div className="text-[11px] text-muted-foreground">{count} unread</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => markAllRead(audience, user?.name)}
          >
            Mark all read
          </Button>
        </div>
        <ul className="max-h-80 overflow-y-auto divide-y divide-border">
          {list.length === 0 && (
            <li className="px-4 py-8 text-center text-xs text-muted-foreground">
              No notifications
            </li>
          )}
          {list.map((n) => {
            const Icon = kindIcon[n.kind];
            return (
              <li key={n.id}>
                <button
                  onClick={() => toggleRead(n.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 flex gap-3 hover:bg-secondary/50 transition-colors",
                    !n.read && "bg-primary/[0.03]",
                  )}
                >
                  <div className="h-8 w-8 rounded-md bg-secondary text-secondary-foreground grid place-items-center shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-tight">{n.title}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                      {n.body}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1">{n.time}</div>
                  </div>
                  {!n.read && (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-border px-2 py-2">
          <Button asChild variant="ghost" size="sm" className="w-full justify-center text-xs">
            <Link to={audience === "admin" ? "/admin/notifications" : "/portal/notifications"}>
              View all
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
