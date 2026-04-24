import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import * as React from "react";
import { toast } from "sonner";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { classesRepo, trainersRepo } from "@/lib/firebase/repos";

export const Route = createFileRoute("/portal/classes")({
  component: PortalClasses,
});

function PortalClasses() {
  const [reserved, setReserved] = React.useState<Record<string, true>>({});
  const { rows: classes } = useCollectionData(classesRepo);
  const { rows: trainers } = useCollectionData(trainersRepo);

  function reserve(classId: string, className: string, full: boolean) {
    setReserved((prev) => ({ ...prev, [classId]: true }));
    toast.success(full ? "Added to waitlist" : "Class reserved", {
      description: className,
    });
  }

  return (
    <>
      <Topbar title="Classes" subtitle="Reserve your spot for the week" />
      <div className="px-6 lg:px-10 py-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => {
            const fill = Math.round((c.booked / c.capacity) * 100);
            const full = fill >= 100;
            const trainer = trainers.find((item) => item.id === c.trainerId);
            return (
              <div
                key={c.id}
                className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-xl leading-tight">{c.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      with {trainer?.name ?? c.trainerId}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${full ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}
                  >
                    {full ? "Full" : `${c.capacity - c.booked} left`}
                  </span>
                </div>
                <div className="text-sm">{new Date(c.startsAt).toLocaleString()}</div>
                <div>
                  <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full ${full ? "bg-destructive" : "bg-accent"}`}
                      style={{ width: `${Math.min(fill, 100)}%` }}
                    />
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={full ? "outline" : "default"}
                  className="mt-1"
                  onClick={() => reserve(c.id, c.name, full)}
                  disabled={!!reserved[c.id]}
                >
                  {reserved[c.id] ? "Booked" : full ? "Join waitlist" : "Reserve"}
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
