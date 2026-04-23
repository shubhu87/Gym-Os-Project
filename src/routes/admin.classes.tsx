import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Plus, Star } from "lucide-react";
import { trainers, classes } from "@/lib/mock";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/classes")({
  component: ClassesPage,
});

function ClassesPage() {
  return (
    <>
      <Topbar
        title="Trainers & Classes"
        subtitle="Schedule, capacity, and trainer load"
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => toast.message("New class form will open here")}
          >
            <Plus className="h-4 w-4" /> New class
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-1 space-y-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Trainers
          </div>
          <div className="space-y-3">
            {trainers.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-border bg-card p-4 flex items-center gap-4"
              >
                <div className="h-11 w-11 rounded-full bg-accent text-accent-foreground grid place-items-center text-sm font-medium">
                  {t.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{t.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{t.specialty}</div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-xs font-medium">
                    <Star className="h-3 w-3 fill-warning text-warning" /> {t.rating}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{t.load} sessions</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-2 space-y-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            This week's classes
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {classes.map((c) => {
              const fill = Math.round((c.booked / c.capacity) * 100);
              const full = fill >= 100;
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-lg leading-tight">{c.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{c.trainer}</div>
                    </div>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${full ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success"}`}
                    >
                      {full ? "Full" : "Open"}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">{c.time}</div>
                  <div>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Capacity</span>
                      <span className="font-medium">
                        {c.booked}/{c.capacity}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={`h-full ${full ? "bg-destructive" : "bg-accent"}`}
                        style={{ width: `${Math.min(fill, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
