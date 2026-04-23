import { createFileRoute, Link } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { CalendarDays, MessageSquare, ScanLine, Sparkles, Star, Users } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { StatCard } from "@/components/StatCard";
import { planDurationLabel, usePlans } from "@/lib/plansStore";
import { trainers } from "@/lib/mock";

export const Route = createFileRoute("/portal/")({
  component: PortalHome,
});

function PortalHome() {
  const [reserved, setReserved] = React.useState<Record<string, true>>({});
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "Member";
  const { plans, getMemberPlanId, getPlanById } = usePlans();
  const currentPlan = getPlanById(getMemberPlanId(user?.id)) ?? plans[0];
  const monthlyEquivalent = Math.max(1, Math.round(currentPlan.price / currentPlan.durationMonths));
  const monthsLeft = Math.max(1, currentPlan.durationMonths);
  const amountPaid = currentPlan.price;
  const today = React.useMemo(() => new Date(), []);
  const cycleStart = React.useMemo(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  }, []);
  const renewalDate = React.useMemo(() => {
    const d = new Date(cycleStart);
    d.setMonth(d.getMonth() + currentPlan.durationMonths);
    return d;
  }, [cycleStart, currentPlan.durationMonths]);
  const monthLabel = today.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  return (
    <>
      <Topbar
        title={`Welcome back, ${firstName}`}
        subtitle={`${currentPlan.name} membership · Member since Mar 2024`}
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Visits this month" value="14" delta={21.3} hint="vs last month" accent />
          <StatCard label="Active streak" value="6 weeks" hint="consistency score" />
          <StatCard label="Classes booked" value="4" hint="this week" />
          <StatCard
            label="Next payment"
            value={`$${currentPlan.price}`}
            hint={`due May 04 · ${planDurationLabel(currentPlan)}`}
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 rounded-2xl border border-border bg-primary text-primary-foreground p-7 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
            <div className="text-[11px] uppercase tracking-[0.22em] text-primary-foreground/70 mb-4">
              Membership summary
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.14em] text-primary-foreground/75">
                  Months left
                </div>
                <div className="font-display text-4xl mt-2">{monthsLeft}</div>
                <div className="text-sm text-primary-foreground/80 mt-1">
                  in your {planDurationLabel(currentPlan)} cycle
                </div>
              </div>
              <div className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.14em] text-primary-foreground/75">
                  Amount paid
                </div>
                <div className="font-display text-4xl mt-2">${amountPaid}</div>
                <div className="text-sm text-primary-foreground/80 mt-1">
                  ~${monthlyEquivalent}/month equivalent
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to="/portal/settings">
                <Button variant="secondary" size="sm" className="gap-1.5">
                  <Users className="h-4 w-4" /> Find trainer
                </Button>
              </Link>
              <Link to="/portal/billing">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                >
                  Manage billing
                </Button>
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground mb-3">
              Membership calendar
            </div>
            <div className="font-display text-lg">{monthLabel}</div>
            <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-xs">
              {Array.from({ length: daysInMonth }, (_, idx) => {
                const day = idx + 1;
                const isToday = day === today.getDate();
                const isRenewal = day === renewalDate.getDate() && today.getMonth() === renewalDate.getMonth();
                const isStart = day === cycleStart.getDate();
                return (
                  <div
                    key={day}
                    className={`rounded-md py-1.5 ${
                      isRenewal
                        ? "bg-warning/20 text-warning-foreground"
                        : isToday
                          ? "bg-primary/15 text-primary"
                          : isStart
                            ? "bg-success/15 text-success"
                            : "bg-secondary/40 text-muted-foreground"
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <Row
                icon={<ScanLine className="h-4 w-4" />}
                label="Last check-in"
                value="Today · 06:42"
              />
              <Row
                icon={<CalendarDays className="h-4 w-4" />}
                label="Cycle start"
                value={cycleStart.toLocaleDateString()}
              />
              <Row
                icon={<Sparkles className="h-4 w-4" />}
                label="Renewal date"
                value={renewalDate.toLocaleDateString()}
              />
            </div>
          </section>

          <section className="lg:col-span-3 rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="font-display text-lg">Your trainers</div>
              <Link to="/portal/settings">
                <Button variant="ghost" size="sm">
                  View profile
                </Button>
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {trainers.slice(0, 3).map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-border p-4 hover:border-accent/40 transition-colors"
                >
                  <div className="font-display text-lg">{t.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t.specialty}</div>
                  <div className="text-sm mt-3 flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-warning fill-warning" />
                    {t.rating.toFixed(1)} rating
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-4"
                    disabled={!!reserved[t.id]}
                    onClick={() => {
                      setReserved((prev) => ({ ...prev, [t.id]: true }));
                      toast.success("Trainer request sent", {
                        description: `You requested ${t.name}`,
                      });
                    }}
                  >
                    {reserved[t.id] ? (
                      "Requested"
                    ) : (
                      <>
                        <MessageSquare className="h-4 w-4 mr-1" />
                        Request session
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </section>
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
