import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo, trainersRepo } from "@/lib/firebase/repos";
import type { GymMember } from "@/lib/models/firestore";

export const Route = createFileRoute("/admin/assignments")({
  component: AssignmentsPage,
});

function AssignmentsPage() {
  const { rows: list, setRows: setList } = useCollectionData(membersRepo);
  const { rows: trainers } = useCollectionData(trainersRepo);

  function assign(memberId: string, trainerId: string) {
    const nextTrainerId = trainerId === "_none" ? undefined : trainerId;
    setList((prev) => {
      const next = prev.map((m) =>
        m.id === memberId ? { ...m, trainerId: nextTrainerId, updatedAt: new Date().toISOString() } : m,
      );
      const member = next.find((m) => m.id === memberId);
      if (member) void membersRepo.upsert(member);
      return next;
    });
    const t = trainers.find((x) => x.id === trainerId);
    toast.success(t ? `Assigned to ${t.name}` : "Trainer unassigned");
  }

  const counts = trainers.map((t) => ({
    ...t,
    assigned: list.filter((m) => m.trainerId === t.id).length,
  }));

  return (
    <>
      <Topbar title="Assignments" subtitle="Match members to their dedicated trainer" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <aside className="space-y-3">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Trainer load
          </div>
          {counts.map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-border bg-card p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                  {t.initials}
                </div>
                <div>
                  <div className="font-medium text-sm">{t.name}</div>
                  <div className="text-[11px] text-muted-foreground">{t.specialty}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-xl">{t.assigned}</div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  members
                </div>
              </div>
            </div>
          ))}
        </aside>

        <section className="lg:col-span-2 rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border font-display text-lg">Member roster</div>
          <ul className="divide-y divide-border">
            {list.map((m) => (
              <li key={m.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                    {m.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{m.name}</div>
                    <div className="text-xs text-muted-foreground">{m.planName ?? "No plan"}</div>
                  </div>
                </div>
                <Select value={m.trainerId ?? "_none"} onValueChange={(v) => assign(m.id, v)}>
                  <SelectTrigger className="w-56">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">Unassigned</SelectItem>
                    {trainers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} · {t.specialty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
