import { createFileRoute, Link } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { CalendarDays, MessageSquare, ScanLine, Sparkles, Star, Users } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { StatCard } from "@/components/StatCard";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { checkinsRepo, invoicesRepo, membersRepo, paymentsRepo, trainersRepo } from "@/lib/firebase/repos";
import { getAssignedTrainers, getMemberDashboardStats } from "@/lib/analytics";
import { formatINR, formatISTDate } from "@/lib/india";
import { getMemberInvoices, getPaidAmountForMember } from "@/lib/billing";

export const Route = createFileRoute("/portal/")({
  component: PortalHome,
});

function PortalHome() {
  const [reserved, setReserved] = React.useState<Record<string, true>>({});
  const { user } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "Member";
  const { rows: trainers } = useCollectionData(trainersRepo);
  const { rows: members } = useCollectionData(membersRepo);
  const { rows: checkins } = useCollectionData(checkinsRepo);
  const { rows: invoices } = useCollectionData(invoicesRepo);
  const { rows: payments } = useCollectionData(paymentsRepo);
  const currentMember = React.useMemo(
    () =>
      members.find(
        (item) =>
          item.userId === user?.id || item.email.toLowerCase() === (user?.email ?? "").toLowerCase(),
      ),
    [members, user?.email, user?.id],
  );
  const membershipLabel = currentMember?.planName ?? "Membership";
  const assignedTrainers = React.useMemo(
    () => getAssignedTrainers(user?.email, members, trainers),
    [members, trainers, user?.email],
  );
  const dashboard = React.useMemo(
    () => getMemberDashboardStats(user?.email, checkins, members, invoices),
    [checkins, invoices, members, user?.email],
  );
  const dueInvoice = React.useMemo(
    () => {
      const memberInvoices = getMemberInvoices(invoices, {
        memberId: currentMember?.id,
        userId: currentMember?.userId ?? user?.id,
        memberName: currentMember?.name,
      });
      return [...memberInvoices].sort((a, b) => a.due.localeCompare(b.due)).find((item) => item.status !== "Paid");
    },
    [currentMember?.id, currentMember?.name, currentMember?.userId, invoices, user?.id],
  );
  const lastPaidInvoice = React.useMemo(
    () => {
      const latestPayment = getPaidAmountForMember(payments, {
        memberId: currentMember?.id,
        userId: currentMember?.userId ?? user?.id,
        memberName: currentMember?.name,
      });
      if (!latestPayment?.invoiceId) {
        return getMemberInvoices(invoices, {
          memberId: currentMember?.id,
          userId: currentMember?.userId ?? user?.id,
          memberName: currentMember?.name,
        })
          .filter((item) => item.status === "Paid")
          .sort((a, b) => b.issued.localeCompare(a.issued))[0];
      }
      return invoices.find((item) => item.id === latestPayment.invoiceId);
    },
    [currentMember?.id, currentMember?.name, currentMember?.userId, invoices, payments, user?.id],
  );
  const monthlyAmount = currentMember?.billingAmount ?? dueInvoice?.amount ?? 0;
  const joinedAt = currentMember?.joinedAt ? new Date(currentMember.joinedAt) : new Date();
  const today = React.useMemo(() => new Date(), []);
  const cycleStart = React.useMemo(() => {
    const renewsAt = currentMember?.renewsAt ? new Date(currentMember.renewsAt) : null;
    if (renewsAt && !Number.isNaN(renewsAt.getTime())) {
      const start = new Date(renewsAt);
      start.setMonth(start.getMonth() - 1);
      return start;
    }
    return joinedAt;
  }, [currentMember?.renewsAt, joinedAt]);
  const renewalDate = React.useMemo(() => {
    const renewsAt = currentMember?.renewsAt ? new Date(currentMember.renewsAt) : null;
    if (renewsAt && !Number.isNaN(renewsAt.getTime())) return renewsAt;
    const next = new Date(cycleStart);
    next.setMonth(next.getMonth() + 1);
    return next;
  }, [currentMember?.renewsAt, cycleStart]);
  const monthsLeft = Math.max(
    0,
    Math.ceil((renewalDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30)),
  );
  const amountPaid = lastPaidInvoice?.amount ?? monthlyAmount;
  const monthLabel = today.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  return (
    <>
      <Topbar
        title={`Welcome back, ${firstName}`}
        subtitle={`${membershipLabel} - Member since ${formatISTDate(joinedAt)}`}
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Visits this month"
            value={String(dashboard.visitCount)}
            delta={21.3}
            hint="vs last month"
            accent
          />
          <StatCard label="Avg session" value={dashboard.avgDurationLabel} hint="recent check-ins" />
          <StatCard label="Assigned trainers" value={String(assignedTrainers.length)} hint="current support team" />
          <StatCard
            label="Next payment"
            value={formatINR(dueInvoice?.amount ?? monthlyAmount)}
            hint={dueInvoice ? `due ${formatISTDate(dueInvoice.due)}` : "no pending invoice"}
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
                  before the next billing cycle
                </div>
              </div>
              <div className="rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-4">
                <div className="text-xs uppercase tracking-[0.14em] text-primary-foreground/75">
                  Amount paid
                </div>
                <div className="font-display text-4xl mt-2">{formatINR(amountPaid)}</div>
                <div className="text-sm text-primary-foreground/80 mt-1">
                  current admin-set billing amount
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
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const isToday = day === today.getDate();
                const isRenewal = day === renewalDate.getDate() && today.getMonth() === renewalDate.getMonth();
                const isStart = day === cycleStart.getDate() && today.getMonth() === cycleStart.getMonth();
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
              <Row icon={<ScanLine className="h-4 w-4" />} label="Last check-in" value={dashboard.lastCheckInLabel} />
              <Row icon={<CalendarDays className="h-4 w-4" />} label="Cycle start" value={cycleStart.toLocaleDateString()} />
              <Row icon={<Sparkles className="h-4 w-4" />} label="Renewal date" value={renewalDate.toLocaleDateString()} />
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
              {assignedTrainers.map((trainer) => (
                <div
                  key={trainer.id}
                  className="rounded-xl border border-border p-4 hover:border-accent/40 transition-colors"
                >
                  <div className="font-display text-lg">{trainer.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{trainer.specialty}</div>
                  <div className="text-sm mt-3 flex items-center gap-1.5">
                    <Star className="h-4 w-4 text-warning fill-warning" />
                    {trainer.rating.toFixed(1)} rating
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-4"
                    disabled={!!reserved[trainer.id]}
                    onClick={() => {
                      setReserved((prev) => ({ ...prev, [trainer.id]: true }));
                      toast.success("Trainer request sent", {
                        description: `You requested ${trainer.name}`,
                      });
                    }}
                  >
                    {reserved[trainer.id] ? "Requested" : <>
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Request session
                    </>}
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
