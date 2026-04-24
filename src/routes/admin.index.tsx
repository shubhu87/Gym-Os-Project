import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Plus, ArrowUpRight } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import { useAuth } from "@/lib/auth";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { checkinsRepo, classesRepo, invoicesRepo, membersRepo } from "@/lib/firebase/repos";
import { getCheckInsByHour, getClassFillRate, getRecentCheckIns, getRevenueSeries } from "@/lib/analytics";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { rows: members } = useCollectionData(membersRepo);
  const { rows: checkins } = useCollectionData(checkinsRepo);
  const { rows: invoices } = useCollectionData(invoicesRepo);
  const { rows: classes } = useCollectionData(classesRepo);
  const revenue30d = getRevenueSeries(invoices);
  const checkInsByHour = getCheckInsByHour(checkins);
  const checkInsToday = getRecentCheckIns(checkins, members);
  const activeMembers = members.filter((member) => member.status === "active").length;
  const visitsToday = checkins.filter((row) => row.checkedInAt.startsWith(new Date().toISOString().slice(0, 10))).length;
  const classFillRate = getClassFillRate(classes);
  const revenueMtd = invoices
    .filter(
      (invoice) =>
        invoice.status === "Paid" &&
        invoice.issued.slice(0, 7) === new Date().toISOString().slice(0, 7),
    )
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  return (
    <>
      <Topbar
        title={`Good morning, ${user?.name ?? "Operator"}`}
        subtitle={`${classes.length} active classes scheduled`}
        action={
          <Button size="sm" className="gap-1.5 ml-1" onClick={() => navigate({ to: "/admin/members" })}>
            <Plus className="h-4 w-4" /> New member
          </Button>
        }
      />

      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Active members" value={activeMembers.toLocaleString()} accent />
          <StatCard label="Check-ins today" value={String(visitsToday)} />
          <StatCard label="Class fill rate" value={`${classFillRate}%`} />
          <StatCard label="Revenue MTD" value={formatINR(revenueMtd)} />
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-1">
              <div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  Revenue - recent invoices
                </div>
                <div className="font-display text-2xl mt-1">{formatINR(revenueMtd)}</div>
              </div>
              <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate({ to: "/admin/reports" })}>
                Details <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenue30d} margin={{ top: 8, right: 0, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="d" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-popover)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="v" stroke="var(--color-accent)" strokeWidth={2} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Check-ins - today by hour
            </div>
            <div className="font-display text-2xl mt-1">{visitsToday} visits</div>
            <div className="h-64 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={checkInsByHour} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="h" stroke="var(--color-muted-foreground)" fontSize={10} tickLine={false} axisLine={false} interval={1} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-popover)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="v" fill="var(--color-primary)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="font-display text-lg">Recent check-ins</div>
              <span className="text-xs text-muted-foreground">Live</span>
            </div>
            <ul className="divide-y divide-border -mx-2">
              {checkInsToday.map((checkin) => (
                <li key={checkin.id} className="flex items-center justify-between px-2 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-secondary grid place-items-center text-xs">
                      {checkin.member
                        .split(" ")
                        .map((part) => part[0])
                        .join("")}
                    </div>
                    <div>
                      <div className="font-medium">{checkin.member}</div>
                      <div className="text-xs text-muted-foreground">
                        {checkin.method} - {checkin.time}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${checkin.status === "In" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}
                  >
                    {checkin.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="font-display text-lg">Outstanding invoices</div>
              <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/admin/billing" })}>
                View all
              </Button>
            </div>
            <ul className="divide-y divide-border -mx-2">
              {invoices
                .filter((invoice) => invoice.status !== "Paid")
                .map((invoice) => (
                  <li key={invoice.id} className="flex items-center justify-between px-2 py-3 text-sm">
                    <div>
                      <div className="font-medium">{invoice.member}</div>
                      <div className="text-xs text-muted-foreground">
                        {invoice.id} - due {invoice.due}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatINR(invoice.amount)}</div>
                      <div className={`text-[11px] ${invoice.status === "Overdue" ? "text-destructive" : "text-muted-foreground"}`}>
                        {invoice.status}
                      </div>
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
