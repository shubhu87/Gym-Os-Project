import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { PaymentDialog } from "@/components/PaymentDialog";
import { useInvoices } from "@/lib/invoicesStore";
import { getMemberInvoices } from "@/lib/billing";
import { CreditCard, QrCode, Smartphone, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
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
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo } from "@/lib/firebase/repos";

export const Route = createFileRoute("/portal/payments")({
  component: PortalPay,
});

const tone: Record<string, string> = {
  Paid: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Overdue: "bg-destructive/10 text-destructive",
};

function getSavedCard() {
  if (typeof window === "undefined") {
    return { last4: "4242", expiry: "05/28", holder: "" };
  }
  const raw = window.localStorage.getItem("gymos.savedCard");
  if (!raw) return { last4: "4242", expiry: "05/28", holder: "" };
  try {
    return JSON.parse(raw) as { last4: string; expiry: string; holder: string };
  } catch {
    return { last4: "4242", expiry: "05/28", holder: "" };
  }
}

function PortalPay() {
  const [open, setOpen] = React.useState(false);
  const [openCardManager, setOpenCardManager] = React.useState(false);
  const [savedCard, setSavedCard] = React.useState(getSavedCard);
  const { user } = useAuth();
  const { invoices, recordPayment } = useInvoices();
  const { rows: members } = useCollectionData(membersRepo);
  const memberRecord = members.find((member) => member.userId === user?.id || member.email === user?.email);
  const myInvoices = getMemberInvoices(invoices, {
    memberId: memberRecord?.id,
    userId: memberRecord?.userId ?? user?.id,
    memberName: memberRecord?.name ?? user?.name,
  }).sort((a, b) => b.issued.localeCompare(a.issued));
  const dueInvoice = myInvoices.find((invoice) => invoice.status !== "Paid");
  const dueAmount = dueInvoice?.amount ?? memberRecord?.billingAmount ?? 0;
  const membershipLabel = memberRecord?.planName ?? "Membership";
  const isPaid = !dueInvoice;

  async function handlePaymentSuccess() {
    if (!dueInvoice) return;
    await recordPayment({ invoiceId: dueInvoice.id, mode: "upi" });
  }

  function saveCard(form: FormData) {
    const number = String(form.get("cardNumber") || "").replace(/\s+/g, "");
    const expiry = String(form.get("expiry") || "").trim();
    const holder = String(form.get("holder") || "").trim() || user?.name || "Member";
    const next = {
      last4: number.slice(-4) || savedCard.last4,
      expiry: expiry || savedCard.expiry,
      holder,
    };
    setSavedCard(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("gymos.savedCard", JSON.stringify(next));
    }
    setOpenCardManager(false);
  }

  return (
    <>
      <Topbar title="Pay now" subtitle="Settle your membership dues in seconds" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-8">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {isPaid ? "All settled" : "Amount due"}
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <div className="font-display text-5xl">{formatINR(dueAmount)}</div>
              <div className="text-sm text-muted-foreground">/ {membershipLabel}</div>
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              {isPaid ? "Your membership is paid up." : "Choose your preferred payment method below."}
            </p>
            {!isPaid && (
              <>
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { icon: CreditCard, label: "Card" },
                    { icon: Smartphone, label: "UPI" },
                    { icon: QrCode, label: "QR" },
                    { icon: Link2, label: "Pay link" },
                  ].map((method) => (
                    <button
                      key={method.label}
                      type="button"
                      onClick={() => setOpen(true)}
                      className="rounded-xl border border-border bg-secondary/30 hover:border-primary hover:bg-primary/5 p-4 text-left transition-colors"
                    >
                      <method.icon className="h-5 w-5 text-foreground" />
                      <div className="text-sm font-medium mt-3">{method.label}</div>
                    </button>
                  ))}
                </div>
                <Button size="lg" className="mt-6 w-full" onClick={() => setOpen(true)}>
                  Pay {formatINR(dueAmount)} now
                </Button>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border font-display text-lg">My invoices</div>
            <ul className="divide-y divide-border">
              {myInvoices.length === 0 && (
                <li className="px-5 py-6 text-sm text-muted-foreground text-center">No invoices yet.</li>
              )}
              {myInvoices.map((invoice) => (
                <li key={invoice.id} className="px-5 py-4 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{invoice.id}</div>
                    <div className="text-xs text-muted-foreground">due {invoice.due}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", tone[invoice.status])}>
                      {invoice.status}
                    </span>
                    <span className="font-medium w-24 text-right">{formatINR(invoice.amount)}</span>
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
            <div className="mt-8 font-mono tracking-[0.2em] text-sm">**** **** **** {savedCard.last4}</div>
            <div className="mt-3 flex justify-between text-xs text-primary-foreground/70">
              <span>{savedCard.holder || user?.name || "Member"}</span>
              <span>{savedCard.expiry}</span>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full mt-4" onClick={() => setOpenCardManager(true)}>
            Manage cards
          </Button>
        </aside>
      </div>

      <PaymentDialog
        open={open}
        onOpenChange={setOpen}
        amount={dueAmount}
        reference={`${membershipLabel} payment`}
        onSuccess={() => void handlePaymentSuccess()}
      />

      <Dialog open={openCardManager} onOpenChange={setOpenCardManager}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Manage saved card</DialogTitle>
            <DialogDescription>Update the card shown in your billing panel.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveCard(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-1.5">
              <Label>Card holder</Label>
              <Input name="holder" defaultValue={savedCard.holder || user?.name || ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Card number</Label>
              <Input name="cardNumber" defaultValue={`0000 0000 0000 ${savedCard.last4}`} />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry</Label>
              <Input name="expiry" defaultValue={savedCard.expiry} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpenCardManager(false)}>
                Cancel
              </Button>
              <Button type="submit">Save card</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
