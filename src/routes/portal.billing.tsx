import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import * as React from "react";
import { useAuth } from "@/lib/auth";
import { planDurationLabel, usePlans } from "@/lib/plansStore";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/portal/billing")({
  component: PortalBilling,
});

const history = [
  { id: "INV-2046", date: "Apr 04, 2026", amount: 149, status: "Paid" },
  { id: "INV-2031", date: "Mar 04, 2026", amount: 149, status: "Paid" },
  { id: "INV-2018", date: "Feb 04, 2026", amount: 149, status: "Paid" },
  { id: "INV-2003", date: "Jan 04, 2026", amount: 149, status: "Paid" },
];

function PortalBilling() {
  const [cancelRequested, setCancelRequested] = React.useState(false);
  const { user } = useAuth();
  const { plans, getMemberPlanId, getPlanById, setMemberPlanId } = usePlans();
  const planId = getMemberPlanId(user?.id);
  const plan = getPlanById(planId) ?? plans[0];

  return (
    <>
      <Topbar title="Billing" subtitle="Plan and invoice history" />
      <div className="px-6 lg:px-10 py-8">
        <section className="space-y-6 max-w-4xl">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
              Current plan
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="font-display text-3xl">{plan.name}</div>
                <div className="text-sm text-muted-foreground mt-1">Renews May 04, 2026</div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl">{formatINR(plan.price)}</div>
                <div className="text-xs text-muted-foreground">/ {planDurationLabel(plan)}</div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!user?.id) return;
                  const index = plans.findIndex((p) => p.id === plan.id);
                  const nextPlan = plans[(index + 1) % plans.length];
                  setMemberPlanId(user.id, nextPlan.id);
                  toast.success(`Switched to ${nextPlan.name}`);
                }}
              >
                Change plan
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => {
                  setCancelRequested(true);
                  toast.warning("Cancellation request created");
                }}
              >
                Cancel
              </Button>
            </div>
            {cancelRequested && (
              <div className="mt-3 text-xs text-warning-foreground bg-warning/15 border border-warning/25 rounded-lg px-3 py-2">
                Cancellation requested. Membership remains active until next renewal date.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border font-display text-lg">Invoices</div>
            <ul className="divide-y divide-border">
              {history.map((h) => (
                <li key={h.id} className="px-5 py-4 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{h.id}</div>
                    <div className="text-xs text-muted-foreground">{h.date}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">
                      {h.status}
                    </span>
                    <span className="font-medium w-24 text-right">{formatINR(h.amount)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
