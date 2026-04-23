import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInvoices, type InvoiceStatus } from "@/lib/invoicesStore";
import { CheckCircle2, Send, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/payments")({
  component: PaymentsPage,
});

const tone: Record<string, string> = {
  Paid: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Overdue: "bg-destructive/10 text-destructive",
};

function PaymentsPage() {
  const { invoices, setStatus } = useInvoices();
  const [filter, setFilter] = React.useState<"open" | "all" | "paid">("open");

  const open = invoices.filter((i) => i.status !== "Paid");
  const paid = invoices.filter((i) => i.status === "Paid");
  const total = open.reduce((s, i) => s + i.amount, 0);

  const list = filter === "all" ? invoices : filter === "paid" ? paid : open;

  function markPaid(id: string, member: string) {
    setStatus(id, "Paid");
    toast.success(`${id} marked as paid`, { description: member });
  }
  function markUnpaid(id: string, status: InvoiceStatus) {
    setStatus(id, status);
    toast.message(`Status updated to ${status}`);
  }
  function sendReminder(id: string, member: string) {
    toast.success("Payment reminder sent", { description: `${member} · ${id}` });
  }

  return (
    <>
      <Topbar
        title="Payments"
        subtitle={`${open.length} open invoices · $${total.toLocaleString()} pending`}
      />
      <div className="px-6 lg:px-10 py-8 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Quick summary
          </div>
          <div className="mt-2 grid sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-muted-foreground">Outstanding</div>
              <div className="font-display text-3xl mt-1">${total.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Open invoices</div>
              <div className="font-display text-3xl mt-1">{open.length}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Paid this cycle</div>
              <div className="font-display text-3xl mt-1">{paid.length}</div>
            </div>
          </div>
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div className="font-display text-lg">Invoices</div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{list.length} shown</span>
              <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
                <SelectTrigger className="h-8 w-32 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {list.map((i) => (
              <li
                key={i.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-medium text-sm">{i.member}</div>
                  <div className="text-xs text-muted-foreground font-mono mt-0.5">
                    {i.id} · due {i.due}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className={cn("text-xs px-2 py-0.5 rounded-full font-medium", tone[i.status])}
                  >
                    {i.status}
                  </span>
                  <span className="font-display text-lg w-20 text-right">${i.amount}</span>

                  <Select
                    value={i.status}
                    onValueChange={(v) => setStatus(i.id, v as InvoiceStatus)}
                  >
                    <SelectTrigger className="h-8 w-28 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Overdue">Overdue</SelectItem>
                    </SelectContent>
                  </Select>

                  {i.status !== "Paid" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        onClick={() => sendReminder(i.id, i.member)}
                      >
                        <Send className="h-3.5 w-3.5" /> Remind
                      </Button>
                      <Button
                        size="sm"
                        className="gap-1.5"
                        onClick={() => markPaid(i.id, i.member)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark paid
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => markUnpaid(i.id, "Pending")}
                    >
                      <Undo2 className="h-3.5 w-3.5" /> Mark unpaid
                    </Button>
                  )}
                </div>
              </li>
            ))}
            {list.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">
                No invoices to show.
              </li>
            )}
          </ul>
        </div>
      </div>
    </>
  );
}
