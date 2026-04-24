import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { useAuth } from "@/lib/auth";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatINR } from "@/lib/india";
import { useCollectionData } from "@/lib/firebase/useCollectionData";
import { membersRepo } from "@/lib/firebase/repos";
import { useInvoices } from "@/lib/invoicesStore";
import { getMemberInvoices } from "@/lib/billing";

export const Route = createFileRoute("/portal/settings")({
  component: PortalSettings,
});

function PortalSettings() {
  const { user, updateProfile } = useAuth();
  const { invoices } = useInvoices();
  const { rows: members } = useCollectionData(membersRepo);
  const memberRecord = members.find((member) => member.userId === user?.id || member.email === user?.email);
  const latestInvoice = getMemberInvoices(invoices, {
    memberId: memberRecord?.id,
    userId: memberRecord?.userId ?? user?.id,
    memberName: memberRecord?.name ?? user?.name,
  }).sort((a, b) => b.issued.localeCompare(a.issued))[0];
  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");

  React.useEffect(() => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
  }, [user?.email, user?.name]);

  return (
    <>
      <Topbar title="Settings" subtitle="Profile and membership details" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl">User profile</h2>
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="member-name">Name</Label>
              <Input id="member-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="member-email">Email</Label>
              <Input id="member-email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="text-sm text-muted-foreground">Role: {user?.role ?? "member"}</div>
            <Button
              size="sm"
              onClick={() => {
                updateProfile({ name, email });
                toast.success("Profile updated");
              }}
            >
              Save profile
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl">Membership billing</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Type</dt>
              <dd className="font-medium">{memberRecord?.planName ?? "Membership"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-medium">{formatINR(memberRecord?.billingAmount ?? 0)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Renewal</dt>
              <dd className="font-medium">{memberRecord?.renewsAt ?? "Not scheduled"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium">{latestInvoice?.status ?? "Paid"}</dd>
            </div>
            <div className="text-xs text-muted-foreground rounded-md border border-border px-3 py-2">
              Your gym admin controls billing values. Any amount updates made in admin will appear here automatically.
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
