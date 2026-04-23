import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { trainers, type Trainer } from "@/lib/mock";
import { Wallet } from "lucide-react";
import { PaymentDialog } from "@/components/PaymentDialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/salary")({
  component: SalaryPage,
});

function SalaryPage() {
  const [pay, setPay] = React.useState<Trainer | null>(null);

  const totalDue = trainers.reduce((s, t) => s + (t.salary - t.paid), 0);
  const totalPaid = trainers.reduce((s, t) => s + t.paid, 0);

  return (
    <>
      <Topbar title="Trainer salary" subtitle="Run payroll & track outstanding amounts" />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <Stat
            label="Monthly payroll"
            value={`$${trainers.reduce((s, t) => s + t.salary, 0).toLocaleString()}`}
          />
          <Stat label="Paid this cycle" value={`$${totalPaid.toLocaleString()}`} accent />
          <Stat label="Outstanding" value={`$${totalDue.toLocaleString()}`} warn />
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border font-display text-lg">
            Payroll roster
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr className="text-left">
                  <th className="font-medium px-5 py-3">Trainer</th>
                  <th className="font-medium px-5 py-3">Specialty</th>
                  <th className="font-medium px-5 py-3 text-right">Salary</th>
                  <th className="font-medium px-5 py-3 text-right">Paid</th>
                  <th className="font-medium px-5 py-3 text-right">Due</th>
                  <th className="font-medium px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {trainers.map((t) => {
                  const due = t.salary - t.paid;
                  return (
                    <tr key={t.id} className="border-t border-border hover:bg-secondary/30">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-accent text-accent-foreground grid place-items-center text-xs font-medium">
                            {t.initials}
                          </div>
                          <div>
                            <div className="font-medium">{t.name}</div>
                            <div className="text-xs text-muted-foreground">{t.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{t.specialty}</td>
                      <td className="px-5 py-3.5 text-right">${t.salary.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-right text-muted-foreground">
                        ${t.paid.toLocaleString()}
                      </td>
                      <td
                        className={cn(
                          "px-5 py-3.5 text-right font-medium",
                          due > 0 ? "text-warning-foreground" : "text-success",
                        )}
                      >
                        ${due.toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          size="sm"
                          variant={due > 0 ? "default" : "outline"}
                          className="gap-1.5"
                          disabled={due === 0}
                          onClick={() => setPay(t)}
                        >
                          <Wallet className="h-3.5 w-3.5" /> Pay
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

      {pay && (
        <PaymentDialog
          open={!!pay}
          onOpenChange={(v) => !v && setPay(null)}
          amount={pay.salary - pay.paid}
          reference={`Salary · ${pay.name}`}
        />
      )}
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
      <div
        className={cn(
          "text-[11px] uppercase tracking-[0.18em]",
          accent ? "text-primary-foreground/70" : "text-muted-foreground",
        )}
      >
        {label}
      </div>
      <div className="font-display text-2xl mt-2">{value}</div>
    </div>
  );
}
