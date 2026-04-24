import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download } from "lucide-react";
import { useInvoices, type InvoiceStatus } from "@/lib/invoicesStore";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/admin/billing")({
  component: BillingPage,
});

const tone: Record<string, string> = {
  Paid: "bg-success/10 text-success",
  Pending: "bg-warning/15 text-warning-foreground",
  Overdue: "bg-destructive/10 text-destructive",
};

function BillingPage() {
  const { invoices, setStatus } = useInvoices();
  const outstanding = invoices.filter((invoice) => invoice.status !== "Paid").reduce((sum, invoice) => sum + invoice.amount, 0);
  const paid = invoices.filter((invoice) => invoice.status === "Paid").reduce((sum, invoice) => sum + invoice.amount, 0);
  const mtd = invoices
    .filter(
      (invoice) =>
        invoice.issued.slice(0, 7) === new Date().toISOString().slice(0, 7) &&
        invoice.status === "Paid",
    )
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  function update(id: string, status: InvoiceStatus) {
    setStatus(id, status);
    toast.success(`${id} -> ${status}`);
  }

  function exportInvoices() {
    const csv = [
      ["Invoice", "Member", "Issued", "Due", "Status", "Amount"],
      ...invoices.map((invoice) => [
        invoice.id,
        invoice.member,
        invoice.issued,
        invoice.due,
        invoice.status,
        String(invoice.amount),
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `billing-export-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Invoice export downloaded");
  }

  return (
    <>
      <Topbar
        title="Billing"
        subtitle="Invoices, dues and revenue"
        action={
          <Button size="sm" variant="outline" className="gap-1.5 ml-1" onClick={exportInvoices}>
            <Download className="h-4 w-4" /> Export
          </Button>
        }
      />
      <div className="px-6 lg:px-10 py-8 space-y-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Revenue MTD" value={formatINR(mtd)} delta={6.4} accent />
          <StatCard label="Collected" value={formatINR(paid)} delta={2.1} hint="this cycle" />
          <StatCard
            label="Outstanding"
            value={formatINR(outstanding)}
            delta={-1.4}
            hint={`${invoices.filter((invoice) => invoice.status !== "Paid").length} invoices`}
          />
        </section>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="font-display text-lg">Invoices</div>
            <span className="text-xs text-muted-foreground">{invoices.length} total</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-muted-foreground">
                <tr className="text-left">
                  <th className="font-medium px-5 py-3">Invoice</th>
                  <th className="font-medium px-5 py-3">Member</th>
                  <th className="font-medium px-5 py-3">Issued</th>
                  <th className="font-medium px-5 py-3">Due</th>
                  <th className="font-medium px-5 py-3">Status</th>
                  <th className="font-medium px-5 py-3 text-right">Amount</th>
                  <th className="font-medium px-5 py-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-t border-border hover:bg-secondary/30">
                    <td className="px-5 py-3.5 font-mono text-xs">{invoice.id}</td>
                    <td className="px-5 py-3.5 font-medium">{invoice.member}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{invoice.issued}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{invoice.due}</td>
                    <td className="px-5 py-3.5">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", tone[invoice.status])}>
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium">{formatINR(invoice.amount)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <Select
                          value={invoice.status}
                          onValueChange={(value) => update(invoice.id, value as InvoiceStatus)}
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
                        {invoice.status !== "Paid" && (
                          <Button size="sm" variant="outline" onClick={() => update(invoice.id, "Paid")}>
                            Mark paid
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
