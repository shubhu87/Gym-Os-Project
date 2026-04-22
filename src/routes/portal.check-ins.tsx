import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";

export const Route = createFileRoute("/portal/check-ins")({
  component: PortalCheckIns,
});

const history = [
  { date: "Tue · Apr 21", time: "06:42 → 07:48", duration: "1h 06m", note: "Strength" },
  { date: "Mon · Apr 20", time: "18:05 → 19:12", duration: "1h 07m", note: "Flow & Restore" },
  { date: "Sat · Apr 18", time: "09:14 → 10:30", duration: "1h 16m", note: "Open gym" },
  { date: "Fri · Apr 17", time: "06:38 → 07:40", duration: "1h 02m", note: "Power Hour" },
  { date: "Wed · Apr 15", time: "19:01 → 20:18", duration: "1h 17m", note: "Snatch Lab" },
  { date: "Tue · Apr 14", time: "06:45 → 07:55", duration: "1h 10m", note: "Burnout HIIT" },
];

function PortalCheckIns() {
  return (
    <>
      <Topbar title="Check-ins" subtitle="Your visit history" />
      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="This month" value="14" delta={27.2} accent />
          <StatCard label="Avg duration" value="1h 09m" delta={4.1} />
          <StatCard label="Current streak" value="6 weeks" hint="keep it up" />
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border font-display text-lg">Recent visits</div>
          <ul className="divide-y divide-border">
            {history.map((h, i) => (
              <li key={i} className="px-5 py-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium">{h.date}</div>
                  <div className="text-xs text-muted-foreground">{h.time}</div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{h.duration}</div>
                  <div className="text-xs text-muted-foreground">{h.note}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
