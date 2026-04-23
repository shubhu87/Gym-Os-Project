import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Plus, Mail, Phone } from "lucide-react";
import { staff } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/staff")({
  component: StaffPage,
});

const roleTone: Record<string, string> = {
  Manager: "bg-primary/10 text-primary",
  "Front Desk": "bg-accent/15 text-accent",
  Cleaner: "bg-secondary text-secondary-foreground",
  Coach: "bg-success/10 text-success",
};

function StaffPage() {
  const totalPayroll = staff.reduce((s, m) => s + m.salary, 0);
  return (
    <>
      <Topbar
        title="Staff"
        subtitle={`${staff.length} active · $${totalPayroll.toLocaleString()} monthly payroll`}
        action={
          <Button
            size="sm"
            className="gap-1.5 ml-1"
            onClick={() => toast.message("New staff form will open here")}
          >
            <Plus className="h-4 w-4" /> New staff
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {staff.map((m) => (
          <article key={m.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-full bg-accent text-accent-foreground grid place-items-center text-sm font-medium">
                {m.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display text-lg leading-tight">{m.name}</div>
                <span
                  className={cn(
                    "text-[11px] mt-1 inline-block px-2 py-0.5 rounded-full font-medium",
                    roleTone[m.role],
                  )}
                >
                  {m.role}
                </span>
              </div>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-3.5 w-3.5" /> <span className="text-foreground">{m.email}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-3.5 w-3.5" /> <span className="text-foreground">{m.phone}</span>
              </div>
            </dl>
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-muted-foreground">Shift</div>
                <div className="font-medium mt-0.5">{m.shift}</div>
              </div>
              <div className="text-right">
                <div className="text-muted-foreground">Salary</div>
                <div className="font-display text-base mt-0.5">${m.salary.toLocaleString()}</div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => toast.message(`Viewing ${m.name}`)}
              >
                View
              </Button>
              <Button size="sm" variant="ghost" onClick={() => toast.message(`Editing ${m.name}`)}>
                Edit
              </Button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
