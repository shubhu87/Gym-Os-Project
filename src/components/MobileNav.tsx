import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { adminNav, memberNav } from "@/components/AppSidebar";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Menu,
  LayoutDashboard,
  Users,
  ScanLine,
  Receipt,
  CalendarDays,
  Bell,
  Settings,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

type QuickItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }> };

const adminQuick: QuickItem[] = [
  { to: "/admin", label: "Home", icon: LayoutDashboard },
  { to: "/admin/members", label: "Members", icon: Users },
  { to: "/admin/check-in", label: "Check-in", icon: ScanLine },
  { to: "/admin/billing", label: "Billing", icon: Receipt },
];

const memberQuick: QuickItem[] = [
  { to: "/portal", label: "Home", icon: LayoutDashboard },
  { to: "/portal/classes", label: "Classes", icon: CalendarDays },
  { to: "/portal/billing", label: "Billing", icon: Receipt },
  { to: "/portal/notifications", label: "Alerts", icon: Bell },
];

export function MobileNav({ variant }: { variant: "admin" | "member" }) {
  const { location } = useRouterState();
  const { signOut } = useAuth();
  const path = location.pathname;
  const quick = variant === "admin" ? adminQuick : memberQuick;
  const groups = variant === "admin" ? adminNav : [{ section: "Menu", items: memberNav }];
  const settingsPath = variant === "admin" ? "/admin/settings" : "/portal/settings";

  return (
    <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <nav className="grid grid-cols-5 px-1 py-1">
        {quick.map((item) => {
          const active = path === item.to || path.startsWith(`${item.to}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center rounded-md py-2 text-[11px] ${active ? "text-primary bg-primary/10" : "text-muted-foreground"}`}
            >
              <Icon className="h-4 w-4 mb-1" />
              {item.label}
            </Link>
          );
        })}

        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              className="h-auto flex-col gap-1 py-2 rounded-md text-[11px] text-muted-foreground"
            >
              <Menu className="h-4 w-4" />
              Menu
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[88vw] p-0 flex h-full flex-col">
            <SheetHeader className="px-4 py-4 border-b border-border">
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <div className="px-3 py-3 space-y-5 overflow-y-auto min-h-0">
              {groups.map((group) => (
                <div key={group.section}>
                  <div className="px-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
                    {group.section}
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const active = path === item.to || path.startsWith(`${item.to}/`);
                      const Icon = item.icon;
                      return (
                        <SheetClose asChild key={item.to}>
                          <Link
                            to={item.to}
                            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"}`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        </SheetClose>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-border space-y-1">
                <SheetClose asChild>
                  <Link
                    to={settingsPath}
                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-foreground hover:bg-secondary"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </SheetClose>
                <SheetClose asChild>
                  <button
                    type="button"
                    onClick={signOut}
                    className="w-full text-left flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-destructive hover:bg-destructive/10"
                  >
                    <span>Sign out</span>
                  </button>
                </SheetClose>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}
