import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { useAuth } from "@/lib/auth";
import { useInvoices } from "@/lib/invoicesStore";
import { planDurationLabel, usePlans } from "@/lib/plansStore";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatINR } from "@/lib/india";

export const Route = createFileRoute("/portal/settings")({
  component: PortalSettings,
});

function PortalSettings() {
  const { user, updateProfile } = useAuth();
  const { invoices } = useInvoices();
  const { plans, getPlanById, getMemberPlanId, setMemberPlanId } = usePlans();
  const ownInvoices = invoices.filter((i) => i.member === user?.name);
  const latestInvoice = ownInvoices[0];
  const currentPlanId = getMemberPlanId(user?.id);
  const currentPlan = getPlanById(currentPlanId) ?? plans[0];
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
            <div className="space-y-1.5">
              <Label>Plan</Label>
              <Select
                value={currentPlanId}
                onValueChange={(value) => {
                  if (!user?.id) return;
                  setMemberPlanId(user.id, value);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} - {formatINR(plan.price)}/{planDurationLabel(plan)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Cycle</dt>
              <dd className="font-medium capitalize">{planDurationLabel(currentPlan)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-medium">
                {formatINR(currentPlan.price)} / {planDurationLabel(currentPlan)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium">{latestInvoice?.status ?? "Paid"}</dd>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
