import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { slots, trainers } from "@/lib/mock";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/slots")({
  component: SlotsPage,
});

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function SlotsPage() {
  return (
    <>
      <Topbar
        title="Slot management"
        subtitle="Time-boxed capacity across the floor, studio and pool"
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => toast.message("New slot form will open here")}
          >
            <Plus className="h-4 w-4" /> New slot
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {days.map((day) => {
            const daySlots = slots.filter((s) => s.day === day);
            return (
              <div key={day} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-3 py-2 border-b border-border bg-secondary/40 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {day}
                </div>
                <ul className="divide-y divide-border min-h-[120px]">
                  {daySlots.length === 0 && (
                    <li className="px-3 py-6 text-center text-[11px] text-muted-foreground">—</li>
                  )}
                  {daySlots.map((s) => {
                    const fill = (s.booked / s.capacity) * 100;
                    const trainer = trainers.find((t) => t.id === s.trainerId);
                    return (
                      <li
                        key={s.id}
                        className="px-3 py-2.5 hover:bg-secondary/30 cursor-pointer"
                        onClick={() => toast.message(`Slot ${s.start}-${s.end} · ${s.zone}`)}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono">{s.start}</span>
                          <span className="text-muted-foreground">{s.zone}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {trainer?.name ?? "Open floor"}
                        </div>
                        <div className="mt-1.5 h-1 rounded-full bg-secondary overflow-hidden">
                          <div
                            className={cn(
                              "h-full",
                              fill >= 100
                                ? "bg-destructive"
                                : fill >= 75
                                  ? "bg-warning"
                                  : "bg-primary",
                            )}
                            style={{ width: `${fill}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[10px] text-muted-foreground">
                          {s.booked}/{s.capacity}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
