import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { PaymentDialog } from "@/components/PaymentDialog";
import { useInvoices } from "@/lib/invoicesStore";
import { CreditCard, QrCode, Smartphone, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/portal/payments")({
  component: PortalPay,
});

const tone: Record<string, string> = {
  Paid: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Overdue: "bg-destructive/10 text-destructive",
};

function PortalPay() {
  const [open, setOpen] = React.useState(false);
  const { user } = useAuth();
  const { invoices } = useInvoices();
  const myInvoices = invoices.filter((i) => i.member === user?.name);
  const dueInvoice = myInvoices.find((i) => i.status !== "Paid");
  const dueAmount = dueInvoice?.amount ?? 149;
  const isPaid = !dueInvoice;

  return (
    <>
      <Topbar title="Pay now" subtitle="Settle your monthly membership in seconds" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-8">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {isPaid ? "All settled" : "Amount due"}
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <div className="font-display text-5xl">${dueAmount}</div>
              <div className="text-sm text-muted-foreground">/ Elite plan</div>
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              {isPaid
                ? "Your membership is paid up. Next renewal on May 04, 2026."
                : "Renews on May 04, 2026. Choose your preferred payment method below."}
            </p>
            {!isPaid && (
              <>
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { icon: CreditCard, label: "Card" },
                    { icon: Smartphone, label: "UPI" },
                    { icon: QrCode, label: "QR" },
                    { icon: Link2, label: "Pay link" },
                  ].map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setOpen(true)}
                      className="rounded-xl border border-border bg-secondary/30 hover:border-primary hover:bg-primary/5 p-4 text-left transition-colors"
                    >
                      <m.icon className="h-5 w-5 text-foreground" />
                      <div className="text-sm font-medium mt-3">{m.label}</div>
                    </button>
                  ))}
                </div>
                <Button size="lg" className="mt-6 w-full" onClick={() => setOpen(true)}>
                  Pay ${dueAmount} now
                </Button>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border font-display text-lg">My invoices</div>
            <ul className="divide-y divide-border">
              {myInvoices.length === 0 && (
                <li className="px-5 py-6 text-sm text-muted-foreground text-center">
                  No invoices yet.
                </li>
              )}
              {myInvoices.map((i) => (
                <li key={i.id} className="px-5 py-4 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{i.id}</div>
                    <div className="text-xs text-muted-foreground">due {i.due}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className={cn("text-xs px-2 py-0.5 rounded-full font-medium", tone[i.status])}
                    >
                      {i.status}
                    </span>
                    <span className="font-medium w-16 text-right">${i.amount}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="rounded-2xl border border-border bg-card p-6 h-fit">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Saved card
          </div>
          <div className="mt-3 rounded-xl bg-primary text-primary-foreground p-5">
            <CreditCard className="h-5 w-5 opacity-70" />
            <div className="mt-8 font-mono tracking-[0.2em] text-sm">•••• •••• •••• 4242</div>
            <div className="mt-3 flex justify-between text-xs text-primary-foreground/70">
              <span>{user?.name ?? "Member"}</span>
              <span>05 / 28</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-4"
            onClick={() => toast.message("Card manager opened")}
          >
            Manage cards
          </Button>
        </aside>
      </div>

      <PaymentDialog
        open={open}
        onOpenChange={setOpen}
        amount={dueAmount}
        reference="Elite · monthly"
      />
    </>
  );
}
