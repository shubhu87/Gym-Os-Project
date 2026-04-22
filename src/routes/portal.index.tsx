import { createFileRoute, Link } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { CalendarDays, ScanLine, Sparkles } from "lucide-react";

export const Route = createFileRoute("/portal/")({
  component: PortalHome,
});

function PortalHome() {
  return (
    <>
      <Topbar title="Welcome back, Alina" subtitle="Elite membership · Member since Mar 2024" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-2xl border border-border bg-primary text-primary-foreground p-7 relative overflow-hidden">
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
          <div className="text-[11px] uppercase tracking-[0.22em] text-primary-foreground/70 mb-4">Your plan</div>
          <div className="font-display text-4xl md:text-5xl leading-tight">Elite · Unlimited</div>
          <p className="mt-3 text-primary-foreground/80 max-w-md">
            Includes all classes, guest passes, and priority booking. Renews May 04, 2026.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/portal/classes">
              <Button variant="secondary" size="sm" className="gap-1.5">
                <CalendarDays className="h-4 w-4" /> Book a class
              </Button>
            </Link>
            <Link to="/portal/billing">
              <Button variant="outline" size="sm" className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
                Manage billing
              </Button>
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground mb-3">This month</div>
          <div className="flex items-baseline gap-2">
            <div className="font-display text-5xl">14</div>
            <div className="text-sm text-muted-foreground">visits</div>
          </div>
          <div className="mt-1 text-sm text-success">+3 vs last month</div>

          <div className="mt-6 space-y-3 text-sm">
            <Row icon={<ScanLine className="h-4 w-4" />} label="Last check-in" value="Today · 06:42" />
            <Row icon={<CalendarDays className="h-4 w-4" />} label="Next class" value="Power Hour · Wed 06:30" />
            <Row icon={<Sparkles className="h-4 w-4" />} label="Streak" value="6 weeks" />
          </div>
        </section>

        <section className="lg:col-span-3 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display text-lg">Recommended for you</div>
            <Link to="/portal/classes">
              <Button variant="ghost" size="sm">All classes</Button>
            </Link>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              { name: "Snatch Lab", trainer: "Idris Kane", time: "Wed · 19:00" },
              { name: "Flow & Restore", trainer: "Yuki Sato", time: "Mon · 18:00" },
              { name: "Burnout HIIT", trainer: "Sofia Larsen", time: "Tue · 07:00" },
            ].map((c) => (
              <div key={c.name} className="rounded-xl border border-border p-4 hover:border-accent/40 transition-colors">
                <div className="font-display text-lg">{c.name}</div>
                <div className="text-xs text-muted-foreground mt-1">{c.trainer}</div>
                <div className="text-sm mt-3">{c.time}</div>
                <Button size="sm" variant="outline" className="w-full mt-4">Reserve</Button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-t border-border pt-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <span className="font-medium">{value}</span>
    </div>
  );
}
