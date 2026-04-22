import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";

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
  return (
    <>
      <Topbar title="Billing" subtitle="Plan, payment method, and invoices" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">Current plan</div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="font-display text-3xl">Elite · Unlimited</div>
                <div className="text-sm text-muted-foreground mt-1">Renews May 04, 2026</div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl">$149</div>
                <div className="text-xs text-muted-foreground">/ month</div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button size="sm" variant="outline">Change plan</Button>
              <Button size="sm" variant="ghost" className="text-muted-foreground">Cancel</Button>
            </div>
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
                    <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">{h.status}</span>
                    <span className="font-medium w-16 text-right">${h.amount}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 h-fit">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-3">Payment method</div>
          <div className="rounded-xl bg-primary text-primary-foreground p-5">
            <CreditCard className="h-5 w-5 opacity-70" />
            <div className="mt-8 font-mono tracking-[0.2em] text-sm">•••• •••• •••• 4242</div>
            <div className="mt-3 flex justify-between text-xs text-primary-foreground/70">
              <span>Alina Toren</span>
              <span>05 / 28</span>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full mt-4">Update card</Button>
        </section>
      </div>
    </>
  );
}
