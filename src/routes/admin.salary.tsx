import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { trainersRepo } from "@/lib/firebase/repos";
import type { TrainerProfile } from "@/lib/models/firestore";
import { formatINR } from "@/lib/india";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Wallet } from "lucide-react";

export const Route = createFileRoute("/admin/salary")({
  component: SalaryPage,
});

function getSalaryStatus(trainer: TrainerProfile) {
  if (trainer.paid <= 0) return "pending";
  if (trainer.paid >= trainer.salary) return "paid";
  return "partial";
}

function SalaryPage() {
  const { rows: trainers, setRows: setTrainers } = useCollectionData(trainersRepo);
  const [pay, setPay] = React.useState<TrainerProfile | null>(null);

  const totalDue = trainers.reduce((s, t) => s + Math.max(0, t.salary - t.paid), 0);
  const totalPaid = trainers.reduce((s, t) => s + t.paid, 0);

  async function saveSalary(form: FormData) {
    if (!pay) return;
    const status = String(form.get("status") || "pending") as "pending" | "partial" | "paid";
    let paidAmount = Number(form.get("paidAmount") || 0);
    if (status === "pending") paidAmount = 0;
    if (status === "paid") paidAmount = pay.salary;
    paidAmount = Math.max(0, Math.min(pay.salary, paidAmount));

    const next: TrainerProfile = {
      ...pay,
      paid: paidAmount,
      updatedAt: new Date().toISOString(),
    };

    setTrainers((prev) => prev.map((trainer) => (trainer.id === next.id ? next : trainer)));
    await trainersRepo.upsert(next);
    setPay(null);
  }

  return (
    <>
      <Topbar title="Trainer salary" subtitle="Run payroll and manually track payout status" />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <Stat label="Monthly payroll" value={formatINR(trainers.reduce((s, t) => s + t.salary, 0))} />
          <Stat label="Paid this cycle" value={formatINR(totalPaid)} accent />
          <Stat label="Outstanding" value={formatINR(totalDue)} warn />
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border font-display text-lg">Payroll roster</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr className="text-left">
                  <th className="font-medium px-5 py-3">Trainer</th>
                  <th className="font-medium px-5 py-3">Specialty</th>
                  <th className="font-medium px-5 py-3 text-right">Salary</th>
                  <th className="font-medium px-5 py-3 text-right">Paid</th>
                  <th className="font-medium px-5 py-3 text-right">Status</th>
                  <th className="font-medium px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {trainers.map((trainer) => {
                  const due = Math.max(0, trainer.salary - trainer.paid);
                  const status = getSalaryStatus(trainer);
                  return (
                    <tr key={trainer.id} className="border-t border-border hover:bg-secondary/30">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                            {trainer.initials}
                          </div>
                          <div>
                            <div className="font-medium">{trainer.name}</div>
                            <div className="text-xs text-muted-foreground">{trainer.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{trainer.specialty}</td>
                      <td className="px-5 py-3.5 text-right">{formatINR(trainer.salary)}</td>
                      <td className="px-5 py-3.5 text-right text-muted-foreground">
                        {formatINR(trainer.paid)}
                        {due > 0 && <div className="text-[11px]">{formatINR(due)} due</div>}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={cn(
                            "text-xs px-2 py-0.5 rounded-full font-medium",
                            status === "paid"
                              ? "bg-success/10 text-success"
                              : status === "partial"
                                ? "bg-warning/15 text-warning-foreground"
                                : "bg-destructive/10 text-destructive",
                          )}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setPay(trainer)}>
                          <Wallet className="h-3.5 w-3.5" /> Update
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={!!pay} onOpenChange={(value) => !value && setPay(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Update salary status</DialogTitle>
            <DialogDescription>{pay?.name}</DialogDescription>
          </DialogHeader>
          {pay && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void saveSalary(new FormData(e.currentTarget));
              }}
            >
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md border border-border px-3 py-2">
                  <div className="text-xs text-muted-foreground">Salary</div>
                  <div className="font-medium">{formatINR(pay.salary)}</div>
                </div>
                <div className="rounded-md border border-border px-3 py-2">
                  <div className="text-xs text-muted-foreground">Current paid</div>
                  <div className="font-medium">{formatINR(pay.paid)}</div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select name="status" defaultValue={getSalaryStatus(pay)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount paid</Label>
                <Input name="paidAmount" type="number" min={0} max={pay.salary} defaultValue={pay.paid} />
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setPay(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save salary</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({
  label,
  value,
  accent,
  warn,
}: {
  label: string;
  value: string;
  accent?: boolean;
  warn?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5",
        accent && "bg-primary text-primary-foreground border-transparent",
        warn && "bg-warning/10",
      )}
    >
      <div className={cn("text-[11px] uppercase tracking-[0.18em]", accent ? "text-primary-foreground/70" : "text-muted-foreground")}>
        {label}
      </div>
      <div className="font-display text-2xl mt-2">{value}</div>
    </div>
  );
}
