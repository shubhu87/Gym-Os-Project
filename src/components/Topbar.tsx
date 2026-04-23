import { LogOut, Search } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Topbar({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const initials =
    user?.name
      .split(" ")
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "FM";

  function handleSignOut() {
    const role = user?.role;
    signOut();
    navigate({ to: role === "admin" ? "/login/admin" : "/login/member" });
  }

  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border bg-background/70 backdrop-blur px-4 sm:px-6 lg:px-10 py-4 sm:py-5 sticky top-0 z-20">
      <div>
        <h1 className="font-display text-2xl md:text-[28px] leading-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2 flex-wrap md:flex-nowrap">
        <div className="relative hidden lg:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search…" className="pl-9 w-64 bg-card border-border h-9" />
        </div>
        <ThemeToggle />
        <NotificationBell audience={user?.role === "admin" ? "admin" : "member"} />
        <div className="hidden sm:flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full border border-border bg-card">
          <div className="h-7 w-7 rounded-full bg-accent text-accent-foreground grid place-items-center text-[11px] font-medium">
            {initials}
          </div>
          <div className="leading-tight">
            <div className="text-xs font-medium">{user?.name ?? "Guest"}</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {user?.role ?? "—"}
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={handleSignOut} title="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
        {action ? <div className="basis-full sm:basis-auto">{action}</div> : null}
      </div>
    </header>
  );
}
