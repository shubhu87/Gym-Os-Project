import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/lib/auth";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { checkinsRepo, membersRepo } from "@/lib/firebase/repos";

export const Route = createFileRoute("/portal/check-ins")({
  component: PortalCheckIns,
});

function PortalCheckIns() {
  const { user } = useAuth();
  const { rows: members } = useCollectionData(membersRepo);
  const { rows: checkins } = useCollectionData(checkinsRepo);
  const member = members.find((item) => item.email.toLowerCase() === (user?.email ?? "").toLowerCase());
  const history = checkins
    .filter((item) => item.memberId === member?.id)
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt));
  const durations = history
    .map((item) => {
      if (!item.checkedOutAt) return null;
      const start = new Date(item.checkedInAt).getTime();
      const end = new Date(item.checkedOutAt).getTime();
      return Math.max(0, Math.round((end - start) / 60000));
    })
    .filter((value): value is number => value !== null);
  const avgDuration = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;

  return (
    <>
      <Topbar title="Check-ins" subtitle="Your visit history" />
      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="This month" value={String(history.length)} accent />
          <StatCard label="Avg duration" value={`${avgDuration} min`} />
          <StatCard label="Current streak" value="Live" hint="based on your latest visits" />
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border font-display text-lg">Recent visits</div>
          <ul className="divide-y divide-border">
            {history.map((h) => (
              <li key={h.id} className="px-5 py-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium">{new Date(h.checkedInAt).toLocaleDateString()}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(h.checkedInAt).toLocaleTimeString()} {h.checkedOutAt ? `→ ${new Date(h.checkedOutAt).toLocaleTimeString()}` : ""}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{h.status === "in" ? "Open" : "Completed"}</div>
                  <div className="text-xs text-muted-foreground">{h.method}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
