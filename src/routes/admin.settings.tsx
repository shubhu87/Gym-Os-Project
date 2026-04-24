import { createFileRoute } from "@tanstack/react-router";
import { Topbar } from "@/components/Topbar";
import { useAuth } from "@/lib/auth";
import { planDurationLabel, usePlans } from "@/lib/plansStore";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { formatINR, formatISTDate } from "@/lib/india";

const fallbackPlan = {
  id: "fallback",
  name: "Membership",
  price: 0,
  cycle: "monthly" as const,
  durationMonths: 1,
  description: "",
  features: [],
};

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const { user, updateProfile, updatePassword } = useAuth();
  const { plans, adminPlanId, setAdminPlanId } = usePlans();
  const currentPlan = plans.find((p) => p.id === adminPlanId) ?? plans[0] ?? fallbackPlan;
  const [upgradePlanId, setUpgradePlanId] = React.useState(adminPlanId);
  const [activeSince, setActiveSince] = React.useState(() => new Date().toISOString());
  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");

  React.useEffect(() => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
  }, [user?.email, user?.name]);

  React.useEffect(() => {
    setUpgradePlanId(adminPlanId);
  }, [adminPlanId]);

  const planDeadline = React.useMemo(() => {
    const d = new Date(activeSince);
    d.setMonth(d.getMonth() + currentPlan.durationMonths);
    return formatISTDate(d);
  }, [activeSince, currentPlan.durationMonths]);

  return (
    <>
      <Topbar title="Settings" subtitle="Profile, role, and plan configuration" />
      <div className="px-6 lg:px-10 py-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl">User profile</h2>
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-name">Name</Label>
              <Input id="admin-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email</Label>
              <Input id="admin-email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="text-sm text-muted-foreground">Role: {user?.role ?? "admin"}</div>
            <Button
              size="sm"
              onClick={() => {
                updateProfile({ name, email });
                toast.success("Profile updated");
              }}
            >
              Save profile
            </Button>
            <div className="pt-3 mt-1 border-t border-border space-y-2">
              <div className="text-sm font-medium">Security</div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-current-password">Current password</Label>
                <Input
                  id="admin-current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-new-password">New password</Label>
                <Input
                  id="admin-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  try {
                    updatePassword({ currentPassword, newPassword });
                    setCurrentPassword("");
                    setNewPassword("");
                    toast.success("Password updated");
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Password update failed");
                  }
                }}
              >
                Update password
              </Button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-xl">Subscription</h2>
          <div className="mt-4 space-y-4 text-sm">
            <div className="rounded-xl border border-border p-4 bg-secondary/20 space-y-2">
              <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Current plan
              </div>
              <div className="font-display text-2xl">{currentPlan.name}</div>
              <div className="text-sm text-muted-foreground">
                {formatINR(currentPlan.price)} / {planDurationLabel(currentPlan)}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Deadline:</span>{" "}
                <span className="font-medium">{planDeadline}</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Upgrade plan</Label>
              <Select value={upgradePlanId} onValueChange={setUpgradePlanId}>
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
              <Button
                size="sm"
                className="mt-2"
                onClick={() => {
                  setAdminPlanId(upgradePlanId);
                  setActiveSince(new Date().toISOString());
                  toast.success("Plan upgraded successfully");
                }}
              >
                Upgrade plan
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
