import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { checkinsRepo, invoicesRepo, membersRepo } from "@/lib/firebase/repos";
import { getCheckInsByHour, getPlanMix, getRetentionSeries, getRevenueSeries } from "@/lib/analytics";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/admin/reports")({
  component: ReportsPage,
});

const pieColors = ["var(--color-primary)", "var(--color-accent)", "var(--color-muted-foreground)"];
const tooltipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
};

function ReportsPage() {
  const { rows: members } = useCollectionData(membersRepo);
  const { rows: invoices } = useCollectionData(invoicesRepo);
  const { rows: checkins } = useCollectionData(checkinsRepo);
  const revenue30d = getRevenueSeries(invoices);
  const planMix = getPlanMix(members);
  const retention12m = getRetentionSeries(members);
  const checkInsByHour = getCheckInsByHour(checkins);
  const total = planMix.reduce((sum, plan) => sum + plan.value, 0);
  const mrr = invoices
    .filter(
      (invoice) =>
        invoice.status === "Paid" &&
        invoice.issued.slice(0, 7) === new Date().toISOString().slice(0, 7),
    )
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  return (
    <>
      <Topbar title="Reports & analysis" subtitle="Performance, retention, and revenue trends" />
      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-4">
          <StatCard label="MRR" value={formatINR(mrr)} accent />
          <StatCard label="Members" value={total.toLocaleString()} />
          <StatCard label="Retention 30d" value={`${retention12m.at(-1)?.v ?? 0}%`} hint="rolling" />
          <StatCard label="Avg LTV" value={formatINR(total ? Math.round(mrr / total) : 0)} hint="per member" />
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <div className="font-display text-lg">Revenue - last invoices</div>
                <div className="text-xs text-muted-foreground">Paid invoices only</div>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenue30d}>
                  <defs>
                    <linearGradient id="rep1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="d" tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="v" stroke="var(--color-primary)" strokeWidth={2} fill="url(#rep1)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="font-display text-lg mb-4">Plan mix</div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={planMix} dataKey="value" nameKey="name" innerRadius={48} outerRadius={84} paddingAngle={2}>
                    {planMix.map((_, index) => (
                      <Cell key={index} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs">
              {planMix.map((plan, index) => (
                <li key={plan.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: pieColors[index % pieColors.length] }} />
                    {plan.name}
                  </span>
                  <span className="text-muted-foreground">
                    {plan.value} - {total ? Math.round((plan.value / total) * 100) : 0}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="font-display text-lg mb-4">Retention - 12 months</div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={retention12m}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="m" tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="v" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="font-display text-lg mb-4">Peak hours</div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={checkInsByHour}>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="h" tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} stroke="var(--color-muted-foreground)" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="v" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
