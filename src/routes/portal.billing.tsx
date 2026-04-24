import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import * as React from "react";
import { useAuth } from "@/lib/auth";
import { formatINR } from "@/lib/india";
import { useInvoices } from "@/lib/invoicesStore";
import { getMemberInvoices, getPaidAmountForMember } from "@/lib/billing";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo } from "@/lib/firebase/repos";

export const Route = createFileRoute("/portal/billing")({
  component: PortalBilling,
});

function PortalBilling() {
  const [cancelRequested, setCancelRequested] = React.useState(false);
  const { user } = useAuth();
  const { invoices, payments } = useInvoices();
  const { rows: members } = useCollectionData(membersRepo);
  const memberRecord = members.find((member) => member.userId === user?.id || member.email === user?.email);
  const history = getMemberInvoices(invoices, {
    memberId: memberRecord?.id,
    userId: memberRecord?.userId ?? user?.id,
    memberName: memberRecord?.name ?? user?.name,
  }).sort((a, b) => b.issued.localeCompare(a.issued));
  const currentAmount = memberRecord?.billingAmount ?? history[0]?.amount ?? 0;
  const membershipLabel = memberRecord?.planName ?? "Membership";
  const lastPaid = getPaidAmountForMember(payments, {
    memberId: memberRecord?.id,
    userId: memberRecord?.userId ?? user?.id,
    memberName: memberRecord?.name ?? user?.name,
  });

  return (
    <>
      <Topbar title="Billing" subtitle="Membership amount and invoice history" />
      <div className="px-6 lg:px-10 py-8">
        <section className="space-y-6 max-w-4xl">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
              Current billing
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="font-display text-3xl">{membershipLabel}</div>
                <div className="text-sm text-muted-foreground mt-1">This amount is managed by your gym admin.</div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl">{formatINR(currentAmount)}</div>
                <div className="text-xs text-muted-foreground">current billing amount</div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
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
                Cancellation requested. Membership remains active until the current paid cycle ends.
              </div>
            )}
            <div className="mt-4 text-xs text-muted-foreground">
              Last payment: {lastPaid ? `${formatINR(lastPaid.amount)} on ${new Date(lastPaid.paidAt ?? "").toLocaleDateString()}` : "No payment recorded yet."}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border font-display text-lg">Invoices</div>
            <ul className="divide-y divide-border">
              {history.map((invoice) => (
                <li key={invoice.id} className="px-5 py-4 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium">{invoice.id}</div>
                    <div className="text-xs text-muted-foreground">{invoice.issued}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium">
                      {invoice.status}
                    </span>
                    <span className="font-medium w-24 text-right">{formatINR(invoice.amount)}</span>
                  </div>
                </li>
              ))}
              {history.length === 0 && (
                <li className="px-5 py-8 text-center text-sm text-muted-foreground">No invoices yet.</li>
              )}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
