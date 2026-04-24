import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  ScanLine,
  Dumbbell,
  Receipt,
  Settings,
  CircleUserRound,
  CalendarDays,
  CreditCard,
  UserCog,
  Clock,
  BarChart3,
  Bell,
  Boxes,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

export const adminNav: { section: string; items: NavItem[] }[] = [
  {
    section: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    section: "People",
    items: [
      { to: "/admin/members", label: "Members", icon: Users },
      { to: "/admin/staff", label: "Staff", icon: UserCog },
      { to: "/admin/classes", label: "Trainers & Classes", icon: Dumbbell },
      { to: "/admin/assignments", label: "Assignments", icon: CircleUserRound },
    ],
  },
  {
    section: "Operations",
    items: [
      { to: "/admin/check-in", label: "Check-in", icon: ScanLine },
      { to: "/admin/slots", label: "Slot management", icon: Clock },
      { to: "/admin/inventory", label: "Inventory", icon: Boxes },
    ],
  },
  {
    section: "Finance",
    items: [
      { to: "/admin/billing", label: "Billing", icon: Receipt },
      { to: "/admin/payments", label: "Payments", icon: CreditCard },
      { to: "/admin/salary", label: "Trainer salary", icon: CreditCard },
    ],
  },
  {
    section: "System",
    items: [{ to: "/admin/notifications", label: "Notifications", icon: Bell }],
  },
];

export const memberNav: NavItem[] = [
  { to: "/portal", label: "Dashboard", icon: CircleUserRound },
  { to: "/portal/check-ins", label: "Check-ins", icon: ScanLine },
  { to: "/portal/classes", label: "Classes", icon: CalendarDays },
  { to: "/portal/billing", label: "Billing", icon: CreditCard },
  { to: "/portal/notifications", label: "Notifications", icon: Bell },
];

export function AppSidebar({ variant }: { variant: "admin" | "member" }) {
  const { location } = useRouterState();
  const path = location.pathname;

  const isActive = (to: string) =>
    to === "/admin" || to === "/portal" ? path === to : path.startsWith(to);

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="px-6 pt-7 pb-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="h-8 w-8 rounded-md bg-primary text-primary-foreground grid place-items-center font-display text-lg leading-none">
            G
          </div>
          <div className="leading-tight">
            <div className="font-display text-lg">GYM OS</div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {variant === "admin" ? "Operations" : "Member"}
            </div>
          </div>
        </Link>
      </div>

      <nav className="px-3 flex-1 space-y-5 overflow-y-auto pb-6">
        {variant === "admin" ? (
          adminNav.map((group) => (
            <div key={group.section}>
              <div className="px-3 mb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                {group.section}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.to} item={item} active={isActive(item.to)} />
                ))}
              </ul>
            </div>
          ))
        ) : (
          <ul className="space-y-0.5">
            {memberNav.map((item) => (
              <NavLink key={item.to} item={item} active={isActive(item.to)} />
            ))}
          </ul>
        )}
      </nav>

      <div className="px-3 pb-5 border-t border-sidebar-border pt-4">
        <Link
          to={variant === "admin" ? "/admin/settings" : "/portal/settings"}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sm hover:bg-sidebar-accent transition-colors"
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        to={item.to}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all",
          active
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground",
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
      </Link>
    </li>
  );
}
